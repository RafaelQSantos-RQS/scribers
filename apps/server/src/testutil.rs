//! Minimal HTTP client for route tests: calls `Router` directly without binding a port.

use axum::{
    Router,
    body::{Body, to_bytes},
    http::{HeaderMap, Method, Request, StatusCode, header},
};
use tower::ServiceExt;

pub struct TestResponse {
    pub status: StatusCode,
    pub headers: HeaderMap,
    pub body: Vec<u8>,
}

impl TestResponse {
    pub fn text(&self) -> String {
        String::from_utf8(self.body.clone()).expect("corpo da resposta em UTF-8")
    }

    pub fn content_type(&self) -> &str {
        self.header(header::CONTENT_TYPE)
    }

    pub fn cache_control(&self) -> &str {
        self.header(header::CACHE_CONTROL)
    }

    fn header(&self, name: header::HeaderName) -> &str {
        self.headers
            .get(name)
            .and_then(|value| value.to_str().ok())
            .unwrap_or_default()
    }
}

async fn send(
    app: Router,
    method: Method,
    uri: &str,
    body: &str,
    content_type: Option<&str>,
) -> TestResponse {
    let mut builder = Request::builder().method(method).uri(uri);
    if let Some(content_type) = content_type {
        builder = builder.header(header::CONTENT_TYPE, content_type);
    }
    let request = builder
        .body(Body::from(body.to_owned()))
        .expect("requisição de teste válida");

    let response = app.oneshot(request).await.expect("resposta do roteador");
    let status = response.status();
    let headers = response.headers().clone();
    let body = to_bytes(response.into_body(), usize::MAX)
        .await
        .expect("corpo da resposta")
        .to_vec();

    TestResponse {
        status,
        headers,
        body,
    }
}

pub async fn get(app: Router, uri: &str) -> TestResponse {
    send(app, Method::GET, uri, "", None).await
}

pub async fn delete(app: Router, uri: &str) -> TestResponse {
    send(app, Method::DELETE, uri, "", None).await
}

pub async fn post(app: Router, uri: &str) -> TestResponse {
    send(app, Method::POST, uri, "", None).await
}

pub async fn post_json(app: Router, uri: &str, body: &str) -> TestResponse {
    send(app, Method::POST, uri, body, Some("application/json")).await
}

pub async fn put_text(app: Router, uri: &str, body: &str) -> TestResponse {
    send(app, Method::PUT, uri, body, Some("text/plain")).await
}

pub async fn patch_json(app: Router, uri: &str, body: &str) -> TestResponse {
    send(app, Method::PATCH, uri, body, Some("application/json")).await
}

pub async fn post_multipart(app: Router, uri: &str, body: &str, boundary: &str) -> TestResponse {
    let content_type = format!("multipart/form-data; boundary={boundary}");
    send(app, Method::POST, uri, body, Some(&content_type)).await
}
