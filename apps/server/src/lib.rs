//! Core ScribeRS server: router, state, and services.
//!
//! Public API is minimal: [`app`] builds the router (used by integration tests)
//! and [`run`] is the binary bootstrap. Everything else is crate-internal.

mod compile;
mod config;
mod db;
mod entities;
mod error;
mod files;
mod routes;
mod state;

#[cfg(test)]
mod testutil;

use std::path::Path;

use axum::Router;
use tracing_subscriber::EnvFilter;

pub use error::ApiError;

/// Builds the full router for a data directory without starting a server.
pub async fn app(data_dir: impl AsRef<Path>) -> Result<Router, ApiError> {
    let data_dir = data_dir.as_ref().to_path_buf();
    let repo = db::ProjectRepository::new(&data_dir).await?;
    let state = state::AppState {
        repo,
        data_dir,
        compile_cache: compile::CompileCache::new(),
    };
    Ok(routes::router(state))
}

/// Starts the server and shuts down gracefully on Ctrl+C or SIGTERM.
pub async fn run() {
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")),
        )
        .init();

    let config = config::Config::from_env();
    let router = app(&config.data_dir)
        .await
        .expect("failed to open project database");

    let listener = tokio::net::TcpListener::bind(&config.bind)
        .await
        .expect("failed to bind TCP listener");

    tracing::info!(
        bind = %config.bind,
        data_dir = %config.data_dir.display(),
        "ScribeRS started"
    );

    axum::serve(listener, router)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .expect("server exited with error");

    tracing::info!("ScribeRS stopped");
}

// Resolves on Ctrl+C or SIGTERM so in-flight requests can finish before exit.
async fn shutdown_signal() {
    let ctrl_c = async {
        tokio::signal::ctrl_c()
            .await
            .expect("failed to install Ctrl+C handler");
    };

    #[cfg(unix)]
    let terminate = async {
        tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
            .expect("failed to install SIGTERM handler")
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {}
        _ = terminate => {}
    }
}
