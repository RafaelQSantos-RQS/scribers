use axum::{
    Json, Router,
    body::Body,
    extract::{Path, Query, State},
    http::{StatusCode, header},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use serde::Deserialize;

use super::{ensure_project, validate_id};
use crate::compile::CompileOutcome;
use crate::error::ApiError;
use crate::state::AppState;

pub(crate) fn router(state: AppState) -> Router {
    Router::new()
        .route("/api/projects/{id}/compile", post(compile))
        .route("/api/projects/{id}/preview", get(preview))
        .route("/api/projects/{id}/pdf", get(pdf))
        .with_state(state)
}

async fn compile(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<CompileOutcome>, ApiError> {
    let uuid = validate_id(&id)?;
    ensure_project(&state, uuid).await?;
    let root = state.data_dir.join("projects").join(&id);
    let outcome = state.compile_cache.compile(&id, root).await?;
    Ok(Json(outcome))
}

#[derive(Deserialize)]
struct PreviewQuery {
    page: usize,
    generation: u64,
}

#[derive(Deserialize)]
struct DocumentQuery {
    generation: u64,
}

async fn preview(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Query(query): Query<PreviewQuery>,
) -> Result<Response, ApiError> {
    let artifact = state
        .compile_cache
        .artifact(&id, query.generation)
        .ok_or_else(|| ApiError::not_found("artifact not found"))?;
    let png = query
        .page
        .checked_sub(1)
        .and_then(|index| artifact.pages.get(index))
        .ok_or_else(|| ApiError::not_found("page not found"))?
        .as_ref()
        .clone();
    Ok((
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "image/png"),
            (header::CACHE_CONTROL, "no-store"),
        ],
        Body::from(png),
    )
        .into_response())
}

async fn pdf(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Query(query): Query<DocumentQuery>,
) -> Result<Response, ApiError> {
    let artifact = state
        .compile_cache
        .artifact(&id, query.generation)
        .ok_or_else(|| ApiError::not_found("artifact not found"))?;
    Ok((
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "application/pdf"),
            (header::CACHE_CONTROL, "no-store"),
        ],
        Body::from(artifact.pdf.as_ref().clone()),
    )
        .into_response())
}

#[cfg(test)]
mod tests;
