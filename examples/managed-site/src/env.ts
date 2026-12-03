export const readEnvironment = (env: NodeJS.ProcessEnv) => {
  const port = Number(env.PORT ?? 4321);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }

  return {
    host: env.HOST?.trim() || "127.0.0.1",
    port,
    stage: env.DEPLOY_STAGE?.trim() || "local",
    title: env.SITE_TITLE?.trim() || "Operations status",
  };
};
