# Shipping quote

One application and one Worker. The public quote API calls a private rates service over HTTP. The services have separate Dockerfiles and share the Worker network and lifecycle. Only `quote` has a public port. No package install is needed for the application code.

```
contextual.yaml            application, Worker identity, Dev and QA values
compose.yaml               two containers and public readiness
services/quote-api/        GET /v1/quote
services/rates/            private GET /v1/rates
```

## Run locally

Use Docker with Compose:

```sh
docker compose up -d --build rates
docker compose run --build --rm -p 127.0.0.1:8080:8080 -e DEPLOY_STAGE=local quote
```

In another terminal:

```sh
curl -fsS 'http://127.0.0.1:8080/healthz'
curl -fsS 'http://127.0.0.1:8080/v1/quote?postalCode=55401&parcels=2'
```

Locally, `rates` defaults to `BASE_CENTS=500`, so two local parcels return 1,000 cents (`stage: "local"`). Deployed `dev` sets `BASE_CENTS=400` (800 cents) and `qa` sets `BASE_CENTS=500` (1,000 cents). `/healthz` checks that the quote process is alive; the quote request also checks that it can reach `rates`. Press Ctrl-C to stop `quote`, then run `docker compose down` to stop `rates`.

## Preview and deploy

Use a CLI build with the Applications commands and an existing CLI config. Version 0.17.0 lacks these commands. Set `DEV_CONFIG_ID` to the name of your Dev config.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset --dry-run
```

For QA, pass `--stage qa` and the separate QA tenant config. Review the plan before removing `--dry-run`.

## Use a separately deployed rates Worker

Deploy the standalone Rates example to the same target. Set `DEV_RATES_ORIGIN` to its HTTPS origin and request a rate for the same postal code as the quote. Then preview the quote app with that origin.

```sh
curl -fsS "$DEV_RATES_ORIGIN/healthz"
curl -fsS "$DEV_RATES_ORIGIN/v1/rates?postalCode=55401"
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset --var "RATES_ORIGIN=$DEV_RATES_ORIGIN"
```

Pass the same `--var` on deployment, or set `RATES_ORIGIN` in the stage's GitHub Environment when using the examples workflow. The override changes where `quote` sends requests. The plan still builds and runs the private `rates` container. To deploy only `quote`, remove the `rates` service from `compose.yaml` after verifying the independent endpoint and keep the public Worker ID.

## GitHub Actions

In the examples repository, run **Deploy an example** with example `shipping-quote` and stage
`dev`. Verify the deployment using the checks above against the deployed Worker
origin, then use the same example with stage `qa` and the full Dev-verified
commit SHA. See the [deployment guide](../../.github/DEPLOY.md) for runner and target setup.
