import { createApp } from "./app.ts";
import { readEnvironment } from "./env.ts";

const { apiKey, port, ratesOrigin, stage } = readEnvironment(process.env);
const server = createApp({ apiKey, ratesOrigin, stage }).listen(port);

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5_000).unref();
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
