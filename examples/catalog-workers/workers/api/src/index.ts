import { createApp } from "./app.ts";
import { createCatalog } from "./catalog.ts";
import { readEnvironment } from "./env.ts";

const fixtures = process.argv.includes("--fixture");
const { apiKey, host, port, stage } = readEnvironment(process.env, fixtures);
const server = createApp(createCatalog(process.env, fixtures), stage, apiKey).listen(port, host);

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5_000).unref();
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
