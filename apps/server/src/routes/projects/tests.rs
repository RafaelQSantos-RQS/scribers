use std::path::PathBuf;

use axum::http::StatusCode;
use serde_json::Value;
use uuid::Uuid;

use super::*;
use crate::db::ProjectRepository;
use crate::testutil::{delete, get, post_json};

async fn fixture() -> (AppState, PathBuf) {
    let data_dir = std::env::temp_dir().join(format!("scribers-api-projects-{}", Uuid::new_v4()));
    let repo = ProjectRepository::new(&data_dir).await.unwrap();
    let state = AppState {
        repo,
        data_dir: data_dir.clone(),
        compile_cache: crate::compile::CompileCache::new(),
    };
    (state, data_dir)
}

fn id_from(response: &crate::testutil::TestResponse) -> String {
    let body: Value = serde_json::from_slice(&response.body).unwrap();
    body["id"].as_str().unwrap().to_owned()
}

#[tokio::test]
async fn post_creates_project_and_main_source_file() {
    let (state, data_dir) = fixture().await;

    let response = post_json(router(state), "/api/projects", r#"{"name":"Projeto A"}"#).await;

    assert_eq!(
        response.status,
        StatusCode::CREATED,
        "{:?}",
        response.status
    );
    let id = id_from(&response);
    assert!(
        data_dir
            .join("projects")
            .join(&id)
            .join("main.typ")
            .is_file()
    );
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn get_list_returns_created_project() {
    let (state, data_dir) = fixture().await;
    let created = post_json(
        router(state.clone()),
        "/api/projects",
        r#"{"name":"Projeto A"}"#,
    )
    .await;
    let id = id_from(&created);

    let response = get(router(state), "/api/projects").await;

    assert_eq!(response.status, StatusCode::OK, "{:?}", response.status);
    let body: Value = serde_json::from_slice(&response.body).unwrap();
    assert!(
        body.as_array()
            .unwrap()
            .iter()
            .any(|p| p["id"].as_str() == Some(id.as_str()))
    );
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn get_by_id_returns_project_metadata() {
    let (state, data_dir) = fixture().await;
    let created = post_json(
        router(state.clone()),
        "/api/projects",
        r#"{"name":"Projeto A"}"#,
    )
    .await;
    let id = id_from(&created);

    let response = get(router(state), &format!("/api/projects/{id}")).await;

    assert_eq!(response.status, StatusCode::OK, "{:?}", response.status);
    let body: Value = serde_json::from_slice(&response.body).unwrap();
    assert_eq!(body["name"].as_str(), Some("Projeto A"));
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn delete_removes_directory_and_row() {
    let (state, data_dir) = fixture().await;
    let created = post_json(
        router(state.clone()),
        "/api/projects",
        r#"{"name":"Projeto A"}"#,
    )
    .await;
    let id = id_from(&created);

    let response = delete(router(state.clone()), &format!("/api/projects/{id}")).await;

    assert_eq!(response.status, StatusCode::NO_CONTENT);
    assert!(!data_dir.join("projects").join(&id).exists());
    assert!(state.repo.list().await.unwrap().is_empty());
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn delete_succeeds_when_project_directory_is_missing() {
    let (state, data_dir) = fixture().await;
    let created = post_json(
        router(state.clone()),
        "/api/projects",
        r#"{"name":"Projeto A"}"#,
    )
    .await;
    let id = id_from(&created);
    std::fs::remove_dir_all(data_dir.join("projects").join(&id)).unwrap();

    let response = delete(router(state.clone()), &format!("/api/projects/{id}")).await;

    assert_eq!(response.status, StatusCode::NO_CONTENT);
    assert!(state.repo.list().await.unwrap().is_empty());
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn deleting_project_discards_its_compilation_artifact() {
    let (state, data_dir) = fixture().await;
    let created = post_json(
        router(state.clone()),
        "/api/projects",
        r#"{"name":"Projeto A"}"#,
    )
    .await;
    let id = id_from(&created);
    let compiled = state
        .compile_cache
        .compile(&id, data_dir.join("projects").join(&id), "Projeto A")
        .await
        .expect("Compilação");
    assert!(compiled.ok, "Compilação deveria funcionar: {compiled:?}");

    let response = delete(router(state.clone()), &format!("/api/projects/{id}")).await;

    assert_eq!(response.status, StatusCode::NO_CONTENT);
    assert!(
        state
            .compile_cache
            .artifact(&id, compiled.generation)
            .is_none(),
        "artefato de projeto excluído não deveria continuar servível"
    );
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn delete_keeps_row_when_directory_cannot_be_removed() {
    let (state, data_dir) = fixture().await;
    let created = post_json(
        router(state.clone()),
        "/api/projects",
        r#"{"name":"Projeto A"}"#,
    )
    .await;
    let id = id_from(&created);
    let project_dir = data_dir.join("projects").join(&id);
    std::fs::remove_dir_all(&project_dir).unwrap();
    std::fs::write(&project_dir, "bloqueio").unwrap();

    let response = delete(router(state.clone()), &format!("/api/projects/{id}")).await;

    assert_eq!(
        response.status,
        StatusCode::INTERNAL_SERVER_ERROR,
        "{:?}",
        response.status
    );
    assert!(
        state.repo.find(Uuid::parse_str(&id).unwrap()).await.is_ok(),
        "a linha não deveria ser removida quando a pasta não pôde ser apagada"
    );
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn post_rejects_blank_name_without_creating_anything() {
    let (state, data_dir) = fixture().await;

    let response = post_json(router(state.clone()), "/api/projects", r#"{"name":"   "}"#).await;

    assert_eq!(response.status, StatusCode::BAD_REQUEST);
    assert!(state.repo.list().await.unwrap().is_empty());
    assert!(!data_dir.join("projects").exists());
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn post_deletes_row_when_file_store_fails() {
    let (state, data_dir) = fixture().await;
    std::fs::write(data_dir.join("projects"), "bloqueio").unwrap();

    let response = post_json(
        router(state.clone()),
        "/api/projects",
        r#"{"name":"Projeto A"}"#,
    )
    .await;

    assert_eq!(
        response.status,
        StatusCode::INTERNAL_SERVER_ERROR,
        "{:?}",
        response.status
    );
    assert!(state.repo.list().await.unwrap().is_empty());
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn get_returns_404_for_unknown_id() {
    let (state, data_dir) = fixture().await;

    let response = get(router(state), &format!("/api/projects/{}", Uuid::new_v4())).await;

    assert_eq!(response.status, StatusCode::NOT_FOUND);
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn delete_returns_404_for_unknown_id() {
    let (state, data_dir) = fixture().await;

    let response = delete(router(state), &format!("/api/projects/{}", Uuid::new_v4())).await;

    assert_eq!(response.status, StatusCode::NOT_FOUND);
    std::fs::remove_dir_all(data_dir).unwrap();
}

#[tokio::test]
async fn delete_rejects_traversal_id_with_400() {
    let (state, data_dir) = fixture().await;

    let response = delete(router(state), "/api/projects/%2E%2E%2Fsegredo").await;

    assert_eq!(response.status, StatusCode::BAD_REQUEST);
    std::fs::remove_dir_all(data_dir).unwrap();
}
