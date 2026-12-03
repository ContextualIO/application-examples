import { createApp } from "./app.ts";
import { readEnvironment } from "./env.ts";

const { host, port, stage, title } = readEnvironment(process.env);
const server = createApp(title, stage).listen(port, host);

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5_000).unref();
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
