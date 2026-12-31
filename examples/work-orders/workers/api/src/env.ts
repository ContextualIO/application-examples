import { connectionFromWorkerEnv } from "@contextual-io/sdk/env";

type ConnectionConfig = ReturnType<typeof connectionFromWorkerEnv>;

type SharedEnvironment = {
  apiKey: string;
  port: number;
  stage: string;
};

export type ApiEnvironment =
  | (SharedEnvironment & {
      fixtures: true;
      host: "127.0.0.1";
    })
  | (SharedEnvironment & {
      categoryType: string;
      connection: ConnectionConfig;
      fixtures: false;
      host: string;
      workOrderType: string;
    });

export const readEnvironment = (env: NodeJS.ProcessEnv, fixtures = false): ApiEnvironment => {
  const apiKey = env.WORK_ORDERS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Set WORK_ORDERS_API_KEY");
  }

  const port = Number(env.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }

  const stage = env.DEPLOY_STAGE?.trim() || "local";

  if (fixtures) {
    return {
      apiKey,
      fixtures: true,
      host: "127.0.0.1",
      port,
      stage,
    };
  }

  return {
    apiKey,
    categoryType: env.CATEGORY_TYPE?.trim() || "example-work-order-category",
    connection: connectionFromWorkerEnv(env),
    fixtures: false,
    host: env.HOST?.trim() || "127.0.0.1",
    port,
    stage,
    workOrderType: env.WORK_ORDER_TYPE?.trim() || "example-work-order",
  };
};
