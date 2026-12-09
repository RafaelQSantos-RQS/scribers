use std::path::PathBuf;

use axum::Router;
use axum::http::StatusCode;
use serde_json::Value;
use uuid::Uuid;

use super::*;
use crate::db::ProjectRepository;
use crate::testutil::{delete, get, patch_json, post_json, post_multipart, put_text};

const BOUNDARY: &str = "----scribers-test-boundary";

async fn fixture() -> (Router, PathBuf, String) {
    let dir = std::env::temp_dir().join(format!("scribers-routes-files-{}", Uuid::new_v4()));
    let repo = ProjectRepository::new(&dir).await.expect("create repository");
    let project = repo.create("Project").await.expect("create project");
    FileStore::create(&dir, &project.id).expect("create store");
    let state = AppState {
        repo,
        data_dir: dir.clone(),
        compile_cache: crate::compile::CompileCache::new(),
    };
    (router(state), dir, project.id)
}

fn multipart(name: &str, filename: Option<&str>, value: &str) -> String {
    let disposition = match filename {
        Some(filename) => format!("; filename=\"{filename}\""),
        None => String::new(),
    };
    format!(
        "--{BOUNDARY}\r\nContent-Disposition: form-data; name=\"{name}\"{disposition}\r\n\r\n{value}\r\n--{BOUNDARY}--\r\n"
    )
}

