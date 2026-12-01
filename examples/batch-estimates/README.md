# Batch estimates

Batch Estimates is a standalone Worker with a synthetic HTTP endpoint. Dev and QA use the same Worker ID and build context. QA requests and can use twice the CPU and memory of Dev.

## Run locally

Use Docker with Compose:

```sh
docker compose run --build --rm -p 127.0.0.1:8080:8080 -e DEPLOY_STAGE=dev estimates
```

From another terminal, check readiness and request an estimate:

```sh
curl -fsS 'http://127.0.0.1:8080/healthz'
curl -fsS 'http://127.0.0.1:8080/v1/estimates?items=120'
```

The estimate returns `{"items":120,"batches":5,"estimatedSeconds":15,"stage":"dev"}`. The calculation uses 25 items per batch and three seconds per batch. The local Compose command runs the HTTP service without needing `ctxl`.

## Compare stage sizing

Use a CLI build with `ctxl app print` and existing CLI configs named by `DEV_CONFIG_ID` and `QA_CONFIG_ID`. CLI 0.17.0 supports custom sizing through its Worker commands. Application manifests require a newer CLI build.

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID" --compose-reader subset --pretty
ctxl app print --stage qa --config-id "$QA_CONFIG_ID" --compose-reader subset --pretty
```

Each stage supplies the entire `workers.estimates.resources` map. In both plans, look for Worker `batch-estimates-api` with `size: custom` and the following resources.

| Stage | CPU request | CPU limit | Memory request | Memory limit |
| --- | --- | --- | --- | --- |
| `dev` | `250m` | `500m` | `256Mi` | `512Mi` |
| `qa` | `500m` | `1` | `512Mi` | `1Gi` |

The resources describe the Worker's total Pod budget. `--stage` selects these values, and the CLI config selects the target separately. A deployment target must support custom Worker resources.

## GitHub Actions

In the examples repository, run **Deploy an example** with example `batch-estimates` and stage
`dev`. Verify the deployment using the checks above against the deployed Worker
origin, then use the same example with stage `qa` and the full Dev-verified
commit SHA. See the [deployment guide](../../.github/DEPLOY.md) for runner and target setup.
