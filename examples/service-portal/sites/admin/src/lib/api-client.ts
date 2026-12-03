export type Topic = "access" | "billing" | "repair" | "other";
export type RequestStatus = "submitted" | "in-progress" | "resolved" | "declined" | "withdrawn";
export type TriageStatus = "in-progress" | "resolved" | "declined";

export type ServiceRequest = {
  id: string;
  requesterEmail: string;
  requesterName?: string;
  topic: Topic;
  subject: string;
  details: string;
  status: RequestStatus;
  response?: string;
  handledBy?: string;
  hash?: string;
};

export class ApiClientError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Runs only on the Site Worker: the staff API key never reaches the browser.
const requestApi = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const origin = process.env.SERVICE_PORTAL_API_ORIGIN?.trim();
  const apiKey = process.env.SERVICE_PORTAL_API_KEY?.trim();
  if (!origin || !apiKey) {
    throw new ApiClientError(500, "SERVICE_PORTAL_API_ORIGIN and SERVICE_PORTAL_API_KEY must be set on the Site Worker.");
  }

  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${apiKey}`);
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

export const listRequests = async () => (await requestApi<{ items: ServiceRequest[] }>("/v1/admin/requests")).items;

export const triageRequest = async (
  id: string,
  input: { status: string; response?: string; handledBy: string; ifHashMatch?: string },
) =>
  (
    await requestApi<{ item: ServiceRequest }>(`/v1/admin/requests/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    })
  ).item;
