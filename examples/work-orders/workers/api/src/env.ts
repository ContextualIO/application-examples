import { connectionFromWorkerEnv } from "@contextual-io/sdk/env";

export const readEnvironment = (env: NodeJS.ProcessEnv) => {
  const apiKey = env.WORK_ORDERS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Set WORK_ORDERS_API_KEY");
  }

  const port = Number(env.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }

  return {
    apiKey,
    categoryType: env.CATEGORY_TYPE?.trim() || "example-work-order-category",
    connection: connectionFromWorkerEnv(env),
    host: env.HOST?.trim() || "127.0.0.1",
    port,
    stage: env.DEPLOY_STAGE?.trim() || "local",
    workOrderType: env.WORK_ORDER_TYPE?.trim() || "example-work-order",
  };
};
