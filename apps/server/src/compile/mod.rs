//! Compilation orchestration: per-Project queue and last-good Document cache.

mod engine;
mod pdf_options;

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::Duration;

use serde::Serialize;
use tokio::sync::Mutex as AsyncMutex;
use typst_layout::PagedDocument;

use crate::compile::engine::{Diagnostic, compile_project, export_pdf};
use crate::error::ApiError;

pub(crate) use pdf_options::{PDF_STANDARDS, PdfExportOptions, PdfStandardDto};

const COMPILE_TIMEOUT: Duration = Duration::from_secs(60);

#[derive(Debug, Clone, Serialize)]
pub(crate) struct CompileOutcome {
    pub(crate) generation: u64,
    pub(crate) ok: bool,
    pub(crate) pages: usize,
    pub(crate) diagnostics: Vec<Diagnostic>,
}

#[derive(Debug, Clone)]
pub(crate) struct Artifact {
    pub(crate) generation: u64,
    pub(crate) document: Arc<PagedDocument>,
    pub(crate) pages: Vec<Arc<Vec<u8>>>,
}

struct ProjectState {
    gate: Arc<AsyncMutex<()>>,
    generation: u64,
    artifact: Option<Artifact>,
}

/// Per-app compilation state (isolated per instance for tests and Project deletion).
#[derive(Clone, Default)]
pub(crate) struct CompileCache {
    projects: Arc<Mutex<HashMap<String, ProjectState>>>,
}

impl CompileCache {
    pub(crate) fn new() -> Self {
        Self::default()
    }

    fn lock(&self) -> Result<MutexGuard<'_, HashMap<String, ProjectState>>, ApiError> {
        self.projects
            .lock()
            .map_err(|_| ApiError::internal("cache de compilação indisponível"))
    }

    // Clones the gate out of the map so the global lock is released before Typst runs.
    fn gate_for(&self, project_id: &str) -> Result<Arc<AsyncMutex<()>>, ApiError> {
        let mut projects = self.lock()?;
        let state = projects
            .entry(project_id.to_owned())
            .or_insert_with(|| ProjectState {
                gate: Arc::new(AsyncMutex::new(())),
                generation: 0,
                artifact: None,
            });
        Ok(Arc::clone(&state.gate))
    }

    /// Serializes compiles per Project while allowing different Projects to run in parallel.
    pub(crate) async fn compile(
        &self,
        project_id: &str,
        root: PathBuf,
        fallback_title: &str,
    ) -> Result<CompileOutcome, ApiError> {
        self.compile_with_timeout(project_id, root, fallback_title, COMPILE_TIMEOUT)
            .await
    }

    async fn compile_with_timeout(
        &self,
        project_id: &str,
        root: PathBuf,
        fallback_title: &str,
        timeout: Duration,
    ) -> Result<CompileOutcome, ApiError> {
        let gate = self.gate_for(project_id)?;
        let _guard = gate.lock().await;

        let generation = {
            let mut projects = self.lock()?;
            let state = projects
                .get_mut(project_id)
                .ok_or_else(|| ApiError::internal("estado de compilação ausente"))?;
            state.generation += 1;
            state.generation
        };

        let fallback_title = fallback_title.to_owned();
        let document = tokio::time::timeout(
            timeout,
            tokio::task::spawn_blocking(move || compile_project(root, &fallback_title)),
        )
        .await
        .map_err(|_| {
            ApiError::gateway_timeout(format!(
                "compilation timed out after {} seconds",
                timeout.as_secs()
            ))
        })?
        .map_err(|error| ApiError::internal(format!("compilation interrupted: {error}")))?
        .map_err(|error| ApiError::internal(error.to_string()))?;

        if document.document.is_none() {
            // Typst source error: keep serving the last valid Document alongside new diagnostics.
            let mut projects = self.lock()?;
            let state = projects
                .get_mut(project_id)
                .ok_or_else(|| ApiError::internal("estado de compilação ausente"))?;
            let (generation, pages) = state.artifact.as_ref().map_or((0, 0), |artifact| {
                (artifact.generation, artifact.pages.len())
            });
            return Ok(CompileOutcome {
                generation,
                ok: false,
                pages,
                diagnostics: document.diagnostics,
            });
        }

        let pages = document.pages.len();
        let diagnostics = document.diagnostics;
        let artifact = Artifact {
            generation,
            document: Arc::new(document.document.expect("documento compilado")),
            pages: document.pages.into_iter().map(Arc::new).collect(),
        };
        {
            let mut projects = self.lock()?;
            let state = projects
                .get_mut(project_id)
                .ok_or_else(|| ApiError::internal("estado de compilação ausente"))?;
            state.artifact = Some(artifact);
        }

        Ok(CompileOutcome {
            generation,
            ok: true,
            pages,
            diagnostics,
        })
    }

    pub(crate) fn artifact(&self, project_id: &str, generation: u64) -> Option<Artifact> {
        let projects = self.lock().ok()?;
        let artifact = projects.get(project_id)?.artifact.clone()?;
        (artifact.generation == generation).then_some(artifact)
    }

    /// Exports the cached Document with per-request PDF options.
    pub(crate) async fn export_pdf(
        &self,
        project_id: &str,
        generation: u64,
        options: PdfExportOptions,
    ) -> Result<Vec<u8>, ApiError> {
        let artifact = self
            .artifact(project_id, generation)
            .ok_or_else(|| ApiError::not_found("artifact not found"))?;
        let pdf_options = options.into_pdf_options(artifact.pages.len())?;
        let document = Arc::clone(&artifact.document);
        tokio::task::spawn_blocking(move || export_pdf(&document, &pdf_options))
            .await
            .map_err(|error| ApiError::internal(format!("export interrupted: {error}")))?
            .map_err(|error| ApiError::bad_request(error.to_string()))
    }

    pub(crate) fn forget(&self, project_id: &str) {
        if let Ok(mut projects) = self.projects.lock() {
            projects.remove(project_id);
        }
    }

    #[cfg(test)]
    fn latest_generation(&self, project_id: &str) -> Option<u64> {
        let projects = self.lock().ok()?;
        projects
            .get(project_id)?
            .artifact
            .as_ref()
            .map(|artifact| artifact.generation)
    }
}

#[cfg(test)]
mod tests;
