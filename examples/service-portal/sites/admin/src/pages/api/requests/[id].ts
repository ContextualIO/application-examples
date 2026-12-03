import type { APIRoute } from "astro";

import { ApiClientError, triageRequest } from "@/lib/api-client.ts";
import { staffUser } from "@/lib/session.ts";

export const PATCH: APIRoute = async ({ locals, params, request }) => {
  const staff = staffUser(locals);
  if (!staff) {
    return Response.json({ error: "Only Site admins can update requests." }, { status: 403 });
  }
  const id = params.id?.trim();
  if (!id) {
    return Response.json({ error: "Request ID is required." }, { status: 400 });
  }
  const body: unknown = await request.json().catch(() => undefined);
  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Request body must be a JSON object." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;

  try {
    const item = await triageRequest(id, {
      status: typeof input.status === "string" ? input.status : "",
      handledBy: staff.email,
      ...(typeof input.response === "string" ? { response: input.response } : {}),
      ...(typeof input.ifHashMatch === "string" ? { ifHashMatch: input.ifHashMatch } : {}),
    });
    return Response.json({ item });
  } catch (error) {
    return error instanceof ApiClientError
      ? Response.json({ error: error.message }, { status: error.status })
      : Response.json({ error: "Unexpected error talking to the Service Portal API." }, { status: 500 });
  }
};
