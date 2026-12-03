import type { APIRoute } from "astro";

import { errorResponse, readJsonObject, submitRequest } from "@/lib/api-client.ts";
import { verifiedUser } from "@/lib/session.ts";

export const POST: APIRoute = async ({ locals, request }) => {
  const user = verifiedUser(locals);
  if (!user) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
  const input = await readJsonObject(request);
  if (!input) {
    return Response.json({ error: "Request body must be a JSON object." }, { status: 400 });
  }

  try {
    const item = await submitRequest(user.email, {
      topic: typeof input.topic === "string" ? input.topic : "",
      subject: typeof input.subject === "string" ? input.subject : "",
      details: typeof input.details === "string" ? input.details : "",
      ...(user.name ? { requesterName: user.name } : {}),
    });
    return Response.json({ item }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
};
