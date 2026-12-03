import { createApp } from "./app.ts";
import { readEnvironment } from "./env.ts";
import { createWorkOrderStore } from "./store.ts";

const config = readEnvironment(process.env);
const store = createWorkOrderStore(config.connection, {
  categoryType: config.categoryType,
  workOrderType: config.workOrderType,
});

const server = createApp({
  apiKey: config.apiKey,
  stage: config.stage,
  store,
}).listen(config.port, config.host);

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5_000).unref();
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
