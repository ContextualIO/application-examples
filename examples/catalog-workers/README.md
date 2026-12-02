# Catalog Workers

One Application deploys two Workers: a public HTTP API and an importer that runs every five minutes (UTC). The API serves two sample products. The importer fetches and counts them, then exits. No credentials or persistent storage are needed by the Workers.

`CATALOG_URL: !ref workers.api.origin` supplies the API Worker's URL on the selected tenant. The CLI saves the API before the importer. This orders the saves, but an importer run during rollout can still reach the API before it is ready.

## Run locally

From this directory, start the API with Node.js 24:

```sh
PORT=18080 DEPLOY_STAGE=dev node workers/api/server.mjs
```

From a second terminal in this directory, run the importer once:

```sh
CATALOG_URL=http://127.0.0.1:18080 node workers/importer/import.mjs
```

Expect `Read 2 products from dev`. Press Ctrl-C in the first terminal to stop the API.

## Preview and deploy

Use a Contextual CLI with Applications commands and a named config for your target tenant:

```sh
ctxl app print --config-id my-dev --stage dev --compose-reader subset
ctxl app deploy --config-id my-dev --stage dev --compose-reader subset --dry-run
ctxl app deploy --config-id my-dev --stage dev --compose-reader subset
```

Check that the importer's `CATALOG_URL` matches the API's `origin` in the printed plan. For QA, use your QA config and `--stage qa`. The stage sets the API's response value; the config selects the tenant.

After deployment, open the API Worker's deployment URL and check for both products. Start following the importer's container output before the next five-minute UTC tick. Look for `Read 2 products from dev` (or `qa`) and confirm the run completes successfully:

```sh
ctxl workers logs example-catalog-importer --config-id my-dev --follow
```

A completed container may disappear from the log view, so use the run result while it is still visible. The general `ctxl logs` command does not capture this container's stdout.

For GitHub Actions, run **Deploy an example** with `catalog-workers` and the target stage. Verify Dev first, then use the same revision for QA.
