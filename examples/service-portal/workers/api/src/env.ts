import { connectionFromWorkerEnv } from "@contextual-io/sdk/env";

const requireKey = (env: NodeJS.ProcessEnv, name: string) => {
  const value = env[name]?.trim();
  if (!value) {
    throw new Error(`Set ${name}`);
  }
  return value;
};

export const readEnvironment = (env: NodeJS.ProcessEnv) => {
  const adminApiKey = requireKey(env, "ADMIN_API_KEY");
  const clientApiKey = requireKey(env, "CLIENT_API_KEY");
  if (adminApiKey === clientApiKey) {
    throw new Error("ADMIN_API_KEY and CLIENT_API_KEY must differ");
  }

  const port = Number(env.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }

  return {
    adminApiKey,
    clientApiKey,
    connection: connectionFromWorkerEnv(env),
    host: env.HOST?.trim() || "127.0.0.1",
    port,
    requestType: env.SERVICE_REQUEST_TYPE?.trim() || "example-service-request",
  };
};
