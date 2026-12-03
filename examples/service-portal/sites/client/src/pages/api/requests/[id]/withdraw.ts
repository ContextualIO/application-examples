import type { APIRoute } from "astro";

import { errorResponse, readJsonObject, withdrawRequest } from "@/lib/api-client.ts";
import { verifiedUser } from "@/lib/session.ts";

export const POST: APIRoute = async ({ locals, params, request }) => {
  const user = verifiedUser(locals);
  if (!user) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
  const id = params.id?.trim();
  if (!id) {
    return Response.json({ error: "Request ID is required." }, { status: 400 });
  }
  const input = (await readJsonObject(request)) ?? {};

  try {
    const ifHashMatch = typeof input.ifHashMatch === "string" ? input.ifHashMatch : undefined;
    return Response.json({ item: await withdrawRequest(user.email, id, ifHashMatch) });
  } catch (error) {
    return errorResponse(error);
  }
};
