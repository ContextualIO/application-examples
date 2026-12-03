export const readEnvironment = (env: NodeJS.ProcessEnv, fixtures: boolean) => {
  const port = Number(env.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }
  const apiKey = env.CATALOG_API_KEY?.trim();
  if (!fixtures && !apiKey) throw new Error("Set CATALOG_API_KEY");
  return {
    apiKey,
    host: fixtures ? "127.0.0.1" : "0.0.0.0",
    port,
    stage: env.DEPLOY_STAGE?.trim() || "local",
  };
};
