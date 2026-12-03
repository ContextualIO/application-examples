import { isContextualError } from "@contextual-io/sdk";
import express, { Router, type ErrorRequestHandler, type RequestHandler } from "express";
import { timingSafeEqual } from "node:crypto";
import type { z } from "zod";

import {
  CreateRequestSchema,
  MAX_ACTIVE_REQUESTS_PER_CLIENT,
  RequesterSchema,
  StatusFilterSchema,
  TriageRequestSchema,
  validateTriage,
  WithdrawRequestSchema,
} from "./rules.ts";
import type { RequestStore } from "./store.ts";

class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const parse = <T extends z.ZodType>(schema: T, value: unknown): z.infer<T> => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0]?.message ?? "Invalid input");
  }
  return result.data;
};

const requireBearer = (key: string): RequestHandler => {
  const expected = Buffer.from(`Bearer ${key}`);
  return (request, response, next) => {
    const supplied = Buffer.from(request.get("authorization") ?? "");
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      response.status(401).json({ error: "API authentication required" });
      return;
    }
    next();
  };
};

// The client Site sets x-requester-email from its verified Site User; only the client key reaches these routes.
const clientRoutes = (store: RequestStore) => {
  const router = Router();
  const requesterOf = (value: string | undefined) => parse(RequesterSchema, value);

  router.get("/requests", async (request, response) => {
    const requesterEmail = requesterOf(request.get("x-requester-email"));
    response.json({ items: await store.list({ requesterEmail }) });
  });

  router.post("/requests", async (request, response) => {
    const requesterEmail = requesterOf(request.get("x-requester-email"));
    const input = parse(CreateRequestSchema, request.body);
    if ((await store.countActive(requesterEmail, MAX_ACTIVE_REQUESTS_PER_CLIENT)) >= MAX_ACTIVE_REQUESTS_PER_CLIENT) {
      throw new HttpError(409, `You already have ${MAX_ACTIVE_REQUESTS_PER_CLIENT} open requests. Wait for one to close first.`);
    }
    const item = await store.create({
      requesterEmail,
      ...(input.requesterName ? { requesterName: input.requesterName } : {}),
      topic: input.topic,
      subject: input.subject,
      details: input.details,
      status: "submitted",
    });
    response.status(201).json({ item });
  });

  router.post("/requests/:id/withdraw", async (request, response) => {
    const requesterEmail = requesterOf(request.get("x-requester-email"));
    const { ifHashMatch } = parse(WithdrawRequestSchema, request.body ?? {});
    const current = await store.get(request.params.id);
    if (current.requesterEmail !== requesterEmail) {
      throw new HttpError(404, "Request was not found.");
    }
    if (current.status !== "submitted") {
      throw new HttpError(409, "Only a submitted request can be withdrawn.");
    }
    response.json({ item: await store.update(current.id, { status: "withdrawn" }, ifHashMatch ?? current.hash) });
  });

  return router;
};

const adminRoutes = (store: RequestStore) => {
  const router = Router();

  router.get("/requests", async (request, response) => {
    const raw = request.query.status;
    const status = raw === undefined || raw === "" ? undefined : parse(StatusFilterSchema, raw);
    response.json({ items: await store.list({ ...(status ? { status } : {}) }) });
  });

  router.patch("/requests/:id", async (request, response) => {
    const input = parse(TriageRequestSchema, request.body);
    const current = await store.get(request.params.id);
    const reason = validateTriage(current.status, input.status, input.response);
    if (reason) {
      throw new HttpError(409, reason);
    }
    const item = await store.update(
      current.id,
      {
        status: input.status,
        handledBy: input.handledBy,
        ...(input.response ? { response: input.response } : {}),
      },
      input.ifHashMatch ?? current.hash,
    );
    response.json({ item });
  });

  return router;
};

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: error.message });
    return;
  }
  if (isContextualError(error)) {
    const [status, message] =
      error.code === "not-found"
        ? [404, "Request was not found."]
        : error.code === "conflict"
          ? [409, "Request was updated by someone else. Refresh and try again."]
          : error.code === "validation"
            ? [400, error.message]
            : [502, "Could not reach the Contextual Object API."];
    response.status(status).json({ error: message });
    return;
  }
  if (typeof error === "object" && error !== null && "type" in error && error.type === "entity.parse.failed") {
    response.status(400).json({ error: "Request body must be valid JSON." });
    return;
  }
  console.error("Unhandled API error:", error instanceof Error ? error.message : error);
  response.status(500).json({ error: "Unexpected server error." });
};

export const createApp = (options: { adminApiKey: string; clientApiKey: string; store: RequestStore }) => {
  const app = express();
  app.use(express.json({ limit: "16kb" }));

  app.use("/v1/client", requireBearer(options.clientApiKey), clientRoutes(options.store));
  app.use("/v1/admin", requireBearer(options.adminApiKey), adminRoutes(options.store));
  app.use(errorHandler);
  return app;
};
