//! Armazenamento dos Arquivos de origem de um Projeto no disco.

mod error;
mod name;

use std::fs::{self, OpenOptions};
use std::io::{self, ErrorKind};
use std::path::{Path, PathBuf};

pub(crate) use error::FileError;
pub(crate) use name::validate_project_id;
pub(crate) use name::{kind_for, validate_relative_path};

const MAIN: &str = "main.typ";
const INITIAL_MAIN: &str = "= Novo documento\n\nComece a escrever aqui.\n";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum FileKind {
    Folder,
    Typst,
    Image,
    File,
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
        collect_entries(&self.root, "", &mut entries)?;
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

    pub(crate) fn create_empty_file(&self, path: &str) -> Result<(), FileError> {
        let full = self.path_for(path)?;
        if path == MAIN {
            return Err(FileError::Reserved);
        }
        match fs::symlink_metadata(&full) {
            Ok(_) => return Err(FileError::AlreadyExists),
            Err(err) if err.kind() == ErrorKind::NotFound => {}
            Err(err) => return Err(FileError::Io(err)),
        }
        if let Some(parent) = full.parent() {
            fs::create_dir_all(parent)?;
        }
        OpenOptions::new().write(true).create_new(true).open(full)?;
        Ok(())
    }

    // Compatibility alias for routes/files.rs until T-42 updates the HTTP routes.
    pub(crate) fn create_empty_typ(&self, name: &str) -> Result<(), FileError> {
        self.create_empty_file(name)
    }

    #[allow(dead_code)] // Used by T-42 HTTP routes.
    pub(crate) fn create_folder(&self, path: &str) -> Result<(), FileError> {
        let full = self.path_for(path)?;
        match fs::symlink_metadata(&full) {
            Ok(_) => return Err(FileError::AlreadyExists),
            Err(err) if err.kind() == ErrorKind::NotFound => {}
            Err(err) => return Err(FileError::Io(err)),
        }
        fs::create_dir_all(full)?;
        Ok(())
    }

    pub(crate) fn rename(&self, old: &str, new: &str) -> Result<(), FileError> {
        let from = self.path_for(old)?;
        let to = self.path_for(new)?;
        if old == MAIN || new == MAIN {
            return Err(FileError::Reserved);
        }
        if new.starts_with(&format!("{old}/")) {
            return Err(FileError::InvalidName);
        }
        match fs::symlink_metadata(&from) {
            Ok(meta) if meta.file_type().is_file() || meta.file_type().is_dir() => {}
            Ok(_) => return Err(FileError::NotFound),
            Err(err) if err.kind() == ErrorKind::NotFound => return Err(FileError::NotFound),
            Err(err) => return Err(FileError::Io(err)),
        }
        match fs::symlink_metadata(&to) {
            Ok(_) => return Err(FileError::AlreadyExists),
            Err(err) if err.kind() == ErrorKind::NotFound => {}
            Err(err) => return Err(FileError::Io(err)),
        }
        if let Some(parent) = to.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::rename(from, to)?;
        Ok(())
    }

    pub(crate) fn delete(&self, path: &str) -> Result<(), FileError> {
        let full = self.path_for(path)?;
        if path == MAIN {
            return Err(FileError::Reserved);
        }
        match fs::symlink_metadata(&full) {
            Ok(meta) if meta.file_type().is_file() => fs::remove_file(full)?,
            Ok(meta) if meta.file_type().is_dir() => fs::remove_dir_all(full)?,
            Ok(_) => return Err(FileError::NotFound),
            Err(err) if err.kind() == ErrorKind::NotFound => return Err(FileError::NotFound),
            Err(err) => return Err(FileError::Io(err)),
        }
        Ok(())
    }

    fn write(&self, name: &str, bytes: &[u8]) -> Result<(), FileError> {
        let path = self.path_for(name)?;
        regular_or_absent(&path)?;
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::write(path, bytes)?;
        Ok(())
    }

    fn path_for(&self, name: &str) -> Result<PathBuf, FileError> {
        validate_relative_path(name)?;
        Ok(self.root.join(name))
    }
}

fn collect_entries(
    dir: &Path,
    prefix: &str,
    entries: &mut Vec<FileEntry>,
) -> Result<(), FileError> {
    for entry in fs::read_dir(dir)? {
        let entry = entry?;
        // file_type() does not follow symlinks, so links are skipped.
        let file_type = entry.file_type()?;
        if file_type.is_symlink() {
            continue;
        }
        let Some(name) = entry.file_name().to_str().map(str::to_owned) else {
            continue;
        };
        let rel_path = if prefix.is_empty() {
            name
        } else {
            format!("{prefix}/{name}")
        };
        if file_type.is_dir() {
            let full_path = entry.path();
            entries.push(FileEntry {
                name: rel_path.clone(),
                kind: FileKind::Folder,
                size: 0,
            });
            collect_entries(&full_path, &rel_path, entries)?;
        } else if file_type.is_file() {
            let kind = kind_for(&rel_path);
            entries.push(FileEntry {
                name: rel_path,
                kind,
                size: entry.metadata()?.len(),
            });
        }
    }
    Ok(())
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
