use std::path::PathBuf;

use crate::compile::CompileCache;
use crate::db::ProjectRepository;
use crate::error::ApiError;

#[derive(Clone)]
pub(crate) struct AppState {
    pub(crate) repo: ProjectRepository,
    pub(crate) data_dir: PathBuf,
    pub(crate) compile_cache: CompileCache,
}

/// Runs blocking filesystem I/O outside the async runtime.
///
/// File handlers use `std::fs`, which blocks the thread; running them inside
/// `spawn_blocking` avoids stalling Tokio worker threads.
pub(crate) async fn blocking<T, F>(task: F) -> Result<T, ApiError>
where
    F: FnOnce() -> Result<T, ApiError> + Send + 'static,
    T: Send + 'static,
{
    tokio::task::spawn_blocking(task)
        .await
        .map_err(|error| ApiError::internal(format!("I/O task interrupted: {error}")))?
}
