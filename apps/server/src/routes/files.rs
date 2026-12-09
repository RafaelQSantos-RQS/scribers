use axum::{
    Json, Router,
    body::{Body, to_bytes},
    extract::{DefaultBodyLimit, FromRequest, Multipart, Path, Request, State},
    http::{StatusCode, header},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use serde::{Deserialize, Serialize};

use super::{ensure_project, validate_id};
use crate::error::ApiError;
use crate::files::{FileEntry, FileError, FileKind, FileStore};
use crate::state::{AppState, blocking};

impl From<FileError> for ApiError {
    fn from(error: FileError) -> Self {
        match error {
            FileError::InvalidName | FileError::UnsupportedExtension | FileError::Reserved => {
                Self::bad_request(error.to_string())
            }
            FileError::NotFound => Self::not_found(error.to_string()),
            FileError::AlreadyExists => Self::conflict(error.to_string()),
            FileError::Io(_) => Self::internal(error.to_string()),
        }
    }
}

const MAX_UPLOAD_BYTES: usize = 10 * 1024 * 1024;

pub(crate) fn router(state: AppState) -> Router {
    Router::new()
        .route(
            "/api/projects/{id}/files",
            get(list_files).post(create_file),
        )
        .route(
            "/api/projects/{id}/files/upload",
            post(upload_file).layer(DefaultBodyLimit::max(MAX_UPLOAD_BYTES)),
        )
        .route(
            "/api/projects/{id}/files/{name}",
            get(read_file)
                .put(write_file)
                .patch(rename_file)
                .delete(delete_file),
        )
        .with_state(state)
}

#[derive(Serialize)]
struct FileDto {
    name: String,
    kind: &'static str,
    size: u64,
}

impl From<&FileEntry> for FileDto {
    fn from(entry: &FileEntry) -> Self {
        Self {
            name: entry.name.clone(),
            kind: match entry.kind {
                FileKind::Typst => "typ",
                FileKind::Image => "image",
            },
            size: entry.size,
        }
    }
}

async fn store_for(state: &AppState, project_id: &str) -> Result<FileStore, ApiError> {
    let uuid = validate_id(project_id)?;
    ensure_project(state, uuid).await?;
    // `open` does not touch disk so GETs don't recreate missing dirs or main.typ.
    let store = FileStore::open(&state.data_dir, project_id)?;
    if !store.exists() {
        return Err(ApiError::not_found("project files not found"));
    }
    Ok(store)
}

async fn list_files(
    State(state): State<AppState>,
    Path(project_id): Path<String>,
) -> Result<Json<Vec<FileDto>>, ApiError> {
    let store = store_for(&state, &project_id).await?;
    let entries = blocking(move || -> Result<Vec<FileEntry>, ApiError> {
        Ok(store.list()?)
    })
    .await?;
    Ok(Json(entries.iter().map(FileDto::from).collect()))
}

#[derive(Deserialize)]
struct CreateRequest {
    name: String,
}

async fn create_file(
    State(state): State<AppState>,
    Path(project_id): Path<String>,
    Json(payload): Json<CreateRequest>,
) -> Result<(StatusCode, Json<FileDto>), ApiError> {
    let store = store_for(&state, &project_id).await?;
    let name = blocking(move || -> Result<String, ApiError> {
        store.create_empty_typ(&payload.name)?;
        Ok(payload.name)
    })
    .await?;
    Ok((
        StatusCode::CREATED,
        Json(FileDto {
            name,
            kind: "typ",
            size: 0,
        }),
    ))
}

async fn read_file(
    State(state): State<AppState>,
    Path((project_id, name)): Path<(String, String)>,
) -> Result<Response, ApiError> {
    let store = store_for(&state, &project_id).await?;
    let bytes = blocking(move || -> Result<Vec<u8>, ApiError> {
        Ok(store.read(&name)?)
    })
    .await?;
    Ok((
        StatusCode::OK,
        [(header::CONTENT_TYPE, "text/plain; charset=utf-8")],
        Body::from(bytes),
    )
        .into_response())
}

async fn write_file(
    State(state): State<AppState>,
    Path((project_id, name)): Path<(String, String)>,
    text: String,
) -> Result<StatusCode, ApiError> {
    let store = store_for(&state, &project_id).await?;
    blocking(move || -> Result<(), ApiError> {
        store.write_text(&name, &text)?;
        Ok(())
    })
    .await?;
    Ok(StatusCode::OK)
}

#[derive(Deserialize)]
struct RenameRequest {
    #[serde(rename = "newName")]
    new_name: String,
}

async fn rename_file(
    State(state): State<AppState>,
    Path((project_id, name)): Path<(String, String)>,
    Json(payload): Json<RenameRequest>,
) -> Result<StatusCode, ApiError> {
    let store = store_for(&state, &project_id).await?;
    blocking(move || -> Result<(), ApiError> {
        store.rename(&name, &payload.new_name)?;
        Ok(())
    })
    .await?;
    Ok(StatusCode::OK)
}

async fn delete_file(
    State(state): State<AppState>,
    Path((project_id, name)): Path<(String, String)>,
) -> Result<StatusCode, ApiError> {
    let store = store_for(&state, &project_id).await?;
    blocking(move || -> Result<(), ApiError> {
        store.delete(&name)?;
        Ok(())
    })
    .await?;
    Ok(StatusCode::NO_CONTENT)
}

async fn upload_file(
    State(state): State<AppState>,
    Path(project_id): Path<String>,
    request: Request,
) -> Result<(StatusCode, Json<FileDto>), ApiError> {
    let (parts, body) = request.into_parts();
    let body = to_bytes(body, MAX_UPLOAD_BYTES)
        .await
        .map_err(|_| ApiError {
            status: StatusCode::PAYLOAD_TOO_LARGE,
            message: "upload muito grande".into(),
        })?;
    let request = Request::from_parts(parts, Body::from(body));
    let mut multipart = Multipart::from_request(request, &state)
        .await
        .map_err(|_| ApiError::bad_request("invalid multipart"))?;

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|_| ApiError::bad_request("invalid multipart"))?
    {
        if field.name() != Some("file") {
            continue;
        }
        let Some(filename) = field.file_name().map(str::to_owned) else {
            return Err(ApiError::bad_request("missing file name"));
        };
        if filename.is_empty() {
            return Err(ApiError::bad_request("empty file name"));
        }
        let bytes = field
            .bytes()
            .await
            .map_err(|_| ApiError::bad_request("invalid multipart"))?;
        let size = bytes.len() as u64;
        let stored_name = filename.clone();
        let store = store_for(&state, &project_id).await?;
        blocking(move || -> Result<(), ApiError> {
            store.write_bytes(&stored_name, &bytes)?;
            Ok(())
        })
        .await?;
        return Ok((
            StatusCode::CREATED,
            Json(FileDto {
                name: filename,
                kind: "image",
                size,
            }),
        ));
    }
    Err(ApiError::bad_request("missing file field"))
}

#[cfg(test)]
mod tests;
