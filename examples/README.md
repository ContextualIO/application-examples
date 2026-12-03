# Examples

Each directory is a standalone project with its own `contextual.yaml` and README.

## Sites and their Workers

Each Site here runs as a Site Worker bound to an existing Site record per stage. In Work Orders and Service Portal, one manifest also deploys an API Worker and the Object Types it owns. Each Site Worker receives the API's origin through `!ref workers.api.origin` and a shared API key as a secret, and the API Worker is the only part that reads and writes records. Managed Site is a public Site with no API Worker.

| Example | What it shows | Key files |
| --- | --- | --- |
| [Work Orders](work-orders/README.md) | An authenticated Astro Site Worker (`site/`) calling an Express API Worker (`workers/api/`) that uses `@contextual-io/sdk`, with Work Order and Category Object Types (`types/`, `data/`). | `types/work-order.json`, `workers/api/src/rules.ts`, `site/src/components/WorkOrderBoard.tsx` |
| [Service Portal](service-portal/README.md) | Client and staff Astro Site Workers (`sites/client/`, `sites/admin/`), each with its own Auth Profile and API key, sharing one API Worker and Object Type. | `types/service-request.json`, `workers/api/src/rules.ts` |
| [Managed Site](managed-site/README.md) | A small public Express Site on `managed-site-worker:0.2.2` serving `/` and `/api/status`. | `src/app.ts` |

## Worker examples

Workers without a Site.

| Example | What it shows | Key files |
| --- | --- | --- |
| [Equipment Catalog](catalog-workers/README.md) | Equipment and Equipment Class Object Types, an Express API Worker that reads them through the SDK, and a scheduled Worker that checks for unclassified equipment. | `types/`, `workers/api/src/catalog.ts`, `workers/check/` |
| [Shipping Quote](shipping-quote/README.md) | One Worker with two containers: a public quote API protected by a bearer key, and a private rates service. The key is mounted as a file into the public container only. Rates can optionally come from an external HTTPS service through `RATES_ORIGIN`. | `services/quote-api/src/app.ts`, `services/rates/src/rates.ts` |
| [Managed Greeting](managed-http/README.md) | A small TypeScript HTTP handler packaged for `managed-http-worker:0.11.0`. | `src/index.mts` |
| [Rust Hello](rust-hello/README.md) | A Cargo project with one HTTP Worker and stage-specific greetings. | `src/main.rs` |

## Focused references

These isolate one pattern rather than a whole project.

| Example | Pattern |
| --- | --- |
| [Equipment Downtime](equipment-downtime/README.md) with [Equipment Catalog](catalog-workers/README.md) | Two Applications that share an Object Type. Catalog owns the equipment schema and seeds default classes. Downtime adds its own type and references Catalog's equipment type by ID without defining it. Deploy Catalog first on each tenant. |

## Legacy resources

| Example | Pattern |
| --- | --- |
| [Legacy Service Handoff](legacy-service-handoff/README.md) | Brings an existing Flow and Agent under an Application without renaming them. The Flow file opens in the Flow Editor, and each deploy pins the Agent to the Flow revision it saved. It also covers publishing a Service Release separately for a consumer that still needs one. |

## Seed rows and live records

An Object Type's `data` file adds missing application-owned defaults intended for **every** environment, such as Work Orders' baseline categories in `data/work-order-categories.jsonl` or Equipment Catalog's equipment classes. Deployment creates a row when its primary key is missing and leaves existing rows alone; removing a line does not delete a tenant record. See [how seed files are applied](../.github/DEPLOY.md#seed-defaults-into-an-object-type).

Live records, such as work orders, equipment, and downtime entries, come from people and Workers on each tenant. Don't put tenant or user records or environment-specific data in `data` files. These examples have no dedicated Application deployment method for per-environment data.

## Local settings and secrets

Where a README uses `.env.example`, copy it to `.env` for local runs. A manifest variable declared with `fromEnv` reads the CLI process environment, so export that input before print or deploy; `ctxl` never reads `.env`.

Declare a secret with `secret: true`, supply it through `fromEnv`, and attach it to a Worker with `secrets`. To give a secret to one container only, mount it as a file through a top-level Compose secret, as Shipping Quote does. Compose `${NAME}` values come from the Worker's `environment`, never from a secret, your shell, or a `.env` file.

Use the default Compose reader. If you choose one explicitly, use the same reader for preview and deploy. See the [deployment guide](../.github/DEPLOY.md#compose-reader).
