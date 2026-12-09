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

pub(crate) fn validate_relative_path(path: &str) -> Result<(), FileError> {
    if path.is_empty()
        || path.starts_with('/')
        || path.ends_with('/')
        || path.chars().any(|c| matches!(c, '\\' | '\0'))
    {
        return Err(FileError::InvalidName);
    }

    for segment in path.split('/') {
        if segment.is_empty() || segment == "." || segment == ".." {
            return Err(FileError::InvalidName);
        }
    }

    Ok(())
}

pub(crate) fn kind_for(name: &str) -> FileKind {
    let file_name = name.rsplit('/').next().unwrap_or(name);
    let Some((_, ext)) = file_name.rsplit_once('.') else {
        return FileKind::File;
    };

    if ext.eq_ignore_ascii_case("typ") {
        FileKind::Typst
    } else if ["png", "jpg", "jpeg", "svg", "webp"]
        .iter()
        .any(|image| ext.eq_ignore_ascii_case(image))
    {
        FileKind::Image
    } else {
        FileKind::File
    }
}
