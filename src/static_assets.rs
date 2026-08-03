use axum::body::Body;
use axum::http::{header, StatusCode, Uri};
use axum::response::{IntoResponse, Response};
use rust_embed::RustEmbed;

use crate::error::AppError;

/// The compiled Vite app, embedded into the binary at build time.
/// In debug builds rust-embed reads ui/dist from disk instead, so a
/// fresh `npm run build` shows up without recompiling the server.
#[derive(RustEmbed)]
#[folder = "ui/dist"]
struct Assets;

pub async fn handler(uri: Uri) -> Response {
    let path = uri.path().trim_start_matches('/');

    // Unknown /api routes get the JSON 404 envelope, not the SPA shell.
    if path.starts_with("api/") {
        return AppError::NotFound(format!("no such endpoint: /{path}")).into_response();
    }

    if !path.is_empty() {
        if let Some(asset) = Assets::get(path) {
            return serve(path, asset);
        }
    }

    // SPA fallback: any other route serves index.html and the client
    // router takes over (this is what makes deep links work).
    match Assets::get("index.html") {
        Some(asset) => serve("index.html", asset),
        None => (
            StatusCode::SERVICE_UNAVAILABLE,
            "UI not built. Run `npm install && npm run build` inside ui/, then restart (debug) or rebuild (release) the server.",
        )
            .into_response(),
    }
}

fn serve(path: &str, asset: rust_embed::EmbeddedFile) -> Response {
    let mime = mime_guess::from_path(path).first_or_octet_stream();
    // Vite fingerprints everything under assets/, so those can be cached
    // forever; index.html must always be revalidated.
    let cache = if path.starts_with("assets/") {
        "public, max-age=31536000, immutable"
    } else {
        "no-cache"
    };
    let body = match asset.data {
        std::borrow::Cow::Borrowed(bytes) => Body::from(bytes),
        std::borrow::Cow::Owned(bytes) => Body::from(bytes),
    };
    (
        [
            (header::CONTENT_TYPE, mime.as_ref().to_string()),
            (header::CACHE_CONTROL, cache.to_string()),
        ],
        body,
    )
        .into_response()
}
