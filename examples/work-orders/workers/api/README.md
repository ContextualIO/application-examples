# Work Orders API

Express API Worker for the [Work Orders](../../README.md) application. It validates work order mutations and reads/writes `example-work-order` and `example-work-order-category` records through `@contextual-io/sdk`.

## Structure

- `src/rules.ts` — Zod input schemas and allowed status transitions (`open` → `in-progress`, `in-progress` → `completed` or `open`, `completed` → `open`).
- `src/store.ts` — `@contextual-io/sdk` client (`listCategories`, `getCategory` for create validation, `listWorkOrders`, `getWorkOrder`, `createWorkOrder`, `patchWorkOrder` with `ifHashMatch`).
- `src/routes/work-orders.ts` — `GET /v1/categories`, `GET /v1/work-orders`, `POST /v1/work-orders`, `PATCH /v1/work-orders/:id`.
- `src/app.ts` — `/healthz` readiness route, server-to-server `Authorization: Bearer` check against `WORK_ORDERS_API_KEY`, and JSON error handling.
- `compose.yaml` — exposes port `8080` with `/healthz` and enables `x-contextual.features` `native-object-api` so `connectionFromWorkerEnv(process.env)` receives tenant credentials on Contextual.

## Local commands

With Node.js 24:

```sh
cp .env.example .env
pnpm install --frozen-lockfile
pnpm check
pnpm dev
```

Fill in `WORK_ORDERS_API_KEY`, `CONTEXTUAL_ORG_ID`, `CONTEXTUAL_NATIVE_OBJECT_URL`, and `NATIVE_OBJECT_BEARER_TOKEN` in `.env` before running `pnpm dev` (it loads `.env` automatically when present).
