import type { APIRoute } from "astro";

import { ApiClientError, updateWorkOrder, type WorkOrderStatus } from "@/lib/api-client.ts";
import { verifiedUser } from "@/lib/session.ts";

export const PATCH: APIRoute = async ({ locals, params, request }) => {
  if (!locals.authConfig) {
    return Response.json(
      { error: "Writes require Site authentication. Attach an Auth Profile to this Site and sign in." },
      { status: 403 },
    );
  }
  if (!verifiedUser(locals)) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }

  const id = params.id?.trim();
  if (!id) {
    return Response.json({ error: "Work order ID is required." }, { status: 400 });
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
    const item = await updateWorkOrder(id, {
      ...(typeof input.status === "string" ? { status: input.status as WorkOrderStatus } : {}),
      ...(typeof input.assignedTo === "string" ? { assignedTo: input.assignedTo } : {}),
      ...(typeof input.notes === "string" ? { notes: input.notes } : {}),
      ...(typeof input.ifHashMatch === "string" ? { ifHashMatch: input.ifHashMatch } : {}),
    });
    return Response.json({ item });
  } catch (error) {
    if (error instanceof ApiClientError) {
      return Response.json(
        { error: error.message, ...(error.details ? { details: error.details } : {}) },
        { status: error.status },
      );
    }
    return Response.json({ error: "Unexpected error talking to the Work Orders API." }, { status: 500 });
  }
};
