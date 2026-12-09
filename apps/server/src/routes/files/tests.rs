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

    let found = get(app.clone(), &format!("/api/projects/{id}/files/item/cap.typ")).await;
    let missing = get(app, &format!("/api/projects/{id}/files/item/ausente.typ")).await;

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
    let written = put_text(app, &format!("{base}/item/cap.typ"), "= Capítulo\nTexto.\n").await;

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
        &format!("/api/projects/{id}/files/item/cap.typ"),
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
        &format!("/api/projects/{id}/files/item/cap.typ"),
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

    let response = delete(app, &format!("/api/projects/{id}/files/item/cap.typ")).await;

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
        &format!("/api/projects/{id}/files/item/..%2Ffora.typ"),
        "vazamento",
    )
    .await;

    assert!(response.status.is_client_error(), "{:?}", response.status);
    assert!(!dir.join("fora.typ").exists());
    assert!(!dir.join("projects/fora.typ").exists());
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn arbitrary_extension_is_accepted() {
    let (app, dir, id) = fixture().await;

    let response = put_text(
        app,
        &format!("/api/projects/{id}/files/item/notas.txt"),
        "texto",
    )
    .await;

    assert_eq!(response.status, StatusCode::OK);
    assert!(dir.join("projects").join(&id).join("notas.txt").exists());
    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn rename_main_typ_is_rejected() {
    let (app, dir, id) = fixture().await;

    let response = patch_json(
        app,
        &format!("/api/projects/{id}/files/item/main.typ"),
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

    let response = delete(app, &format!("/api/projects/{id}/files/item/main.typ")).await;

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

#[tokio::test]
async fn folder_creation_nested_file_move_and_recursive_delete() {
    let (app, dir, id) = fixture().await;

    let created_folder = post_json(
        app.clone(),
        &format!("/api/projects/{id}/folders"),
        r#"{"name":"chapters"}"#,
    )
    .await;
    assert_eq!(created_folder.status, StatusCode::CREATED);
    let folder_dto: serde_json::Value =
        serde_json::from_slice(&created_folder.body).expect("json");
    assert_eq!(folder_dto["name"], "chapters");
    assert_eq!(folder_dto["kind"], "folder");

    let created_file = post_json(
        app.clone(),
        &format!("/api/projects/{id}/files"),
        r#"{"name":"chapters/intro.typ"}"#,
    )
    .await;
    assert_eq!(created_file.status, StatusCode::CREATED);
    let file_dto: serde_json::Value =
        serde_json::from_slice(&created_file.body).expect("json");
    assert_eq!(file_dto["name"], "chapters/intro.typ");
    assert_eq!(file_dto["kind"], "typ");

    let write = put_text(
        app.clone(),
        &format!("/api/projects/{id}/files/item/chapters/intro.typ"),
        "= Intro",
    )
    .await;
    assert_eq!(write.status, StatusCode::OK);

    let read = get(
        app.clone(),
        &format!("/api/projects/{id}/files/item/chapters/intro.typ"),
    )
    .await;
    assert_eq!(read.status, StatusCode::OK);
    assert_eq!(read.body, b"= Intro");

    let moved = patch_json(
        app.clone(),
        &format!("/api/projects/{id}/files/item/chapters/intro.typ"),
        r#"{"newName":"chapters/part1.typ"}"#,
    )
    .await;
    assert_eq!(moved.status, StatusCode::OK);

    let deleted = delete(
        app.clone(),
        &format!("/api/projects/{id}/files/item/chapters"),
    )
    .await;
    assert_eq!(deleted.status, StatusCode::NO_CONTENT);
    assert!(!dir.join("projects").join(&id).join("chapters").exists());

    std::fs::remove_dir_all(dir).expect("limpar temp");
}

#[tokio::test]
async fn upload_into_subfolder_and_binary_read_content_type() {
    use axum::http::Method;
    use tower::ServiceExt;

    let (app, dir, id) = fixture().await;

    let boundary = "----boundary-t42";
    let mut body = Vec::new();
    body.extend_from_slice(
        format!(
            "--{boundary}\r\nContent-Disposition: form-data; name=\"folder\"\r\n\r\nrefs\r\n"
        )
        .as_bytes(),
    );
    body.extend_from_slice(
        format!(
            "--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"sources.bib\"\r\nContent-Type: text/plain\r\n\r\n@book{{a, title={{A}}}}\r\n--{boundary}--\r\n"
        )
        .as_bytes(),
    );

    let upload_bib = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri(format!("/api/projects/{id}/files/upload"))
                .header(
                    header::CONTENT_TYPE,
                    format!("multipart/form-data; boundary={boundary}"),
                )
                .body(Body::from(body))
                .expect("request"),
        )
        .await
        .expect("resposta");
    assert_eq!(upload_bib.status(), StatusCode::CREATED);
    let bib_bytes = axum::body::to_bytes(upload_bib.into_body(), usize::MAX)
        .await
        .expect("bytes");
    let bib_dto: serde_json::Value = serde_json::from_slice(&bib_bytes).expect("json");
    assert_eq!(bib_dto["name"], "refs/sources.bib");
    assert_eq!(bib_dto["kind"], "file");

    let mut bin_body = Vec::new();
    bin_body.extend_from_slice(
        format!(
            "--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"data.bin\"\r\nContent-Type: application/octet-stream\r\n\r\n"
        )
        .as_bytes(),
    );
    bin_body.extend_from_slice(&[0xFF, 0x00, 0xFE]);
    bin_body.extend_from_slice(format!("\r\n--{boundary}--\r\n").as_bytes());

    let upload_bin = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri(format!("/api/projects/{id}/files/upload"))
                .header(
                    header::CONTENT_TYPE,
                    format!("multipart/form-data; boundary={boundary}"),
                )
                .body(Body::from(bin_body))
                .expect("request"),
        )
        .await
        .expect("resposta");
    assert_eq!(upload_bin.status(), StatusCode::CREATED);

    let read_bin = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::GET)
                .uri(format!("/api/projects/{id}/files/item/data.bin"))
                .body(Body::empty())
                .expect("request"),
        )
        .await
        .expect("resposta");
    assert_eq!(read_bin.status(), StatusCode::OK);
    assert_eq!(
        read_bin.headers().get(header::CONTENT_TYPE).and_then(|v| v.to_str().ok()),
        Some("application/octet-stream")
    );

    let read_bib = app
        .oneshot(
            Request::builder()
                .method(Method::GET)
                .uri(format!("/api/projects/{id}/files/item/refs/sources.bib"))
                .body(Body::empty())
                .expect("request"),
        )
        .await
        .expect("resposta");
    assert_eq!(read_bib.status(), StatusCode::OK);
    assert_eq!(
        read_bib.headers().get(header::CONTENT_TYPE).and_then(|v| v.to_str().ok()),
        Some("text/plain; charset=utf-8")
    );

    std::fs::remove_dir_all(dir).expect("limpar temp");
}
