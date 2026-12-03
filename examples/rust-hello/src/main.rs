use std::env;
use std::error::Error;

use axum::{Json, Router, routing::get};
use serde_json::json;
use tokio::net::TcpListener;
use tokio::signal::unix::{SignalKind, signal};

// The platform stops a Worker with SIGTERM; Ctrl-C sends SIGINT to a local container.
async fn shutdown_signal() {
    let mut terminate = signal(SignalKind::terminate()).expect("install SIGTERM handler");
    let mut interrupt = signal(SignalKind::interrupt()).expect("install SIGINT handler");
    tokio::select! {
        _ = terminate.recv() => {}
        _ = interrupt.recv() => {}
    }
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let port = env::var("PORT")
        .unwrap_or_else(|_| "8080".into())
        .parse::<u16>()?;
    let greeting = env::var("GREETING").unwrap_or_else(|_| "Hello from Rust!".into());
    let stage = env::var("DEPLOY_STAGE").unwrap_or_else(|_| "local".into());

    let app = Router::new()
        .route(
            "/hello",
            get(move || async move { Json(json!({ "greeting": greeting, "stage": stage })) }),
        );

    let listener = TcpListener::bind(("0.0.0.0", port)).await?;
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}
