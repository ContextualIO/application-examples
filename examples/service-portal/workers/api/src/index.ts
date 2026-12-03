import { createApp } from "./app.ts";
import { readEnvironment } from "./env.ts";
import { createRequestStore } from "./store.ts";

const config = readEnvironment(process.env);

const server = createApp({
  adminApiKey: config.adminApiKey,
  clientApiKey: config.clientApiKey,
  store: createRequestStore(config.connection, config.requestType),
}).listen(config.port, config.host);

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5_000).unref();
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
