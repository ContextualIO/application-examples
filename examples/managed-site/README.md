# Managed Site

A public TypeScript and Express Site behind `managed-site-worker:0.2.2`. The managed template runs the public gateway and readiness checks while this app listens privately on `127.0.0.1:4321`, serves `/` and `/api/status`, runs as `10001:10001` on a read-only root filesystem, and exits on `SIGTERM`.

This example is for a public Site (no Auth Profile). For authenticated Sites, see [Work Orders](https://github.com/ContextualIO/application-examples/blob/main/examples/work-orders/README.md) and [Service Portal](https://github.com/ContextualIO/application-examples/blob/main/examples/service-portal/README.md). To start a new one, initialize the official [Astro Worker starter](https://github.com/ContextualIO/astro-core-worker) using the [Sites Quickstart](https://docs.contextual.io/documentation-and-resources/components-and-data/sites/quickstart).

## Prerequisites

`managed-site-worker:0.2.2` declares two options: `IMAGE` (filled by `build: .`) and `SITE_ID` (required).

1. Create a public **Site** record (leave **Auth Profile** unset) in your Dev tenant and in your QA tenant before deploying.
2. Export each stage's existing Site ID as `DEV_SITE_ID` or `QA_SITE_ID` (or pass `--var siteId=<site-id>`). Use `<site-id>#<version>` to pin a specific Site revision.

`ctxl app deploy` verifies that the named `site` record exists on the target before writing anything.

## Run locally

With Node.js 24:

```sh
pnpm install --frozen-lockfile
cp .env.example .env
pnpm dev
```

In another terminal:

```sh
curl -fsS http://127.0.0.1:4321/
curl -fsS http://127.0.0.1:4321/api/status
```

Expect `{"stage":"local","status":"ok","title":"Operations status"}` from `/api/status`. Run `pnpm check` to type-check and `docker build .` to verify the image build.

## Preview and deploy

Use a `ctxl` that has the `app print` and `app deploy` commands, and run them from this directory, where `contextual.yaml` lives. `--stage` selects the manifest's Dev or QA values; `--config-id` selects the tenant and silo, so check both before you deploy. Set `DEV_CONFIG_ID` and `QA_CONFIG_ID` to your CLI config names:

```sh
export DEV_SITE_ID=your-dev-site-id
ctxl app print --stage dev --config-id "$DEV_CONFIG_ID"
ctxl app deploy --stage dev --config-id "$DEV_CONFIG_ID" --dry-run
```

For QA:

```sh
export QA_SITE_ID=your-qa-site-id
ctxl app print --stage qa --config-id "$QA_CONFIG_ID"
ctxl app deploy --stage qa --config-id "$QA_CONFIG_ID" --dry-run
```

Confirm the printed plan sets `template: managed-site-worker:0.2.2`, binds `options.SITE_ID` to the stage's Site ID, and builds `.` into `IMAGE`. After removing `--dry-run`, verify `/` and `/api/status` at the Worker's public URL.

## GitHub Actions

In the [examples repository](https://github.com/ContextualIO/application-examples), run **Deploy an example** with `managed-site` and set `SITE_ID` as a GitHub Environment variable in `dev` and `qa` (exported as `DEV_SITE_ID` and `QA_SITE_ID`). See the [deployment guide](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md).

If you copied this directory into its own repository, that workflow's `examples/<name>/` paths don't apply. Adapt it as described in [If you move an example into its own repository](https://github.com/ContextualIO/application-examples/blob/main/.github/DEPLOY.md#if-you-move-an-example-into-its-own-repository).
