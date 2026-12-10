//! Embedded Typst compiler (ADR-0001); reads source files directly from the Project directory.

use std::error::Error;
use std::fmt;
use std::io;
use std::path::Path;

use serde::Serialize;
use typst::Library;
use typst::LibraryExt;
use typst::World;
use typst::WorldExt;
use typst::diag::{FileError, FileResult, Severity, SourceDiagnostic, Warned};
use typst::foundations::{Bytes, Datetime, Duration};
use typst::syntax::{FileId, RootedPath, Source, VirtualPath, VirtualRoot};
use typst::text::{Font, FontBook};
use typst::utils::LazyHash;
use typst_kit::files::{FileLoader, FileStore, FsRoot};
use typst_kit::fonts::FontStore;
use typst_layout::PagedDocument;
use typst_pdf::PdfOptions;

#[derive(Debug, Clone, Serialize)]
pub(crate) struct Diagnostic {
    pub(crate) severity: String,
    pub(crate) file: String,
    /// 1-based line number.
    pub(crate) line: usize,
    /// 1-based column in characters.
    pub(crate) column: usize,
    pub(crate) message: String,
}

#[derive(Debug)]
pub(crate) struct CompiledDocument {
    pub(crate) document: Option<PagedDocument>,
    pub(crate) pages: Vec<Vec<u8>>,
    pub(crate) diagnostics: Vec<Diagnostic>,
}

/// Compilation failures outside Typst source code.
#[derive(Debug)]
pub(crate) enum CompileError {
    Io(io::Error),
    Typst(String),
    Export(String),
}

impl fmt::Display for CompileError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Io(err) => write!(f, "I/O error: {err}"),
            Self::Typst(message) => write!(f, "Typst error: {message}"),
            Self::Export(message) => write!(f, "export error: {message}"),
        }
    }
}

impl Error for CompileError {
    fn source(&self) -> Option<&(dyn Error + 'static)> {
        match self {
            Self::Io(err) => Some(err),
            _ => None,
        }
    }
}

/// Carrega arquivos do Projeto, recusando pacotes (que exigiriam rede).
struct ProjectFiles(FsRoot);

impl FileLoader for ProjectFiles {
    fn load(&self, id: FileId) -> FileResult<Bytes> {
        match id.root() {
            VirtualRoot::Project => self.0.load(id.vpath()),
            VirtualRoot::Package(_) => {
                Err(FileError::NotFound(id.vpath().get_without_slash().into()))
            }
        }
    }
}

/// Typst `World` backed by a Project directory.
struct ProjectWorld {
    library: LazyHash<Library>,
    fonts: FontStore,
    files: FileStore<ProjectFiles>,
    main: FileId,
}

impl ProjectWorld {
    fn new(root: &Path) -> Result<Self, CompileError> {
        let path =
            VirtualPath::new("main.typ").map_err(|err| CompileError::Io(io::Error::other(err)))?;
        let main = RootedPath::new(VirtualRoot::Project, path).intern();

        let mut fonts = FontStore::new();
        fonts.extend(typst_kit::fonts::embedded());

        Ok(Self {
            library: LazyHash::new(Library::builder().build()),
            fonts,
            files: FileStore::new(ProjectFiles(FsRoot::new(root.to_path_buf()))),
            main,
        })
    }
}

impl World for ProjectWorld {
    fn library(&self) -> &LazyHash<Library> {
        &self.library
    }

    fn book(&self) -> &LazyHash<FontBook> {
        self.fonts.book()
    }

    fn main(&self) -> FileId {
        self.main
    }

    fn source(&self, id: FileId) -> FileResult<Source> {
        self.files.source(id)
    }

    fn file(&self, id: FileId) -> FileResult<Bytes> {
        self.files.file(id)
    }

    fn font(&self, index: usize) -> Option<Font> {
        self.fonts.font(index)
    }

