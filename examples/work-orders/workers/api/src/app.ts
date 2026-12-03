import { isContextualError } from "@contextual-io/sdk";
import express, { type ErrorRequestHandler } from "express";
import { timingSafeEqual } from "node:crypto";

import { createWorkOrdersRouter, HttpError } from "./routes/work-orders.ts";
import type { WorkOrderStore } from "./store.ts";

const statusForSdkError = (code: string) => {
  switch (code) {
    case "validation":
      return 400;
    case "not-found":
      return 404;
    case "conflict":
      return 409;
    case "authorization":
      return 502;
    default:
      return 502;
  }
};

export const createApp = (options: { apiKey: string; stage: string; store: WorkOrderStore }) => {
  const app = express();
  const expectedAuth = Buffer.from(`Bearer ${options.apiKey}`);

  app.use(express.json({ limit: "16kb" }));

  app.get("/healthz", (_request, response) => {
    response.json({ ok: true, stage: options.stage });
  });

  app.use("/v1", (request, response, next) => {
    const supplied = Buffer.from(request.get("authorization") ?? "");
    if (supplied.length !== expectedAuth.length || !timingSafeEqual(supplied, expectedAuth)) {
      return response.status(401).json({ error: "API authentication required" });
    }
    next();
  });

  app.use("/v1", createWorkOrdersRouter(options.store, options.stage));

  const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error instanceof HttpError) {
      return response.status(error.status).json({
        error: error.message,
        ...(error.details ? { details: error.details } : {}),
      });
    }

    if (isContextualError(error)) {
      const status = statusForSdkError(error.code);
      const message =
        error.code === "not-found"
          ? "Work order was not found."
          : error.code === "conflict"
            ? "Work order was updated by someone else. Refresh and try again."
            : error.code === "validation"
              ? error.message
              : "Could not reach the Contextual Object API.";
      return response.status(status).json({ error: message });
    }

    if (typeof error === "object" && error !== null && "type" in error && error.type === "entity.parse.failed") {
      return response.status(400).json({ error: "Request body must be valid JSON." });
    }

    console.error("Unhandled API error:", error instanceof Error ? error.message : error);
    return response.status(500).json({ error: "Unexpected server error." });
  };

  app.use(errorHandler);
  return app;
};
