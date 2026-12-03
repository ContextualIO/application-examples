# Work Orders Site

Astro Site Worker for the [Work Orders](../README.md) application, based on the official [Contextual Astro Worker starter](https://github.com/ContextualIO/astro-core-worker).

## Structure

- `src/pages/index.astro` loads categories and work orders from the API Worker on the server and hydrates `src/components/WorkOrderBoard.tsx`.
- `src/pages/api/work-orders.ts` and `src/pages/api/work-orders/[id].ts` proxy browser mutations to `WORK_ORDERS_API_ORIGIN` using the server-only `WORK_ORDERS_API_KEY`. Writes require a Site User from the Site gateway whose Auth Profile matches the Site's (`src/lib/session.ts`).
- `src/middleware.ts`, `src/lib/gateway.ts`, `src/pages/sign-in.astro`, and `src/pages/sign-out.astro` implement Contextual Site authentication and session refresh (`<cds-user>`, `<cds-sign-in>`, `<cds-sign-out>`). The middleware marks every response `Cache-Control: private, no-store`.
- `Dockerfile` builds standalone Node output listening privately on `127.0.0.1:4321` as user `10001:10001` with `SIGTERM` handling in `docker/worker-shutdown.mjs`.

## Local commands

```sh
cp .env.example .env
pnpm install --frozen-lockfile
pnpm check
pnpm build
```

Fill in `WORK_ORDERS_API_ORIGIN` and `WORK_ORDERS_API_KEY` in `.env` before starting `pnpm dev` (it loads `.env` automatically when present). Locally there is no Site gateway, so the board is read-only.
