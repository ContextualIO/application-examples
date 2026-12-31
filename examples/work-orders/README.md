# Work Orders

Track maintenance work orders from request to completion. Open the board, create a work order for an asset under a baseline category (`Electrical`, `HVAC`, `Mechanical`, or `Safety`), filter the queue, and move each item through `open` → `in-progress` → `completed`.

## Where to make changes

| What you want to change | File |
| --- | --- |
| Form fields, filters, or board UI | `site/src/components/WorkOrderBoard.tsx` and `site/src/pages/index.astro` |
| Server-side Site auth and API proxy | `site/src/middleware.ts` and `site/src/pages/api/work-orders*.ts` |
| Validation and allowed status transitions | `workers/api/src/rules.ts` |
| Object Type reads and writes (`@contextual-io/sdk`) | `workers/api/src/store.ts` and `workers/api/src/routes/work-orders.ts` |
| Data model and seeded default categories | `types/work-order.json`, `types/work-order-category.json`, `data/work-order-categories.jsonl` |
| Dev/QA wiring, Workers, and secrets | `contextual.yaml` and `workers/api/compose.yaml` |

## Project layout

Copy this whole directory into its own Git repository when starting an application. One root manifest deploys every component together, while `site/` and `workers/api/` each keep their own `package.json`, `Dockerfile`, and README so you can build or inspect them independently without nested `.git` repositories or submodules.

```text
contextual.yaml                  manifest wiring Object Types, API Worker, and Site Worker
types/                           Work Order and Category Object Type schemas
data/                            baseline categories seeded to every target
workers/api/                     Express API Worker reading/writing Object Types via @contextual-io/sdk
site/                            Astro Site Worker (official Contextual template + React island)
```

## How one manifest wires Dev and QA

`contextual.yaml` declares:

1. **Object Types** (`objectTypes.categories` with seed data, `objectTypes.workOrders`).
2. **Express API Worker** (`workers.api`) from `workers/api/compose.yaml`. The Compose file enables `x-contextual.features: [native-object-api]`, which supplies Native Object API credentials to `@contextual-io/sdk`'s `connectionFromWorkerEnv(process.env)`.
3. **Astro Site Worker** (`workers.site`) on `managed-site-worker:0.2.2`, built from `./site`. It receives `WORK_ORDERS_API_ORIGIN: !ref workers.api.origin`, so `ctxl app deploy` saves the API Worker before the Site Worker and points Dev and QA at their own API endpoints.
4. **Stage-specific inputs** read through `fromEnv`: `siteId` from `DEV_WORK_ORDERS_SITE_ID` / `QA_WORK_ORDERS_SITE_ID`, and `apiKey`, declared with `secret: true`, from `DEV_WORK_ORDERS_API_KEY` / `QA_WORK_ORDERS_API_KEY`.

## Authentication and server-side secrets

- `WORK_ORDERS_API_KEY` is attached to both Workers as a secret and used only on the server (`site/src/lib/api-client.ts` → `workers/api/src/app.ts`). It is never passed to the React island or browser.
- The shared Site-to-API key authenticates the Site Worker to the API Worker; it does **not** authorize end users.
- Hosted creates and updates require a Site User from the managed Site gateway whose Auth Profile matches the Site's own (`site/src/lib/session.ts`), with visitors signing in through `/sign-in`. If the Site has no Auth Profile attached, `GET /` and `GET /api/work-orders` stay read-only and write requests return HTTP `403`.
- Pages and API responses are sent with `Cache-Control: private, no-store`, because a signed-in page embeds the visitor's Site User record.
- Verify hosted sign-in, sign-out, and protected writes on a real test tenant before using this as a production starting point. Local synthetic header tests check application logic only and do not verify hosted Stytch JWT validation.

## Prerequisites for Dev and QA deployment

1. Create a **Site** record in your Dev tenant and another in your QA tenant (attach an **Auth Profile** to enable creating and updating work orders, or leave it unset for a read-only Site).
2. Export each stage's Site ID and a disposable shared API key before previewing or deploying:
   - Dev: `DEV_WORK_ORDERS_SITE_ID`, `DEV_WORK_ORDERS_API_KEY`
   - QA: `QA_WORK_ORDERS_SITE_ID`, `QA_WORK_ORDERS_API_KEY`

## Build and check locally

Build and type-check each project with pnpm commands (Node.js 24 recommended; Astro build also runs on Node >= 22.12):

```sh
pnpm --dir workers/api install --frozen-lockfile
pnpm --dir workers/api check

pnpm --dir site install --frozen-lockfile
pnpm --dir site check
pnpm --dir site build
```

Verify both container images locally:

```sh
docker compose -f workers/api/compose.yaml build
docker build ./site
```

### Run locally with fixture data (no tenant required)

To try the board and API without a tenant, copy both settings files and set the same disposable `WORK_ORDERS_API_KEY` in each (leave the tenant `CONTEXTUAL_*` and `NATIVE_OBJECT_*` fields blank):

```sh
cp workers/api/.env.example workers/api/.env
cp site/.env.example site/.env
```

Start the API in fixture mode and the Astro site in separate terminals:

```sh
pnpm --dir workers/api dev:fixture
pnpm --dir site dev
```

