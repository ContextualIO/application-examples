# Shipping rates

An independently deployable HTTP service with its own application ID, Worker, stages, and deployment history. It has no dependency on the quote application. It returns a simple synthetic per-parcel rate for a five-digit postal code.

```
contextual.yaml            application, Worker identity, Dev and QA values
compose.yaml               public port and readiness
src/                       HTTP service and Dockerfile
```

## Run locally

Use Node 24 and Docker Compose:

```sh
docker compose run --build --rm -p 127.0.0.1:8080:8080 -e BASE_CENTS=400 -e DEPLOY_STAGE=dev rates
```

In another terminal:

```sh
curl -fsS 'http://127.0.0.1:8080/healthz'
curl -fsS 'http://127.0.0.1:8080/v1/rates?postalCode=55401'
```

Dev returns 400 cents per local parcel; QA (`-e BASE_CENTS=500 -e DEPLOY_STAGE=qa`) returns 500. Ctrl-C stops the local container. You can also run `BASE_CENTS=400 DEPLOY_STAGE=dev node src/server.mjs` directly with Node 24.

Deploy the service before pointing a consumer at it. Give each consumer the actual stage endpoint, not a Compose hostname. This demo is unauthenticated because its rates are synthetic; do not substitute a private upstream without adding the appropriate access controls.

## Preview and deploy

Use a CLI build with the Applications commands and an existing CLI config. Version 0.17.0 lacks these commands. Set `DEV_CONFIG_ID` to the name of your Dev config.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset --dry-run
```

For QA, pass `--stage qa` and the separate QA tenant config. Review the plan before removing `--dry-run`.

## GitHub Actions

In the examples repository, run **Deploy an example** with example `rates` and stage
`dev`. Verify the deployment using the checks above against the deployed Worker
origin, then use the same example with stage `qa` and the full Dev-verified
commit SHA. See the [deployment guide](../../.github/DEPLOY.md) for runner and target setup.
