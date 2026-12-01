use std::env;
use std::error::Error;

use axum::{Json, Router, routing::get};
use serde_json::json;
use tokio::net::TcpListener;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let port = env::var("PORT")
        .unwrap_or_else(|_| "8080".into())
        .parse::<u16>()?;
    let greeting = env::var("GREETING").unwrap_or_else(|_| "Hello from Rust!".into());
    let stage = env::var("DEPLOY_STAGE").unwrap_or_else(|_| "local".into());

    let app = Router::new()
        .route("/healthz", get(|| async { Json(json!({ "ok": true })) }))
        .route(
            "/hello",
            get(move || async move { Json(json!({ "greeting": greeting, "stage": stage })) }),
        );

    let listener = TcpListener::bind(("0.0.0.0", port)).await?;
    axum::serve(listener, app).await?;
    Ok(())
}
