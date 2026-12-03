# Rust Hello

The Rust Worker serves a greeting and the deployment stage at `/hello`. From this directory, build and run it with the Dev settings in `.env.example`.

```sh
docker compose run --build --rm --env-from-file .env.example -p 127.0.0.1:8080:8080 hello
```

In another terminal, run `curl -fsS http://127.0.0.1:8080/hello`. Expect `{"greeting":"Hello from development!","stage":"dev"}`. The local container reads those values from `.env.example`, so `"stage":"dev"` shows the configuration, not a deployment target. Ctrl-C stops the Worker, and so does the `SIGTERM` the platform sends.

## Preview and deploy

Use a `ctxl` that has the `app print` and `app deploy` commands, and run them from this directory, where `contextual.yaml` lives. `--stage` selects the manifest's Dev or QA values; `--config-id` selects the tenant and silo, so check both before you deploy. Set `DEV_CONFIG_ID` to your Dev config name.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID"
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --dry-run
```

For QA, use `--stage qa` and your QA config. The manifest supplies the greeting for each stage.

In the [examples repository](https://github.com/ContextualIO/application-examples), the **Deploy an example** workflow takes `rust-hello` as the example name. See the [deployment guide](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md). If you copied this directory into its own repository, that workflow's `examples/<name>/` paths don't apply. Adapt it as described in [If you move an example into its own repository](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md#if-you-move-an-example-into-its-own-repository).
