//! Project ID and source file name validation.
//!
//! All path-safety rules live here so route handlers never duplicate them.

use super::FileKind;
use super::error::FileError;

pub(crate) fn validate_project_id(project_id: &str) -> Result<(), FileError> {
    if project_id.is_empty()
        || project_id == "."
        || project_id == ".."
        || project_id.contains("..")
        || project_id.chars().any(|c| matches!(c, '/' | '\\' | '\0'))
    {
        return Err(FileError::InvalidName);
    }
    Ok(())
}

pub(crate) fn validate_name(name: &str) -> Result<FileKind, FileError> {
    if name.is_empty()
        || name == "."
        || name == ".."
        || name.contains("..")
        || name.chars().any(|c| matches!(c, '/' | '\\' | '\0'))
    {
        return Err(FileError::InvalidName);
    }
    kind_for(name).ok_or(FileError::UnsupportedExtension)
}

pub(crate) fn kind_for(name: &str) -> Option<FileKind> {
    let ext = name.rsplit_once('.')?.1;
    if ext.eq_ignore_ascii_case("typ") {
        Some(FileKind::Typst)
    } else if ["png", "jpg", "jpeg", "svg"]
        .iter()
        .any(|image| ext.eq_ignore_ascii_case(image))
    {
        Some(FileKind::Image)
    } else {
        None
    }
}