    fn today(&self, _offset: Option<Duration>) -> Option<Datetime> {
        None
    }
}

fn map_diagnostics(
    world: &ProjectWorld,
    diagnostics: impl IntoIterator<Item = SourceDiagnostic>,
) -> Vec<Diagnostic> {
    diagnostics
        .into_iter()
        .map(|diagnostic| {
            let span = diagnostic.span;
            let file = span
                .id()
                .map(|id| id.vpath().get_without_slash().to_owned());
            let position = world
                .range(span)
                .and_then(|range| world.source(span.id()?).ok().map(|s| (s, range)))
                .and_then(|(source, range)| source.lines().byte_to_line_column(range.start));

            Diagnostic {
                severity: match diagnostic.severity {
                    Severity::Error => "error",
                    Severity::Warning => "warning",
                }
                .to_owned(),
                file: file.unwrap_or_default(),
                line: position.map_or(1, |(line, _)| line + 1),
                column: position.map_or(1, |(_, column)| column + 1),
                message: diagnostic.message.into(),
            }
        })
        .collect()
}

/// Compiles the Project's main file; Typst source errors return in `diagnostics` with no document.
/// Caller is responsible for ensuring `main.typ` exists at `root`.
pub(crate) fn compile_project(
    root: impl AsRef<Path>,
    fallback_title: &str,
) -> Result<CompiledDocument, CompileError> {
    let world = ProjectWorld::new(root.as_ref())?;

    let Warned { output, warnings } = typst::compile::<PagedDocument>(&world);
    let (document, pages) = match output {
        Ok(mut document) => {
            if document.info_mut().title.is_none() {
                document.info_mut().title = Some(fallback_title.into());
            }
            let pages = document
                .pages()
                .iter()
                .map(|page| {
                    typst_render::render(page, &Default::default())
                        .encode_png()
                        .map_err(|err| CompileError::Export(err.to_string()))
                })
                .collect::<Result<Vec<_>, _>>()?;
            (Some(document), pages)
        }
        Err(errors) => {
            let mut document = CompiledDocument {
                document: None,
                pages: Vec::new(),
                diagnostics: map_diagnostics(&world, errors),
            };
            document
                .diagnostics
                .extend(map_diagnostics(&world, warnings));
            return Ok(document);
        }
    };

    Ok(CompiledDocument {
        document,
        pages,
        diagnostics: map_diagnostics(&world, warnings),
    })
}

/// Exports an already compiled Document with the requested PDF options.
pub(crate) fn export_pdf(
    document: &PagedDocument,
    options: &PdfOptions,
) -> Result<Vec<u8>, CompileError> {
    typst_pdf::pdf(document, options).map_err(|errors| CompileError::Typst(join_messages(&errors)))
}

