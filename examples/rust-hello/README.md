# Rust hello

A Rust HTTP Worker with a health check and a synthetic greeting that changes by stage. Docker builds the Rust binary from `Cargo.toml` and `Cargo.lock`.

## Run locally

From this directory, build and run the container with Docker Compose:

```sh
docker compose run --build --rm -p 127.0.0.1:8080:8080 -e DEPLOY_STAGE=dev -e GREETING='Hello from development!' hello
```

In another terminal:

```sh
curl -fsS 'http://127.0.0.1:8080/healthz'
curl -fsS 'http://127.0.0.1:8080/hello'
```

`/healthz` returns `{"ok":true}`. `/hello` returns `{"greeting":"Hello from development!","stage":"dev"}`. Pass `-e DEPLOY_STAGE=qa -e GREETING='Hello from QA!'` to match QA. Press Ctrl-C to stop the container.

## Preview and deploy

Use a CLI build with the Applications commands and an existing CLI config. Version 0.17.0 lacks these commands. Set `DEV_CONFIG_ID` to the name of your Dev config. Set `QA_CONFIG_ID` to your QA config.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset
ctxl app print --stage qa --config-id "$QA_CONFIG_ID" --compose-reader subset
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset --dry-run
```

For QA, pass `--stage qa` and the separate QA tenant config. Review the plan before removing `--dry-run`.

## GitHub Actions

In the examples repository, run **Deploy an example** with example `rust-hello` and stage
`dev`. Verify the deployment using the checks above against the deployed Worker
origin, then use the same example with stage `qa` and the full Dev-verified
commit SHA. See the [deployment guide](../../.github/DEPLOY.md) for runner and target setup.