Fixture mode binds only to `127.0.0.1`, loads the baseline categories from `data/work-order-categories.jsonl`, and starts with two sample work orders in memory (state resets on restart). Open <http://127.0.0.1:4321/> to browse and filter the board. Because sign-in comes from the hosted Site gateway, browser mutations return HTTP `403`; you can exercise API reads, creates, status-transition checks, and optimistic-concurrency updates directly in a shell with the same disposable key from your `.env` files:

```sh
export WORK_ORDERS_API_KEY=your-disposable-key
curl -fsS -H "Authorization: Bearer $WORK_ORDERS_API_KEY" http://127.0.0.1:8080/v1/categories
curl -fsS -H "Authorization: Bearer $WORK_ORDERS_API_KEY" http://127.0.0.1:8080/v1/work-orders
curl -fsS -X POST -H "Authorization: Bearer $WORK_ORDERS_API_KEY" -H 'Content-Type: application/json' \
  -d '{"title":"Tighten fan mount","assetName":"Exhaust fan 1","categoryId":"mechanical"}' \
  http://127.0.0.1:8080/v1/work-orders
curl -fsS -X PATCH -H "Authorization: Bearer $WORK_ORDERS_API_KEY" -H 'Content-Type: application/json' \
  -d '{"status":"in-progress","ifHashMatch":"fixture-wo-1-v1"}' \
  http://127.0.0.1:8080/v1/work-orders/fixture-wo-1
```

Repeating that `PATCH` with the stale `"ifHashMatch":"fixture-wo-1-v1"` returns HTTP `409`.

### Run locally against a nonproduction tenant

To run both services locally against a local or nonproduction Native Object API endpoint, the endpoint's tenant needs both Object Types. Deploying to Dev once (below) creates them and seeds the baseline categories. Copy `workers/api/.env.example` and `site/.env.example` to `.env` (if not already done), fill in `CONTEXTUAL_ORG_ID`, `CONTEXTUAL_NATIVE_OBJECT_URL`, and `NATIVE_OBJECT_BEARER_TOKEN` in `workers/api/.env` alongside the matching `WORK_ORDERS_API_KEY` in both `.env` files, then start each project in its own terminal (both scripts load their own `.env` automatically):

```sh
pnpm --dir workers/api dev
pnpm --dir site dev
```

Open <http://127.0.0.1:4321/>. Sign-in comes from the hosted Site gateway, so the local board is read-only: it lists the tenant's categories and work orders, and creating or updating one returns HTTP `403`. Use a Dev deployment with an Auth Profile to try writes from the browser.

## Preview and deploy

Use `@contextual-io/cli@0.18.0` or later, and run commands from this directory, where `contextual.yaml` lives. `--stage` selects the manifest's Dev or QA values; `--config-id` selects the tenant and silo, so check both before you deploy. Set `DEV_CONFIG_ID` and `QA_CONFIG_ID` to your CLI config names:

```sh
export DEV_WORK_ORDERS_SITE_ID=your-dev-site-id
export DEV_WORK_ORDERS_API_KEY=your-dev-disposable-key
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID"
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --dry-run
```

For QA:

```sh
export QA_WORK_ORDERS_SITE_ID=your-qa-site-id
export QA_WORK_ORDERS_API_KEY=your-qa-disposable-key
ctxl app print --stage qa --config-id "$QA_CONFIG_ID"
ctxl app deploy --stage qa --config-id "$QA_CONFIG_ID" --dry-run
```

Confirm the printed plan orders Object Types and seed data before Workers, saves `workers.api` before `workers.site`, binds `workers.site.options.SITE_ID`, and never prints `apiKey`. Review the dry run before removing `--dry-run`.

## Make a subsequent change

After the initial Dev deploy, try adding a baseline category row (for example, `{"id":"plumbing","name":"Plumbing","defaultPriority":"medium"}`) to `data/work-order-categories.jsonl`, then preview and dry-run from the same checkout you deployed from:

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID"
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --dry-run
```

Unlike local fixture mode (whose in-memory state resets on restart), deployed seed files are create-only: `ctxl app deploy` inserts only rows whose primary key is missing on the tenant and leaves existing categories and live work orders untouched. In `@contextual-io/cli@0.18.0`, `--dry-run` does not list seed rows — check `objectTypes[].data.records` in `ctxl app print` (going from `4` to `5`) before deploying. With `.contextual/state.json` from the earlier deploy, the dry run reports both Object Types as `unchanged` while `workers.api` and `workers.site` report `update` for their rebuilt image slots. Remove `--dry-run` to apply and confirm the data step reports `1 created, 4 already present and left unchanged`.

## GitHub Actions

In the [examples repository](https://github.com/ContextualIO/application-examples), run **Deploy an example** with `work-orders`. In each GitHub Environment (`dev` and `qa`), set variable `WORK_ORDERS_SITE_ID` and secret `WORK_ORDERS_API_KEY`; the workflow exports them as `DEV_*` or `QA_*` for the selected stage. See the [deployment guide](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md).

If you copied this directory into its own repository, that workflow's `examples/<name>/` paths don't apply. Adapt it as described in [If you move an example into its own repository](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md#if-you-move-an-example-into-its-own-repository).
