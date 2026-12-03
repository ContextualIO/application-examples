import { createApp } from "./app.ts";

const baseCents = Number(process.env.BASE_CENTS ?? 500);
if (!Number.isSafeInteger(baseCents) || baseCents < 0) {
  throw new Error("BASE_CENTS must be a nonnegative integer");
}

const server = createApp(baseCents, process.env.DEPLOY_STAGE ?? "local").listen(Number(process.env.PORT ?? 8081));

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5_000).unref();
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
