# Equipment Catalog

One Application owns two Object Types and deploys two Workers. The Express API reads records through the Contextual SDK. The scheduled Worker calls that API and reports equipment without a recognized class.

## Object Types

- `types/equipment-class.json` defines the `example-equipment-class` type. The Application seeds the default classes in `data/equipment-classes.jsonl`.
- `types/equipment.json` defines the `example-equipment` type. Equipment records are created by operators, not seeded by this Application.

The manifest passes the type IDs to the API Worker and the API origin to the scheduled Worker. The API's `workers/api/compose.yaml` reads those values as `${NAME}` and enables `x-contextual.features: [native-object-api]`, which gives the container the Object API credentials `connectionFromWorkerEnv(process.env)` reads. If another Application needs to reference equipment without owning the type, see [Equipment Downtime](https://github.com/ContextualIO/application-examples/blob/main/examples/equipment-downtime/README.md).

## Run locally

From this directory, with Node.js 24 and pnpm:

```sh
pnpm --dir workers/api install --frozen-lockfile
pnpm --dir workers/check install --frozen-lockfile
pnpm --dir workers/api dev
```

Open [the equipment API](http://127.0.0.1:8080/v1/equipment). `dev` starts the API with `--fixture`, which serves the seed classes from `data/` and two sample equipment records without a tenant; the sample equipment exists only in this local mode. A deployed API reads both types through the SDK instead. In another terminal, run the scheduled check once:

```sh
pnpm --dir workers/check dev
```

It reports one unclassified sample asset. Copy `.env.example` to `.env` only if you want to change the local port or API origin.

## Deploy

Use a `ctxl` that has the `app print` and `app deploy` commands, and run them from this directory, where `contextual.yaml` lives. `--stage` selects the manifest's Dev or QA values; `--config-id` selects the tenant and silo, so check both before you deploy. Set `DEV_CONFIG_ID` and export `DEV_CATALOG_API_KEY`, a bearer key shared only by the two Workers. Then preview the Application:

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID"
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --dry-run
```

After reviewing the plan, deploy without `--dry-run`. Request `/v1/equipment-classes` on the API Worker's origin with the bearer key to verify the seed classes. `/v1/equipment` is empty until you create records. Check the scheduled Worker's logs after its first run.

For GitHub Actions in the [examples repository](https://github.com/ContextualIO/application-examples), run **Deploy an example** with `catalog-workers` and set `CATALOG_API_KEY` as a secret in each environment. See the [deployment guide](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md).

If you copied this directory into its own repository, that workflow's `examples/<name>/` paths don't apply. Adapt it as described in [If you move an example into its own repository](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md#if-you-move-an-example-into-its-own-repository).
