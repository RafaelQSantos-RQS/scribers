use std::fmt;
use std::io;

#[derive(Debug)]
pub(crate) enum FileError {
    InvalidName,
    #[allow(dead_code)] // Kept for routes/files.rs until T-42.
    UnsupportedExtension,
    Reserved,
    NotFound,
    AlreadyExists,
    Io(io::Error),
}

impl fmt::Display for FileError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidName => f.write_str("invalid file name"),
            Self::UnsupportedExtension => f.write_str("unsupported file extension"),
            Self::Reserved => f.write_str("main file cannot be modified this way"),
            Self::NotFound => f.write_str("file not found"),
            Self::AlreadyExists => f.write_str("destination file already exists"),
            Self::Io(err) => write!(f, "I/O error: {err}"),
        }
    }
}

impl std::error::Error for FileError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Io(err) => Some(err),
            _ => None,
        }
    }
}

impl From<io::Error> for FileError {
    fn from(err: io::Error) -> Self {
        Self::Io(err)
    }
}
