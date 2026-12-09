//! Armazenamento dos Arquivos de origem de um Projeto no disco.

mod error;
mod name;

use std::fs::{self, OpenOptions};
use std::io::{self, ErrorKind};
use std::path::{Path, PathBuf};

pub(crate) use error::FileError;
pub(crate) use name::validate_project_id;
pub(crate) use name::{kind_for, validate_name};

const MAIN: &str = "main.typ";
const INITIAL_MAIN: &str = "= Novo documento\n\nComece a escrever aqui.\n";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum FileKind {
    Typst,
    Image,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct FileEntry {
    pub(crate) name: String,
    pub(crate) kind: FileKind,
    pub(crate) size: u64,
}

pub(crate) struct FileStore {
    root: PathBuf,
}

impl FileStore {
    /// Opens a Project directory without touching disk (GETs use this to 404 instead of recreating).
    pub(crate) fn open(data_dir: impl AsRef<Path>, project_id: &str) -> Result<Self, FileError> {
        validate_project_id(project_id)?;
        Ok(Self {
            root: data_dir.as_ref().join("projects").join(project_id),
        })
    }

    /// Initializes a new Project directory and its main source file.
    pub(crate) fn create(data_dir: impl AsRef<Path>, project_id: &str) -> Result<Self, FileError> {
        let store = Self::open(data_dir, project_id)?;
        fs::create_dir_all(&store.root)?;

        let main = store.root.join(MAIN);
        match fs::symlink_metadata(&main) {
            Ok(_) => {}
            Err(err) if err.kind() == ErrorKind::NotFound => fs::write(&main, INITIAL_MAIN)?,
            Err(err) => return Err(FileError::Io(err)),
        }

        Ok(store)
    }

    pub(crate) fn exists(&self) -> bool {
        self.root.is_dir()
    }

    pub(crate) fn list(&self) -> Result<Vec<FileEntry>, FileError> {
        let mut entries = Vec::new();
        for entry in fs::read_dir(&self.root)? {
            let entry = entry?;
            // file_type() does not follow symlinks, so links are skipped.
            if !entry.file_type()?.is_file() {
                continue;
            }
            let Some(name) = entry.file_name().to_str().map(str::to_owned) else {
                continue;
            };
            let Some(kind) = kind_for(&name) else {
                continue;
            };
            entries.push(FileEntry {
                name,
                kind,
                size: entry.metadata()?.len(),
            });
        }
        entries.sort_by(|a, b| a.name.cmp(&b.name));
        Ok(entries)
    }

    pub(crate) fn read(&self, name: &str) -> Result<Vec<u8>, FileError> {
        let path = self.path_for(name)?;
        if !regular_or_absent(&path)? {
            return Err(FileError::NotFound);
        }
        Ok(fs::read(path)?)
    }

    pub(crate) fn write_text(&self, name: &str, content: &str) -> Result<(), FileError> {
        self.write(name, content.as_bytes())
    }

    pub(crate) fn write_bytes(&self, name: &str, bytes: &[u8]) -> Result<(), FileError> {
        self.write(name, bytes)
    }

    pub(crate) fn create_empty_typ(&self, name: &str) -> Result<(), FileError> {
        let path = self.path_for(name)?;
        if kind_for(name) != Some(FileKind::Typst) {
            return Err(FileError::UnsupportedExtension);
        }
        if name == MAIN {
            return Err(FileError::Reserved);
        }
        regular_or_absent(&path)?;
        OpenOptions::new().write(true).create_new(true).open(path)?;
        Ok(())
    }

    pub(crate) fn rename(&self, old: &str, new: &str) -> Result<(), FileError> {
        let from = self.path_for(old)?;
        let to = self.path_for(new)?;
        if old == MAIN || new == MAIN {
            return Err(FileError::Reserved);
        }
        if !regular_or_absent(&from)? {
            return Err(FileError::NotFound);
        }
        if regular_or_absent(&to)? {
            return Err(FileError::AlreadyExists);
        }
        fs::rename(from, to)?;
        Ok(())
    }

    pub(crate) fn delete(&self, name: &str) -> Result<(), FileError> {
        let path = self.path_for(name)?;
        if name == MAIN {
            return Err(FileError::Reserved);
        }
        if !regular_or_absent(&path)? {
            return Err(FileError::NotFound);
        }
        fs::remove_file(path)?;
        Ok(())
    }

    fn write(&self, name: &str, bytes: &[u8]) -> Result<(), FileError> {
        let path = self.path_for(name)?;
        regular_or_absent(&path)?;
        fs::write(path, bytes)?;
        Ok(())
    }

    fn path_for(&self, name: &str) -> Result<PathBuf, FileError> {
        validate_name(name)?;
        Ok(self.root.join(name))
    }
}

// Returns `false` if absent; errors if present but not a regular file.
fn regular_or_absent(path: &Path) -> Result<bool, FileError> {
    match fs::symlink_metadata(path) {
        Ok(meta) if meta.file_type().is_file() => Ok(true),
        Ok(_) => Err(FileError::Io(io::Error::new(
            ErrorKind::InvalidInput,
            "o caminho não é um arquivo regular",
        ))),
        Err(err) if err.kind() == ErrorKind::NotFound => Ok(false),
        Err(err) => Err(FileError::Io(err)),
    }
}

#[cfg(test)]
mod tests;
