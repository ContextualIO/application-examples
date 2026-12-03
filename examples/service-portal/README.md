# Service Portal

Two Sites over one request queue. Clients sign in to the **client Site**, submit service requests, follow their status, and can withdraw a request until staff pick it up. Staff sign in to the **admin Site**, start work, then resolve or decline each request with a reply the client sees.

```text
contextual.yaml          one manifest for both Sites, the API Worker, and the Object Type
types/                   service-request Object Type
workers/api/             Express API Worker reading and writing requests with @contextual-io/sdk
sites/client/            Astro Site Worker for clients (managed-site-worker:0.2.2)
sites/admin/             Astro Site Worker for staff (managed-site-worker:0.2.2)
```

The Sites follow the [Work Orders](https://github.com/ContextualIO/application-examples/blob/main/examples/work-orders/README.md) Site layout, based on the official [Astro Worker starter](https://github.com/ContextualIO/astro-core-worker).

## How access works

- The managed Site gateway verifies each visitor's session and passes the Site User to the Site. It removes any copies of those headers a visitor sends.
- The client Site sends the API only the signed-in Site User's email. Clients see and withdraw only their own requests; anything the browser sends about identity is ignored.
- The admin Site shows the queue and accepts changes only from a Site User with role `admin` on the admin Site's own Auth Profile. Members get HTTP `403`. `handledBy` comes from the staff session.
- Each Site calls the API Worker with its own key. The client key reaches only `/v1/client/*`, and the admin key reaches only `/v1/admin/*`.
- Signed-in pages and API responses are sent with `Cache-Control: private, no-store`.
- Without an Auth Profile, a Site shows a setup notice, loads no requests, and refuses every `/api/` call.

Request status moves `submitted` → `in-progress` → `resolved` or `declined`, with `declined` also allowed from `submitted`. Resolving or declining needs a reply. A client can withdraw only a `submitted` request, and can have at most 10 open requests.

## Prerequisites

For each stage (Dev and QA):

1. Create two **Site** records: one for clients and one for staff.
2. Attach a client Auth Profile to the client Site. Attach a separate staff-only Auth Profile to the admin Site, and give staff the `admin` role there.
3. Generate two different random API keys, one for each Site.

Export the inputs before previewing or deploying:

| Input | Dev | QA |
| --- | --- | --- |
| Client Site ID | `DEV_SERVICE_PORTAL_CLIENT_SITE_ID` | `QA_SERVICE_PORTAL_CLIENT_SITE_ID` |
| Admin Site ID | `DEV_SERVICE_PORTAL_ADMIN_SITE_ID` | `QA_SERVICE_PORTAL_ADMIN_SITE_ID` |
| Client API key (secret) | `DEV_SERVICE_PORTAL_CLIENT_API_KEY` | `QA_SERVICE_PORTAL_CLIENT_API_KEY` |
| Admin API key (secret) | `DEV_SERVICE_PORTAL_ADMIN_API_KEY` | `QA_SERVICE_PORTAL_ADMIN_API_KEY` |

## Build and check locally

With Node.js 24:

```sh
pnpm --dir workers/api install --frozen-lockfile
pnpm --dir workers/api check

pnpm --dir sites/client install --frozen-lockfile
pnpm --dir sites/client check
pnpm --dir sites/client build

pnpm --dir sites/admin install --frozen-lockfile
pnpm --dir sites/admin check
pnpm --dir sites/admin build

docker compose -f workers/api/compose.yaml build
docker build sites/client
docker build sites/admin
```

To run everything locally against a nonproduction Native Object API endpoint, copy each `.env.example` to `.env` beside it, fill in the values it names, and start each project in its own terminal. The client Site runs on port 4321 and the admin Site on 4322:

```sh
pnpm --dir workers/api dev
pnpm --dir sites/client dev
pnpm --dir sites/admin dev
```

Sign-in comes from the hosted gateway, so locally both Sites show the setup notice and load no requests. Use a Dev deployment to try the full workflow.

## Preview and deploy

Use a `ctxl` that has the `app print` and `app deploy` commands, and run them from this directory, where `contextual.yaml` lives. `--stage` selects the manifest's Dev or QA values; `--config-id` selects the tenant and silo, so check both before you deploy. Set `DEV_CONFIG_ID` and `QA_CONFIG_ID` to your CLI config names, export the stage's inputs from the table above, and run:

```sh
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID"
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --dry-run
```

Repeat with `--stage qa` and `$QA_CONFIG_ID`. Check that the plan:

- saves the Object Type before the Workers.
- binds `options.SITE_ID` for `workers.client` and `workers.admin` to that stage's two different Site IDs.
- gives each Site `SERVICE_PORTAL_API_ORIGIN` from `workers.api`.
- reports both API keys as set without printing them.

Review the dry run before removing `--dry-run`. After deploying, sign in to each Site and walk one request from submission to resolution.

## GitHub Actions

In the [examples repository](https://github.com/ContextualIO/application-examples), run **Deploy an example** with `service-portal`. In each GitHub Environment (`dev` and `qa`), set variables `SERVICE_PORTAL_CLIENT_SITE_ID` and `SERVICE_PORTAL_ADMIN_SITE_ID` and secrets `SERVICE_PORTAL_CLIENT_API_KEY` and `SERVICE_PORTAL_ADMIN_API_KEY`. See the [deployment guide](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md).

If you copied this directory into its own repository, that workflow's `examples/<name>/` paths don't apply. Adapt it as described in [If you move an example into its own repository](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md#if-you-move-an-example-into-its-own-repository).
