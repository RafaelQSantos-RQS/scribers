//! Helpers dos testes de integração: sobem a aplicação da lib e chamam o
//! roteador direto, sem abrir porta.

use std::path::PathBuf;

use axum::{
    Router,
    body::{Body, to_bytes},
    http::Request,
};
use tower::ServiceExt;
use uuid::Uuid;

pub fn temp_data_dir() -> PathBuf {
    std::env::temp_dir().join(format!("scribers-lib-{}", Uuid::new_v4()))
}

pub async fn app(data_dir: &PathBuf) -> Router {
    scribers_server::app(data_dir)
        .await
        .expect("build application")
}

pub async fn get(app: Router, uri: &str) -> (u16, String) {
    let request = Request::builder()
        .uri(uri)
        .body(Body::empty())
        .expect("requisição de teste válida");

    let response = app.oneshot(request).await.expect("resposta do roteador");
    let status = response.status().as_u16();
    let body = to_bytes(response.into_body(), usize::MAX)
        .await
        .expect("corpo da resposta")
        .to_vec();

    (
        status,
        String::from_utf8(body).expect("corpo da resposta em UTF-8"),
    )
}
