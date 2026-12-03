import { Router } from "express";

import {
  CreateWorkOrderSchema,
  StatusFilterSchema,
  UpdateWorkOrderSchema,
  validateStatusTransition,
} from "../rules.ts";
import type { WorkOrderStore } from "../store.ts";

export class HttpError extends Error {
  status: number;
  details?: string[];

  constructor(status: number, message: string, details?: string[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const createWorkOrdersRouter = (store: WorkOrderStore, stage: string) => {
  const router = Router();

  router.get("/categories", async (_request, response, next) => {
    try {
      const items = await store.listCategories();
      response.json({ items });
    } catch (error) {
      next(error);
    }
  });

  router.get("/work-orders", async (request, response, next) => {
    try {
      const rawStatus = request.query.status;
      let status;
      if (rawStatus !== undefined && rawStatus !== "") {
        const parsed = StatusFilterSchema.safeParse(rawStatus);
        if (!parsed.success) {
          throw new HttpError(400, "Invalid status filter. Use open, in-progress, or completed.");
        }
        status = parsed.data;
      }

      const items = await store.listWorkOrders(status);
      response.json({ items, stage });
    } catch (error) {
      next(error);
    }
  });

  router.post("/work-orders", async (request, response, next) => {
    try {
      const parsed = CreateWorkOrderSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new HttpError(
          400,
          parsed.error.issues[0]?.message ?? "Invalid work order input",
          parsed.error.issues.map((issue) => issue.message),
        );
      }

      const category = await store.getCategory(parsed.data.categoryId);
      if (!category) {
        throw new HttpError(400, `Unknown category "${parsed.data.categoryId}".`);
      }

      const item = await store.createWorkOrder({
        title: parsed.data.title,
        assetName: parsed.data.assetName,
        categoryId: category.id,
        priority: parsed.data.priority ?? category.defaultPriority,
        status: "open",
        ...(parsed.data.assignedTo ? { assignedTo: parsed.data.assignedTo } : {}),
        ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
      });

      response.status(201).json({ item });
    } catch (error) {
      next(error);
    }
  });

  router.patch("/work-orders/:id", async (request, response, next) => {
    try {
      const id = request.params.id?.trim();
      if (!id) {
        throw new HttpError(400, "Work order ID is required.");
      }

      const parsed = UpdateWorkOrderSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new HttpError(
          400,
          parsed.error.issues[0]?.message ?? "Invalid work order update",
          parsed.error.issues.map((issue) => issue.message),
        );
      }

      const current = await store.getWorkOrder(id);
      if (parsed.data.status !== undefined) {
        const reason = validateStatusTransition(current.status, parsed.data.status);
        if (reason) {
          throw new HttpError(400, reason);
        }
      }

      const item = await store.patchWorkOrder(
        id,
        {
          ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
          ...(parsed.data.assignedTo !== undefined ? { assignedTo: parsed.data.assignedTo } : {}),
          ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
        },
        parsed.data.ifHashMatch ?? current.hash,
      );

      response.json({ item });
    } catch (error) {
      next(error);
    }
  });

  return router;
};
