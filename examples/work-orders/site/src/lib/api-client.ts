export type Priority = "low" | "medium" | "high" | "urgent";
export type WorkOrderStatus = "open" | "in-progress" | "completed";

export type Category = {
  id: string;
  name: string;
  defaultPriority: Priority;
};

export type WorkOrder = {
  id: string;
  title: string;
  assetName: string;
  categoryId: string;
  priority: Priority;
  status: WorkOrderStatus;
  assignedTo?: string;
  notes?: string;
  hash?: string;
};

export class ApiClientError extends Error {
  status: number;
  details?: string[];

  constructor(status: number, message: string, details?: string[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const readApiConfig = () => {
  const origin = process.env.WORK_ORDERS_API_ORIGIN?.trim();
  const apiKey = process.env.WORK_ORDERS_API_KEY?.trim();
  if (!origin) {
    throw new ApiClientError(500, "WORK_ORDERS_API_ORIGIN is not configured on the Site Worker.");
  }
  if (!apiKey) {
    throw new ApiClientError(500, "WORK_ORDERS_API_KEY is not configured on the Site Worker.");
  }
  return { apiKey, origin };
};

const requestApi = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const { apiKey, origin } = readApiConfig();
  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${apiKey}`);
  if (init.body !== undefined) {
    headers.set("content-type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(new URL(path, origin), { ...init, headers });
  } catch {
    throw new ApiClientError(502, "Could not reach the Work Orders API Worker.");
  }

  const payload = (await response.json().catch(() => null)) as
    | { error?: unknown; details?: unknown }
    | null;

  if (!response.ok) {
    const message =
      typeof payload?.error === "string" && payload.error.trim()
        ? payload.error
        : `Work Orders API returned HTTP ${response.status}.`;
    const details = Array.isArray(payload?.details)
      ? payload.details.filter((entry): entry is string => typeof entry === "string")
      : undefined;
    throw new ApiClientError(response.status, message, details);
  }

  return payload as T;
};

export const listCategories = async (): Promise<Category[]> => {
  const data = await requestApi<{ items: Category[] }>("/v1/categories");
  return data.items;
};

export const listWorkOrders = async (status?: WorkOrderStatus): Promise<WorkOrder[]> => {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const data = await requestApi<{ items: WorkOrder[] }>(`/v1/work-orders${query}`);
  return data.items;
};

export const createWorkOrder = async (input: {
  title: string;
  assetName: string;
  categoryId: string;
  priority?: Priority;
  assignedTo?: string;
  notes?: string;
}): Promise<WorkOrder> => {
  const data = await requestApi<{ item: WorkOrder }>("/v1/work-orders", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.item;
};

export const updateWorkOrder = async (
  id: string,
  input: { status?: WorkOrderStatus; assignedTo?: string; notes?: string; ifHashMatch?: string },
): Promise<WorkOrder> => {
  const data = await requestApi<{ item: WorkOrder }>(`/v1/work-orders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return data.item;
};
