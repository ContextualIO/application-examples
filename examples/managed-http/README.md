# Managed Greeting

A TypeScript handler behind a managed HTTP Worker. The template runs the web server and handles readiness. Your code receives the request and returns a response. Start here when a managed template already fits your workload. For an app that owns its own HTTP server and containers, use [Equipment Catalog](https://github.com/ContextualIO/application-examples/blob/main/examples/catalog-workers/README.md).

`src/index.mts` defines the handler, `worker.json` declares its trigger and configuration, and `contextual.yaml` binds the handler to the template with a different greeting in Dev and QA. The TypeScript build uses public packages only.

## Build locally

With Node.js 24:

```sh
pnpm install --frozen-lockfile
pnpm build
```

## Package and deploy

Use a tenant that publishes the template version in `contextual.yaml`, and run `ctxl workers configure-docker` so Docker can push to your target's image registry. Set `DEV_CONFIG_ID` to your Dev config. Use a `ctxl` that has the `app print` and `app deploy` commands. `--stage` selects the manifest's Dev or QA greeting; `--config-id` selects the tenant and silo, so check both before you deploy.

Docker also needs pull access to the Node Worker adapter that matches `managed-http-worker:0.11.0`. Its registry can differ from your target's, so check the pull first:

```sh
docker pull --platform linux/amd64 images.contextual.io/worker/base/worker-adapter-node:0.11.0
```

If the pull is refused, ask your Contextual administrator for access before continuing.

From this directory, package the build with the adapter. It creates `build/` as the image context for the CLI, and `ctxl app print` reports `file-missing` until it exists. Use a fresh output directory when repackaging.

`WORKER_ADAPTER_IMAGE` selects only the image that runs `package`, such as an approved mirror of the same adapter. The generated `build/Dockerfile` still starts from the default adapter image, and `ctxl app deploy` builds it without build arguments, so the deploy still pulls `images.contextual.io/worker/base/worker-adapter-node:0.11.0`.

```sh
WORKER_ADAPTER_IMAGE="${WORKER_ADAPTER_IMAGE:-images.contextual.io/worker/base/worker-adapter-node:0.11.0}"
docker run --rm --platform linux/amd64 -u "$(id -u):$(id -g)" \
  --mount "type=bind,source=$PWD,target=/work" -w /work "$WORKER_ADAPTER_IMAGE" \
  package worker.json dist build
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID"
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --dry-run
```

Review the template, image build, and greeting before removing `--dry-run`. Request the deployed Worker URL and expect `{"greeting":"Hello from Dev"}`. For QA, use the same source revision and your QA config. Expect `Hello from QA`.

For GitHub Actions in the [examples repository](https://github.com/ContextualIO/application-examples), run **Deploy an example** with `managed-http`. The workflow packages with the same default adapter unless the target GitHub Environment sets `WORKER_ADAPTER_IMAGE`, and the runner needs the same pull access. See the [deployment guide](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md).

If you copied this directory into its own repository, that workflow's `examples/<name>/` paths don't apply. Adapt it as described in [If you move an example into its own repository](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md#if-you-move-an-example-into-its-own-repository).
