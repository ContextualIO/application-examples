type Configuration = { greeting: string };

const readConfig = (value: unknown): Configuration => {
  if (typeof value !== "object" || value === null ||
      !("greeting" in value) || typeof value.greeting !== "string") {
    throw new Error("Set a greeting in the Worker's configuration");
  }

  return { greeting: value.greeting };
};

export default {
  apiVersion: "1",
  name: "managed-greeting",
  version: "0.1.0",
  parseConfig: readConfig,
  run: (_event: unknown, { config }: { config: Configuration }) => ({
    status: 200,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ greeting: config.greeting }),
  }),
};
