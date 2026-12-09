use std::path::PathBuf;

use axum::http::StatusCode;
use serde_json::Value;
use uuid::Uuid;

use super::*;
use crate::db::ProjectRepository;
use crate::files::FileStore;
use crate::testutil::{get, post};

async fn fixture() -> (AppState, PathBuf) {
    let data_dir = std::env::temp_dir().join(format!("scribers-api-compile-{}", Uuid::new_v4()));
    let repo = ProjectRepository::new(&data_dir).await.unwrap();
    let state = AppState {
        repo,
        data_dir: data_dir.clone(),
        compile_cache: crate::compile::CompileCache::new(),
    };
    (state, data_dir)
}

async fn create_project(state: &AppState, data_dir: &PathBuf) -> String {
    let project = state.repo.create("Project A").await.unwrap();
    FileStore::create(data_dir, &project.id).unwrap();
    project.id
}

async fn compile_generation(state: &AppState, data_dir: &PathBuf) -> (String, u64) {
    let id = create_project(state, data_dir).await;
    let response = post(
        router(state.clone()),
        &format!("/api/projects/{id}/compile"),
    )
    .await;
    assert_eq!(response.status, StatusCode::OK, "{:?}", response.status);
    let body: Value = serde_json::from_slice(&response.body).unwrap();
    let generation = body["generation"].as_u64().expect("geração da compilação");
    (id, generation)
}

#[tokio::test]
async fn post_compile_should_return_ok_with_pages_and_no_diagnostics() {
    let (state, data_dir) = fixture().await;
    let id = create_project(&state, &data_dir).await;

    let response = post(router(state), &format!("/api/projects/{id}/compile")).await;

    assert_eq!(response.status, StatusCode::OK, "{:?}", response.status);
    let body: Value = serde_json::from_slice(&response.body).unwrap();
    assert_eq!(body["ok"].as_bool(), Some(true), "{body}");
    assert!(body["pages"].as_u64().unwrap_or(0) >= 1, "{body}");
    assert_eq!(body["diagnostics"].as_array().unwrap().len(), 0, "{body}");
    assert_eq!(body["generation"].as_u64(), Some(1), "{body}");
    std::fs::remove_dir_all(&data_dir).unwrap();
}

#[tokio::test]
async fn post_compile_should_report_diagnostics_when_source_breaks() {
    let (state, data_dir) = fixture().await;
    let id = create_project(&state, &data_dir).await;
    let ok = post(
        router(state.clone()),
        &format!("/api/projects/{id}/compile"),
    )
    .await;
    assert_eq!(ok.status, StatusCode::OK, "{:?}", ok.status);

    std::fs::write(
        data_dir.join("projects").join(&id).join("main.typ"),
        "#include(\"ausente.typ\")\n",
    )
    .unwrap();

    let response = post(router(state), &format!("/api/projects/{id}/compile")).await;

    assert_eq!(response.status, StatusCode::OK, "{:?}", response.status);
    let body: Value = serde_json::from_slice(&response.body).unwrap();
    assert_eq!(body["ok"].as_bool(), Some(false), "{body}");
    let diagnostic = body["diagnostics"]
        .as_array()
        .unwrap()
        .iter()
        .find(|d| d["severity"] == "error")
        .expect("deveria haver um diagnóstico de erro");
    assert_eq!(
        diagnostic["file"].as_str(),
        Some("main.typ"),
        "{diagnostic}"
    );
    assert_eq!(diagnostic["line"].as_u64(), Some(1), "{diagnostic}");
    assert!(
        diagnostic["column"].as_u64().unwrap_or(0) >= 1,
        "{diagnostic}"
    );
    std::fs::remove_dir_all(&data_dir).unwrap();
}

#[tokio::test]
async fn get_preview_should_serve_png_with_no_store() {
    let (state, data_dir) = fixture().await;
    let (id, generation) = compile_generation(&state, &data_dir).await;

    let response = get(
        router(state),
        &format!("/api/projects/{id}/preview?page=1&generation={generation}"),
    )
    .await;

    assert_eq!(response.status, StatusCode::OK, "{:?}", response.status);
    assert_eq!(response.content_type(), "image/png");
    assert_eq!(response.cache_control(), "no-store");
    assert!(
        response.body.starts_with(b"\x89PNG\r\n\x1a\n"),
        "corpo deveria ser PNG"
    );
    std::fs::remove_dir_all(&data_dir).unwrap();
}

#[tokio::test]
async fn get_pdf_should_serve_pdf_with_no_store() {
    let (state, data_dir) = fixture().await;
    let (id, generation) = compile_generation(&state, &data_dir).await;

    let response = get(
        router(state),
        &format!("/api/projects/{id}/pdf?generation={generation}"),
    )
    .await;

    assert_eq!(response.status, StatusCode::OK, "{:?}", response.status);
    assert_eq!(response.content_type(), "application/pdf");
    assert_eq!(response.cache_control(), "no-store");
    assert!(response.body.starts_with(b"%PDF"), "corpo deveria ser PDF");
    std::fs::remove_dir_all(&data_dir).unwrap();
}

#[tokio::test]
async fn get_preview_should_return_404_for_page_out_of_range() {
    let (state, data_dir) = fixture().await;
    let (id, generation) = compile_generation(&state, &data_dir).await;

    let response = get(
        router(state),
        &format!("/api/projects/{id}/preview?page=999&generation={generation}"),
    )
    .await;

    assert_eq!(response.status, StatusCode::NOT_FOUND);
    std::fs::remove_dir_all(&data_dir).unwrap();
}

#[tokio::test]
async fn post_compile_should_reject_invalid_project_id_with_400() {
    let (state, data_dir) = fixture().await;

    let response = post(router(state), "/api/projects/%2E%2E%2Fsegredo/compile").await;

    assert_eq!(response.status, StatusCode::BAD_REQUEST);
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn get_pdf_should_return_404_for_unknown_generation() {
    let (state, data_dir) = fixture().await;
    let (id, generation) = compile_generation(&state, &data_dir).await;

    let response = get(
        router(state),
        &format!("/api/projects/{id}/pdf?generation={}", generation + 1),
    )
    .await;

    assert_eq!(response.status, StatusCode::NOT_FOUND);
    std::fs::remove_dir_all(&data_dir).unwrap();
}
