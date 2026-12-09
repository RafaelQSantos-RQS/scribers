use std::io::ErrorKind;

use axum::{
    Json, Router,
    extract::{Path, State},
    http::StatusCode,
    response::IntoResponse,
    routing::get,
};
use serde::{Deserialize, Serialize};

use super::validate_id;
use crate::db::Project;
use crate::error::ApiError;
use crate::files::FileStore;
use crate::state::{AppState, blocking};

pub(crate) fn router(state: AppState) -> Router {
    Router::new()
        .route("/api/projects", get(list).post(create))
        .route("/api/projects/{id}", get(get_one).delete(remove))
        .with_state(state)
}

#[derive(Deserialize)]
struct CreateProjectRequest {
    name: String,
}

#[derive(Serialize)]
struct ProjectDto {
    id: String,
    name: String,
    created_at: String,
    updated_at: String,
}

impl From<&Project> for ProjectDto {
    fn from(project: &Project) -> Self {
        Self {
            id: project.id.clone(),
            name: project.name.clone(),
            created_at: project.created_at.clone(),
            updated_at: project.updated_at.clone(),
        }
    }
}

async fn list(State(state): State<AppState>) -> Result<Json<Vec<ProjectDto>>, ApiError> {
    let projects = state.repo.list().await?;
    Ok(Json(projects.iter().map(ProjectDto::from).collect()))
}

async fn create(
    State(state): State<AppState>,
    Json(body): Json<CreateProjectRequest>,
) -> Result<impl IntoResponse, ApiError> {
    let project = state.repo.create(&body.name).await?;
    let data_dir = state.data_dir.clone();
    let project_id = project.id.clone();
    if let Err(error) = blocking(move || {
        FileStore::create(&data_dir, &project_id)?;
        Ok(())
    })
    .await
    {
        // Roll back the row so we don't leave a project without a directory.
        if let Ok(uuid) = uuid::Uuid::parse_str(&project.id) {
            let _ = state.repo.delete(uuid).await;
        }
        return Err(error);
    }
    Ok((StatusCode::CREATED, Json(ProjectDto::from(&project))))
}

async fn get_one(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<ProjectDto>, ApiError> {
    let uuid = validate_id(&id)?;
    let project = state.repo.find(uuid).await?;
    Ok(Json(ProjectDto::from(&project)))
}

async fn remove(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    let uuid = validate_id(&id)?;
    state.repo.find(uuid).await?;
    // Remove directory before the DB row; missing directory is not an error.
    let path = state.data_dir.join("projects").join(&id);
    blocking(move || match std::fs::remove_dir_all(&path) {
        Ok(()) => Ok(()),
        Err(error) if error.kind() == ErrorKind::NotFound => Ok(()),
        Err(error) => Err(ApiError::internal(format!(
            "failed to remove files: {error}"
        ))),
    })
    .await?;
    if !state.repo.delete(uuid).await? {
        return Err(ApiError::not_found("project not found"));
    }
    // Evict the deleted Project's compile cache so its artifacts stop being served.
    state.compile_cache.forget(&id);
    Ok(StatusCode::NO_CONTENT)
}

#[cfg(test)]
mod tests;