#[tokio::test]
async fn list_includes_main_typ() {
    let (app, dir, id) = fixture().await;

    let response = get(app, &format!("/api/projects/{id}/files")).await;

    assert_eq!(response.status, StatusCode::OK, "{:?}", response.status);
    let entries: Value = serde_json::from_slice(&response.body).expect("JSON de arquivos");
    assert_eq!(entries[0]["name"].as_str(), Some("main.typ"));
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn read_file_returns_text_and_404_for_missing_file() {
    let (app, dir, id) = fixture().await;
    FileStore::create(&dir, &id)
        .expect("abrir store")
        .write_text("cap.typ", "= Olá")
        .expect("gravar cap.typ");

    let found = get(app.clone(), &format!("/api/projects/{id}/files/cap.typ")).await;
    let missing = get(app, &format!("/api/projects/{id}/files/ausente.typ")).await;

    assert_eq!(found.status, StatusCode::OK, "{:?}", found.status);
    assert!(found.text().contains("= Olá"));
    assert_eq!(found.content_type(), "text/plain; charset=utf-8");
    assert_eq!(missing.status, StatusCode::NOT_FOUND);
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn create_and_write_typ_persists_content() {
    let (app, dir, id) = fixture().await;
    let base = format!("/api/projects/{id}/files");

    let created = post_json(app.clone(), &base, r#"{"name":"cap.typ"}"#).await;
    let written = put_text(app, &format!("{base}/cap.typ"), "= Capítulo\nTexto.\n").await;

    assert_eq!(created.status, StatusCode::CREATED, "{:?}", created.status);
    assert_eq!(written.status, StatusCode::OK, "{:?}", written.status);
    let content = FileStore::create(&dir, &id)
        .expect("abrir store")
        .read("cap.typ")
        .expect("ler cap.typ");
    assert_eq!(content, "= Capítulo\nTexto.\n".as_bytes());
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn rename_moves_typ_file() {
    let (app, dir, id) = fixture().await;
    FileStore::create(&dir, &id)
        .expect("abrir store")
        .write_text("cap.typ", "conteúdo")
        .expect("gravar cap.typ");

    let response = patch_json(
        app,
        &format!("/api/projects/{id}/files/cap.typ"),
        r#"{"newName":"cap1.typ"}"#,
    )
    .await;

    assert_eq!(response.status, StatusCode::OK, "{:?}", response.status);
    let store = FileStore::create(&dir, &id).expect("abrir store");
    assert_eq!(
        store.read("cap1.typ").expect("ler cap1.typ"),
        "conteúdo".as_bytes()
    );
    assert!(store.read("cap.typ").is_err());
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn rename_to_existing_name_returns_409() {
    let (app, dir, id) = fixture().await;
    let store = FileStore::create(&dir, &id).expect("abrir store");
    store.write_text("cap.typ", "um").expect("gravar cap.typ");
    store
        .write_text("outro.typ", "dois")
        .expect("gravar outro.typ");

    let response = patch_json(
        app,
        &format!("/api/projects/{id}/files/cap.typ"),
        r#"{"newName":"outro.typ"}"#,
    )
    .await;

    assert_eq!(
        response.status,
        StatusCode::CONFLICT,
        "{:?}",
        response.status
    );
    assert_eq!(
        store.read("outro.typ").expect("ler outro.typ"),
        "dois".as_bytes(),
        "o destino não deveria ser sobrescrito"
    );
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn delete_removes_typ_file() {
    let (app, dir, id) = fixture().await;
    FileStore::create(&dir, &id)
        .expect("abrir store")
        .write_text("cap.typ", "conteúdo")
        .expect("gravar cap.typ");

    let response = delete(app, &format!("/api/projects/{id}/files/cap.typ")).await;

    assert_eq!(response.status, StatusCode::NO_CONTENT);
    assert!(
        FileStore::create(&dir, &id)
            .expect("abrir store")
            .read("cap.typ")
            .is_err()
    );
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn upload_persists_png_bytes() {
    let (app, dir, id) = fixture().await;
    let png = b"PNG-bytes-para-teste";
    let body = multipart(
        "file",
        Some("fig.png"),
        std::str::from_utf8(png).expect("PNG UTF-8"),
    );

    let response = post_multipart(
        app,
        &format!("/api/projects/{id}/files/upload"),
        &body,
        BOUNDARY,
    )
    .await;

    assert_eq!(
        response.status,
        StatusCode::CREATED,
        "{:?}",
        response.status
    );
    let content = FileStore::create(&dir, &id)
        .expect("abrir store")
        .read("fig.png")
        .expect("ler fig.png");
    assert_eq!(content.as_slice(), png.as_slice());
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn upload_without_file_field_is_rejected() {
    let (app, dir, id) = fixture().await;
    let body = multipart("outro", None, "valor");

    let response = post_multipart(
        app,
        &format!("/api/projects/{id}/files/upload"),
        &body,
        BOUNDARY,
    )
    .await;

    assert_eq!(response.status, StatusCode::BAD_REQUEST);
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn upload_with_empty_filename_is_rejected() {
    let (app, dir, id) = fixture().await;
    let body = multipart("file", Some(""), "conteúdo");

    let response = post_multipart(
        app,
        &format!("/api/projects/{id}/files/upload"),
        &body,
        BOUNDARY,
    )
    .await;

    assert_eq!(response.status, StatusCode::BAD_REQUEST);
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn traversal_name_is_rejected_without_writing() {
    let (app, dir, id) = fixture().await;

    let response = put_text(
        app,
        &format!("/api/projects/{id}/files/..%2Ffora.typ"),
        "vazamento",
    )
    .await;

    assert!(response.status.is_client_error(), "{:?}", response.status);
    assert!(!dir.join("fora.typ").exists());
    assert!(!dir.join("projects/fora.typ").exists());
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn unsupported_extension_is_rejected_without_writing() {
    let (app, dir, id) = fixture().await;

    let response = put_text(app, &format!("/api/projects/{id}/files/notas.txt"), "texto").await;

    assert_eq!(response.status, StatusCode::BAD_REQUEST);
    assert!(!dir.join("projects").join(&id).join("notas.txt").exists());
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn rename_main_typ_is_rejected() {
    let (app, dir, id) = fixture().await;

    let response = patch_json(
        app,
        &format!("/api/projects/{id}/files/main.typ"),
        r#"{"newName":"cap.typ"}"#,
    )
    .await;

    assert!(response.status.is_client_error(), "{:?}", response.status);
    assert!(
        FileStore::create(&dir, &id)
            .expect("abrir store")
            .read("main.typ")
            .is_ok()
    );
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn delete_main_typ_is_rejected() {
    let (app, dir, id) = fixture().await;

    let response = delete(app, &format!("/api/projects/{id}/files/main.typ")).await;

    assert!(response.status.is_client_error(), "{:?}", response.status);
    assert!(
        FileStore::create(&dir, &id)
            .expect("abrir store")
            .read("main.typ")
            .is_ok()
    );
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn list_does_not_recreate_a_missing_project_directory() {
    let (app, dir, id) = fixture().await;
    std::fs::remove_dir_all(dir.join("projects").join(&id)).expect("apagar pasta");

    let response = get(app, &format!("/api/projects/{id}/files")).await;

    assert_eq!(response.status, StatusCode::NOT_FOUND);
    assert!(
        !dir.join("projects").join(&id).exists(),
        "GET não deveria recriar a pasta do projeto"
    );
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn invalid_project_id_returns_400() {
    let (app, dir, _id) = fixture().await;

    let response = get(app, "/api/projects/%2E%2E%2Fsegredo/files").await;

    assert_eq!(response.status, StatusCode::BAD_REQUEST);
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn unknown_project_returns_404() {
    let (app, dir, _id) = fixture().await;

    let response = get(app, &format!("/api/projects/{}/files", Uuid::new_v4())).await;

    assert_eq!(response.status, StatusCode::NOT_FOUND);
    std::fs::remove_dir_all(dir).expect("limpar temp");
}