pub(crate) fn join_messages(diagnostics: &[SourceDiagnostic]) -> String {
    diagnostics
        .iter()
        .map(|diagnostic| diagnostic.message.as_str())
        .collect::<Vec<_>>()
        .join("; ")
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::path::PathBuf;
    use uuid::Uuid;

    const PIXEL: &[u8] = &[
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44,
        0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f,
        0x15, 0xc4, 0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0xda, 0x63, 0xf8,
        0xcf, 0xc0, 0xf0, 0x1f, 0x00, 0x05, 0x00, 0x01, 0xff, 0x56, 0xc7, 0x2f, 0x0d, 0x00, 0x00,
        0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
    ];

    fn temp_root() -> PathBuf {
        std::env::temp_dir().join(format!("scribers-compiler-{}", Uuid::new_v4()))
    }

    #[test]
    fn compile_project_uses_fallback_title_but_keeps_explicit_title() {
        use typst::model::Document;

        let root = temp_root();
        fs::create_dir_all(&root).expect("criar diretório");

        fs::write(root.join("main.typ"), "Texto sem título\n").expect("escrever principal");
        let fallback = compile_project(&root, "Project Name").expect("compilar projeto");
        let title = fallback
            .document
            .as_ref()
            .expect("documento compilado")
            .info()
            .title
            .as_deref();
        assert_eq!(title, Some("Project Name"), "título fallback");

        fs::write(
            root.join("main.typ"),
            "#set document(title: [Meu título])\n",
        )
        .expect("escrever principal");
        let explicit = compile_project(&root, "Project Name").expect("compilar projeto");
        let title = explicit
            .document
            .as_ref()
            .expect("documento compilado")
            .info()
            .title
            .as_deref();
        assert_eq!(title, Some("Meu título"), "título do fonte");
        fs::remove_dir_all(&root).expect("limpar temporário");
    }

    #[test]
    fn compile_project_produces_pdf_and_one_png_per_page() {
        let root = temp_root();
        fs::create_dir_all(&root).expect("criar diretório");
        fs::write(root.join("main.typ"), "= Olá, Typst\n").expect("escrever principal");

        let document = compile_project(&root, "Test Project").expect("compilar projeto");

        assert_eq!(document.pages.len(), 1, "documento deveria ter 1 página");
        let pdf = export_pdf(
            document.document.as_ref().expect("documento compilado"),
            &PdfOptions::default(),
        )
        .expect("exportar PDF");
        assert!(pdf.starts_with(b"%PDF"), "PDF deveria começar com %PDF");
        assert!(!document.pages[0].is_empty(), "PNG da página vazio");
        fs::remove_dir_all(&root).expect("limpar temporário");
    }

    #[test]
    fn compile_project_resolves_include_and_image_from_sibling_files() {
        let root = temp_root();
        fs::create_dir_all(&root).expect("criar diretório");
        fs::write(root.join("main.typ"), "#include(\"cap.typ\")\n").expect("escrever principal");
        fs::write(
            root.join("cap.typ"),
            "= Capítulo\n\n#image(\"fig.png\", width: 40pt)\n",
        )
        .expect("escrever capítulo");
        fs::write(root.join("fig.png"), PIXEL).expect("escrever imagem");

        let document = compile_project(&root, "Test Project").expect("compilar projeto");

        assert!(
            !document.diagnostics.iter().any(|d| d.severity == "error"),
            "include/image deveriam resolver: {:?}",
            document.diagnostics
        );
        assert!(document.document.is_some(), "Documento deveria existir");
        fs::remove_dir_all(&root).expect("limpar temporário");
    }

    #[test]
    fn compile_project_reports_broken_include_with_main_file_position() {
        let root = temp_root();
        fs::create_dir_all(&root).expect("criar diretório");
        fs::write(root.join("main.typ"), "#include(\"ausente.typ\")\n")
            .expect("escrever principal");

        let document = compile_project(&root, "Test Project").expect("diagnósticos não são Err");

        assert!(
            document.diagnostics.iter().any(|d| {
                d.severity == "error"
                    && d.file == "main.typ"
                    && d.line == 1
                    && d.column > 1
                    && d.message.contains("ausente.typ")
            }),
            "esperado erro em main.typ, obtido {:?}",
            document.diagnostics
        );
        assert!(
            document.document.is_none(),
            "Documento não deveria existir após erro"
        );
        fs::remove_dir_all(&root).expect("limpar temporário");
    }

    #[test]
    fn compile_project_preserves_typst_warnings() {
        let root = temp_root();
        fs::create_dir_all(&root).expect("criar diretório");
        fs::write(root.join("main.typ"), "#show page: it => it\n\nTexto\n")
            .expect("escrever principal");

        let document = compile_project(&root, "Test Project").expect("compilar projeto");

        assert!(
            document
                .diagnostics
                .iter()
                .any(|d| d.severity == "warning" && d.file == "main.typ"),
            "esperado aviso em main.typ, obtido {:?}",
            document.diagnostics
        );
        fs::remove_dir_all(&root).expect("limpar temporário");
    }
}
