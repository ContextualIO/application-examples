# Inspection intake

The public API suggests a priority, queue, and equipment checklist for a synthetic inspection request. The response is a routing recommendation. The service stores no records and has no external dependencies.

`contextual.yaml` declares one Worker, `inspection-intake-api`. Contextual runs both Compose services as containers in the same Worker pod, with a shared lifecycle. `intake` receives public HTTP on port `8080` and calls `http://checklist:8081` using the helper's Compose service name. The `checklist` container has no public route or published port.

## Run locally

Use Docker with Compose:

```sh
docker compose up -d --build checklist
docker compose run --build --rm -p 127.0.0.1:8080:8080 -e INSPECTION_QUEUE=inspections-dev intake
```

In another terminal, send a sample request:

```sh
curl -fsS 'http://127.0.0.1:8080/healthz'
curl -fsS 'http://127.0.0.1:8080/v1/intake?equipment=forklift&condition=unsafe'
```

The sample request returns urgent priority and a forklift checklist. Use `equipment=conveyor` for a conveyor checklist or `condition=routine` for routine priority. `/healthz` checks the public process. If the checklist service fails to respond, intake returns `502` with `{"error":"checklist service unavailable"}`. Press Ctrl-C to stop `intake`, then run `docker compose down` to stop `checklist`.

## Preview and deploy

Use a CLI build with the Applications commands and an existing CLI config. Version 0.17.0 lacks these commands. Set `DEV_CONFIG_ID` to the name of your Dev config. Set `QA_CONFIG_ID` to your QA config.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset
ctxl app print --stage qa --config-id "$QA_CONFIG_ID" --compose-reader subset
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset --dry-run
```

Both plans show one Compose Worker with two build contexts and a single public service. The queue is `inspections-dev` in Dev and `inspections-qa` in QA. For QA, pass `--stage qa` and the separate QA tenant config, and review the plan before removing `--dry-run`.

## GitHub Actions

In the examples repository, run **Deploy an example** with example `inspection-intake` and stage
`dev`. Verify the deployment using the checks above against the deployed Worker
origin, then use the same example with stage `qa` and the full Dev-verified
commit SHA. See the [deployment guide](../../.github/DEPLOY.md) for runner and target setup.
