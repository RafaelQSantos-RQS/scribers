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

fn write_source(data_dir: &PathBuf, id: &str, source: &str) {
    std::fs::write(data_dir.join("projects").join(id).join("main.typ"), source).unwrap();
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
async fn get_pdf_should_export_only_the_requested_pages() {
    let (state, data_dir) = fixture().await;
    let (id, _) = compile_generation(&state, &data_dir).await;
    write_source(&data_dir, &id, "= Primeira\n\n#pagebreak()\n\n= Segunda\n");
    let recompiled = post(
        router(state.clone()),
        &format!("/api/projects/{id}/compile"),
    )
    .await;
    let body: Value = serde_json::from_slice(&recompiled.body).unwrap();
    let generation = body["generation"].as_u64().unwrap();

    let all = get(
        router(state.clone()),
        &format!("/api/projects/{id}/pdf?generation={generation}"),
    )
    .await;
    let subset = get(
        router(state),
        &format!("/api/projects/{id}/pdf?generation={generation}&pages=2"),
    )
    .await;

    assert_eq!(all.status, StatusCode::OK);
    assert_eq!(subset.status, StatusCode::OK, "{:?}", subset.status);
    assert!(subset.body.starts_with(b"%PDF"));
    assert!(
        subset.body.len() < all.body.len(),
        "um PDF de uma página deveria ser menor que o de duas"
    );
    std::fs::remove_dir_all(&data_dir).unwrap();
}

#[tokio::test]
async fn get_pdf_should_reject_invalid_page_ranges() {
    let (state, data_dir) = fixture().await;
    let (id, generation) = compile_generation(&state, &data_dir).await;

    for pages in ["abc", "0", "999", "3-1"] {
        let response = get(
            router(state.clone()),
            &format!("/api/projects/{id}/pdf?generation={generation}&pages={pages}"),
        )
        .await;
        assert_eq!(response.status, StatusCode::BAD_REQUEST, "{pages}");
    }
    std::fs::remove_dir_all(&data_dir).unwrap();
}

#[tokio::test]
async fn get_pdf_should_reject_incompatible_standards() {
    let (state, data_dir) = fixture().await;
    let (id, generation) = compile_generation(&state, &data_dir).await;

    let response = get(
        router(state),
        &format!("/api/projects/{id}/pdf?generation={generation}&standard=2.0&accessible=true"),
    )
    .await;

    assert_eq!(response.status, StatusCode::BAD_REQUEST);
    std::fs::remove_dir_all(&data_dir).unwrap();
}

#[tokio::test]
async fn get_pdf_should_accept_an_archival_standard() {
    let (state, data_dir) = fixture().await;
    let (id, generation) = compile_generation(&state, &data_dir).await;

    let response = get(
        router(state),
        &format!("/api/projects/{id}/pdf?generation={generation}&standard=a-1b"),
    )
    .await;

    assert_eq!(response.status, StatusCode::OK);
    assert!(response.body.starts_with(b"%PDF"));
    std::fs::remove_dir_all(&data_dir).unwrap();
}

#[tokio::test]
async fn get_pdf_should_reject_unknown_standard() {
    let (state, data_dir) = fixture().await;
    let (id, generation) = compile_generation(&state, &data_dir).await;

    let response = get(
        router(state),
        &format!("/api/projects/{id}/pdf?generation={generation}&standard=ua-9"),
    )
    .await;

    assert_eq!(response.status, StatusCode::BAD_REQUEST);
    std::fs::remove_dir_all(&data_dir).unwrap();
}

#[tokio::test]
async fn get_pdf_should_report_pdf_ua_validation_errors() {
    const PIXEL: &[u8] = &[
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44,
        0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f,
        0x15, 0xc4, 0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0xda, 0x63, 0xf8,
        0xcf, 0xc0, 0xf0, 0x1f, 0x00, 0x05, 0x00, 0x01, 0xff, 0x56, 0xc7, 0x2f, 0x0d, 0x00, 0x00,
        0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
    ];
    let (state, data_dir) = fixture().await;
    let id = create_project(&state, &data_dir).await;
    std::fs::write(data_dir.join("projects").join(&id).join("fig.png"), PIXEL).unwrap();
    write_source(
        &data_dir,
        &id,
        "= Título\n#image(\"fig.png\", width: 10pt)\n",
    );
    let compiled = post(
        router(state.clone()),
        &format!("/api/projects/{id}/compile"),
    )
    .await;
    let body: Value = serde_json::from_slice(&compiled.body).unwrap();
    let generation = body["generation"].as_u64().unwrap();

    let response = get(
        router(state),
        &format!("/api/projects/{id}/pdf?generation={generation}&accessible=true"),
    )
    .await;

    assert_eq!(
        response.status,
        StatusCode::BAD_REQUEST,
        "{:?}",
        response.status
    );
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
async fn get_pdf_standards_should_serve_the_full_catalog() {
    let (state, data_dir) = fixture().await;

    let response = get(router(state), "/api/pdf-standards").await;

    assert_eq!(response.status, StatusCode::OK);
    let body: Value = serde_json::from_slice(&response.body).unwrap();
    let standards = body.as_array().expect("lista de padrões");
    assert_eq!(standards.len(), 17);
    assert_eq!(standards[0]["value"], "default");
    assert!(standards.iter().any(|s| s["value"] == "a-4e"));
    assert_eq!(
        standards
            .iter()
            .filter(|s| s["unavailableWithUa1"] == true)
            .count(),
        4
    );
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
