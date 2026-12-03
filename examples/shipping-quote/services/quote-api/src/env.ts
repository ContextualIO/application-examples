import { readFileSync } from "node:fs";

export const readEnvironment = (env: NodeJS.ProcessEnv) => {
  const keyFile = env.QUOTE_API_KEY_FILE?.trim();
  if (!keyFile) {
    throw new Error("Set QUOTE_API_KEY_FILE to the mounted API key file");
  }

  const apiKey = readFileSync(keyFile, "utf8").replace(/\r?\n$/u, "");
  if (!apiKey.trim()) {
    throw new Error(`${keyFile} is empty`);
  }

  const port = Number(env.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }

  return {
    apiKey,
    port,
    ratesOrigin: env.RATES_ORIGIN?.trim() || "http://rates:8081",
    stage: env.DEPLOY_STAGE?.trim() || "local",
  };
};
