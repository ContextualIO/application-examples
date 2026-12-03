import { createHash, timingSafeEqual } from "node:crypto";

import { isContextualError } from "@contextual-io/sdk";
import express, { type ErrorRequestHandler } from "express";

import type { Catalog } from "./catalog.ts";
import { equipmentRouter } from "./routes/equipment.ts";

const hash = (value: string) => createHash("sha256").update(value).digest();

export const createApp = (catalog: Catalog, stage: string, apiKey?: string) => {
  const app = express();
  const expected = apiKey ? hash(`Bearer ${apiKey}`) : undefined;
  if (expected) {
    app.use((request, response, next) => {
      if (!timingSafeEqual(hash(request.get("Authorization") ?? ""), expected)) {
        response.status(401).json({ error: "Authentication required" });
        return;
      }
      next();
    });
  }
  app.use("/v1", equipmentRouter(catalog, stage));
  app.use((_request, response) => {
    response.status(404).json({ error: "Not found" });
  });
  const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
    console.error("Could not read equipment records:", isContextualError(error) ? error.code : "unexpected-error");
    response.status(502).json({ error: "Could not read equipment records" });
  };
  app.use(handleError);
  return app;
};
