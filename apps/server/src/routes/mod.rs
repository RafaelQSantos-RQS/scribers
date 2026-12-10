//! HTTP router: maps each API resource to its domain service.

mod compile;
mod files;
mod projects;

use axum::{
    Json, Router,
    routing::{any, get},
};
use serde_json::{Value, json};
use tower_http::services::{ServeDir, ServeFile};
use uuid::Uuid;

use crate::db::{DbError, Project};
use crate::{config, error::ApiError, state::AppState};

impl From<DbError> for ApiError {
    fn from(error: DbError) -> Self {
        match error {
            DbError::InvalidName => Self::bad_request(error.to_string()),
            DbError::NotFound => Self::not_found(error.to_string()),
            other => Self::internal(other.to_string()),
        }
    }
}

fn validate_id(id: &str) -> Result<Uuid, ApiError> {
    Uuid::parse_str(id).map_err(|_| ApiError::bad_request("invalid project id"))
}

/// Ensures the Project exists without side effects on disk and returns its metadata.
async fn ensure_project(state: &AppState, id: Uuid) -> Result<Project, ApiError> {
    match state.repo.find(id).await {
        Ok(project) => Ok(project),
        Err(DbError::NotFound) => Err(ApiError::not_found("project not found")),
        Err(error) => Err(error.into()),
    }
}

pub(crate) fn router(state: AppState) -> Router {
    let router = Router::new()
        .route("/api/health", get(health))
        .route("/api/{*rest}", any(api_not_found))
        .merge(projects::router(state.clone()))
        .merge(files::router(state.clone()))
        .merge(compile::router(state));

    // Angular's application builder emits index.html under `browser/`; without dist, serve API only.
    match config::web_dist() {
        Some(dist) => {
            tracing::info!(dist = %dist.display(), "serving SPA");
            // `.fallback` (not `not_found_service`) preserves 200 when serving SPA index.html.
            let spa = ServeDir::new(&dist).fallback(ServeFile::new(dist.join("index.html")));
            router.fallback_service(spa)
        }
        None => {
            tracing::warn!("SPA dist not found; serving /api only (set SCRIBERS_WEB_DIST)");
            router
        }
    }
}

async fn health() -> Json<Value> {
    Json(json!({ "status": "ok" }))
}

async fn api_not_found() -> ApiError {
    ApiError::not_found("route not found")
}

#[cfg(test)]
mod tests {
    use axum::http::StatusCode;
    use uuid::Uuid;

    use crate::{db::ProjectRepository, state::AppState};

    #[tokio::test]
    async fn health_check_returns_200() {
        let temp = std::env::temp_dir().join(format!("scribers-health-{}", Uuid::new_v4()));
        let repo = ProjectRepository::new(&temp).await.unwrap();
        let state = AppState {
            repo,
            data_dir: temp.clone(),
            compile_cache: crate::compile::CompileCache::new(),
        };

        let response = crate::testutil::get(super::router(state), "/api/health").await;

        assert_eq!(response.status, StatusCode::OK);
        assert!(response.text().contains("\"status\":\"ok\""));
        std::fs::remove_dir_all(&temp).unwrap();
    }
}
