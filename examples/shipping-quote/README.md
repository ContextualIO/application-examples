# Shipping Quote

One Worker runs two containers. The public `quote` API checks the caller's bearer key, asks the private `rates` service for a per-parcel rate, and returns a quote. The containers have separate Dockerfiles and share the Worker's network and lifecycle. Only `quote` has a public port, and only `quote` can read the API key.

```text
contextual.yaml            Worker identity, Dev and QA values, and the API key secret
compose.yaml               two containers, the public port, and the key file mounted into quote only
services/quote-api/        public GET /v1/quote (Express)
services/rates/            private GET /v1/rates (Express)
```

## Where to make changes

| What you want to change | File |
| --- | --- |
| Rate calculation | `services/rates/src/rates.ts` |
| Quote validation, response, or auth | `services/quote-api/src/app.ts` |
| How `quote` reads its settings and key file | `services/quote-api/src/env.ts` |
| Ports, containers, and which container gets the key | `compose.yaml` |
| Dev and QA values and the secret source | `contextual.yaml` |

## How the API key reaches only `quote`

- `contextual.yaml` declares `quoteApiKey` with `secret: true`. Dev reads it from `DEV_QUOTE_API_KEY` and QA from `QA_QUOTE_API_KEY` through `fromEnv`. The Worker attaches it as `QUOTE_API_KEY` under `secrets`.
- `compose.yaml` never interpolates the key. Top-level `secrets.quote_api_key` names `environment: QUOTE_API_KEY` literally, and only `services.quote.secrets` lists it, so the key is mounted as the file `/run/secrets/quote-api-key` in `quote` alone. The `rates` container gets no file.
- The platform leaves a mounted secret out of every container's environment. `quote` reads the key from the file named by `QUOTE_API_KEY_FILE` and refuses to start without it.

`RATES_ORIGIN`, `BASE_CENTS`, and `DEPLOY_STAGE` are ordinary Worker environment values, so both containers receive them.

## Run locally

Use Docker with Compose and a throwaway key. Compose reads `QUOTE_API_KEY` from your shell only to write the mounted file.

```sh
export QUOTE_API_KEY=YOUR_DISPOSABLE_VALUE
docker compose up -d --build rates
docker compose run --build --rm -p 127.0.0.1:8080:8080 quote
```

In another terminal with the same `QUOTE_API_KEY`:

```sh
curl -i 'http://127.0.0.1:8080/v1/quote?postalCode=55401&parcels=2'
curl -fsS -H "Authorization: Bearer $QUOTE_API_KEY" \
  'http://127.0.0.1:8080/v1/quote?postalCode=55401&parcels=2'
```

The first request returns 401. The second returns 1,000 cents (`stage: "local"`), because `rates` defaults to `BASE_CENTS=500`. Deployed `dev` sets `BASE_CENTS=400` (800 cents) and `qa` sets `BASE_CENTS=500` (1,000 cents). Press Ctrl-C to stop `quote`, then run `docker compose down` to stop `rates`.

## Preview and deploy

Use a `ctxl` that has the `app print` and `app deploy` commands, and run them from this directory, where `contextual.yaml` lives. `--stage` selects the manifest's Dev or QA values; `--config-id` selects the tenant and silo, so check both before you deploy. Set `DEV_CONFIG_ID` and `QA_CONFIG_ID` to your CLI config names. Export the stage's key before printing or deploying; `ctxl` reads `fromEnv` sources from the process environment, not `.env`.

```sh
export DEV_QUOTE_API_KEY=YOUR_DEV_DISPOSABLE_VALUE
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID"
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --dry-run
```

In the plan, check that:

- `secrets.quoteApiKey` shows `state: "set"` without printing the value.
- `workers[0].compose.secrets.quote_api_key.environment` is the literal name `QUOTE_API_KEY`.
- Only `services.quote` lists `quote_api_key`; `services.rates` has no `secrets`.

For QA, export `QA_QUOTE_API_KEY` and repeat with `--stage qa` and `$QA_CONFIG_ID`. Review the dry run before removing `--dry-run`, then request a quote from the Worker's origin with the stage's key.

## Optional: use an external rates service

`quote` calls `http://rates:8081` by default. To call another rates service instead, override `RATES_ORIGIN` with its HTTPS origin. The service must answer `GET /v1/rates?postalCode=55401` with `{"zone": "...", "perParcelCents": 400, "currency": "USD"}`, the same contract as `services/rates`.

```sh
curl -fsS "$DEV_RATES_ORIGIN/v1/rates?postalCode=55401"
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --var "RATES_ORIGIN=$DEV_RATES_ORIGIN"
```

Pass the same `--var` on deployment, or set `RATES_ORIGIN` in the stage's GitHub Environment so the workflow passes it. The override changes only where `quote` sends requests; the plan still builds and runs the private `rates` container. To deploy `quote` alone, remove the `rates` service from `compose.yaml` after verifying the external endpoint, and keep the Worker ID.

## GitHub Actions

In the [examples repository](https://github.com/ContextualIO/application-examples), add `QUOTE_API_KEY` as a GitHub Environment secret in `dev` and `qa`. **Deploy an example** with `shipping-quote` exports it as `DEV_QUOTE_API_KEY` or `QA_QUOTE_API_KEY`. Verify Dev, then deploy the same commit SHA to QA. See the [deployment guide](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md).

If you copied this directory into its own repository, that workflow's `examples/<name>/` paths don't apply. Adapt it as described in [If you move an example into its own repository](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md#if-you-move-an-example-into-its-own-repository).
