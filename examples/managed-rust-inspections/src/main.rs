use contextual_worker::{
    Context, Event, MessagingSendToAgentOptions, PlatformError, Value, Worker, anyhow, json,
};

const EQUIPMENT: &str = "forklift";
const RECEIPT_TYPE: &str = "example-managed-inspection-receipt";

fn inspection_id(value: &str) -> Option<&str> {
    let mut bytes = value.bytes();
    let alphanumeric = |c: u8| c.is_ascii_lowercase() || c.is_ascii_digit();
    (value.len() <= 48
        && bytes.next().is_some_and(alphanumeric)
        && bytes.all(|c| alphanumeric(c) || c == b'-'))
    .then_some(value)
}

fn http(status: u16, body: Value) -> Value {
    json!({ "status": status, "headers": { "content-type": "application/json" }, "body": body.to_string() })
}

async fn intake(event: Event, ctx: Context) -> anyhow::Result<Value> {
    let path = event.trigger()["path"].as_str().unwrap_or_default();
    let Some(id) = path.strip_prefix("/inspections/") else {
        return Ok(http(404, json!({ "error": "not found" })));
    };
    if event.trigger()["method"] != "POST" {
        return Ok(http(405, json!({ "error": "use POST" })));
    }
    let Some(id) = inspection_id(id) else {
        return Ok(http(
            400,
            json!({ "error": "expected a lowercase inspection ID" }),
        ));
    };
    let target = ctx.config()["targetAgent"]
        .as_str()
        .ok_or_else(|| anyhow::anyhow!("intake requires targetAgent configuration"))?;
    ctx.messaging()
        .send_to_agent(
            target,
            json!({ "id": id, "equipment": EQUIPMENT }),
            MessagingSendToAgentOptions {
                key: Some(json!(id)),
                ..Default::default()
            },
        )
        .await?;
    Ok(http(202, json!({ "inspectionId": id })))
}

async fn receipt(event: Event, ctx: Context) -> anyhow::Result<Value> {
    let id = event.payload()["id"]
        .as_str()
        .and_then(inspection_id)
        .ok_or_else(|| anyhow::anyhow!("invalid inspection ID"))?;
    anyhow::ensure!(
        event.payload()["equipment"] == EQUIPMENT,
        "expected synthetic forklift inspection"
    );
    let records = ctx.records();
    let result = records
        .create(
            RECEIPT_TYPE,
            json!({ "id": id, "equipment": EQUIPMENT }),
            Default::default(),
        )
        .await;
    if let Err(error) = result {
        if error
            .downcast_ref::<PlatformError>()
            .and_then(PlatformError::response_status)
            != Some(409)
        {
            return Err(error);
        }
        let existing = records.get(RECEIPT_TYPE, id, Default::default()).await?;
        anyhow::ensure!(
            existing["id"] == id && existing["equipment"] == EQUIPMENT,
            "existing receipt does not match the inspection"
        );
    }
    Ok(Value::Null)
}

fn main() -> std::process::ExitCode {
    Worker::new("managed-rust-inspections", env!("CARGO_PKG_VERSION"))
        .handler("intake", intake)
        .handler("receipt", receipt)
        .run()
}
