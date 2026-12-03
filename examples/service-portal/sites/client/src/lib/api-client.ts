export type Topic = "access" | "billing" | "repair" | "other";
export type RequestStatus = "submitted" | "in-progress" | "resolved" | "declined" | "withdrawn";

export type ServiceRequest = {
  id: string;
  topic: Topic;
  subject: string;
  details: string;
  status: RequestStatus;
  response?: string;
  hash?: string;
};

export class ApiClientError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Runs only on the Site Worker: the key and requester email never reach the browser.
const requestApi = async <T>(requesterEmail: string, path: string, init: RequestInit = {}): Promise<T> => {
  const origin = process.env.SERVICE_PORTAL_API_ORIGIN?.trim();
  const apiKey = process.env.SERVICE_PORTAL_API_KEY?.trim();
  if (!origin || !apiKey) {
    throw new ApiClientError(500, "SERVICE_PORTAL_API_ORIGIN and SERVICE_PORTAL_API_KEY must be set on the Site Worker.");
  }

  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${apiKey}`);
  headers.set("x-requester-email", requesterEmail);
  if (init.body !== undefined) {
    headers.set("content-type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(new URL(path, origin), { ...init, headers });
  } catch {
    throw new ApiClientError(502, "Could not reach the Service Portal API Worker.");
  }

  const payload = (await response.json().catch(() => null)) as { error?: unknown } | null;
  if (!response.ok) {
    const message = typeof payload?.error === "string" ? payload.error : `Service Portal API returned HTTP ${response.status}.`;
    throw new ApiClientError(response.status, message);
  }
  return payload as T;
};

export const listMyRequests = async (requesterEmail: string) =>
  (await requestApi<{ items: ServiceRequest[] }>(requesterEmail, "/v1/client/requests")).items;

export const submitRequest = async (
  requesterEmail: string,
  input: { topic: string; subject: string; details: string; requesterName?: string },
) =>
  (
    await requestApi<{ item: ServiceRequest }>(requesterEmail, "/v1/client/requests", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).item;

export const withdrawRequest = async (requesterEmail: string, id: string, ifHashMatch?: string) =>
  (
    await requestApi<{ item: ServiceRequest }>(requesterEmail, `/v1/client/requests/${encodeURIComponent(id)}/withdraw`, {
      method: "POST",
      body: JSON.stringify(ifHashMatch ? { ifHashMatch } : {}),
    })
  ).item;

export const errorResponse = (error: unknown) =>
  error instanceof ApiClientError
    ? Response.json({ error: error.message }, { status: error.status })
    : Response.json({ error: "Unexpected error talking to the Service Portal API." }, { status: 500 });

export const readJsonObject = async (request: Request): Promise<Record<string, unknown> | undefined> => {
  const body: unknown = await request.json().catch(() => undefined);
  return typeof body === "object" && body !== null ? (body as Record<string, unknown>) : undefined;
};
