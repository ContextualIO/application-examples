import type { APIRoute } from "astro";

import {
  ApiClientError,
  createWorkOrder,
  listWorkOrders,
  type Priority,
  type WorkOrderStatus,
} from "@/lib/api-client.ts";
import { verifiedUser } from "@/lib/session.ts";

const errorResponse = (error: unknown) => {
  if (error instanceof ApiClientError) {
    return Response.json(
      { error: error.message, ...(error.details ? { details: error.details } : {}) },
      { status: error.status },
    );
  }
  return Response.json({ error: "Unexpected error talking to the Work Orders API." }, { status: 500 });
};

export const GET: APIRoute = async ({ url }) => {
  try {
    const rawStatus = url.searchParams.get("status") ?? undefined;
    const items = await listWorkOrders(rawStatus as WorkOrderStatus | undefined);
    return Response.json({ items });
  } catch (error) {
    return errorResponse(error);
  }
};

export const POST: APIRoute = async ({ locals, request }) => {
  if (!locals.authConfig) {
    return Response.json(
      { error: "Writes require Site authentication. Attach an Auth Profile to this Site and sign in." },
      { status: 403 },
    );
  }
  if (!verifiedUser(locals)) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Request body must be a JSON object." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  try {
    const item = await createWorkOrder({
      title: typeof input.title === "string" ? input.title : "",
      assetName: typeof input.assetName === "string" ? input.assetName : "",
      categoryId: typeof input.categoryId === "string" ? input.categoryId : "",
      ...(typeof input.priority === "string" ? { priority: input.priority as Priority } : {}),
      ...(typeof input.assignedTo === "string" ? { assignedTo: input.assignedTo } : {}),
      ...(typeof input.notes === "string" ? { notes: input.notes } : {}),
    });
    return Response.json({ item }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
};
