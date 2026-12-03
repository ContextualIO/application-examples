import { z } from "zod";

export const TOPICS = ["access", "billing", "repair", "other"] as const;
export const STATUSES = ["submitted", "in-progress", "resolved", "declined", "withdrawn"] as const;

export type Topic = (typeof TOPICS)[number];
export type RequestStatus = (typeof STATUSES)[number];

// Bounds how many unfinished requests one client can have, so the queue stays reviewable.
export const MAX_ACTIVE_REQUESTS_PER_CLIENT = 10;

const email = z.string().trim().toLowerCase().min(3).max(254).pipe(z.email());

export const ServiceRequestSchema = z.object({
  id: z.string().min(1),
  requesterEmail: z.string(),
  requesterName: z.string().optional(),
  topic: z.enum(TOPICS),
  subject: z.string(),
  details: z.string(),
  status: z.enum(STATUSES),
  response: z.string().optional(),
  handledBy: z.string().optional(),
});
export type ServiceRequest = z.infer<typeof ServiceRequestSchema>;
export type ServiceRequestRecord = ServiceRequest & { hash?: string };

export const RequesterSchema = email;
export const StatusFilterSchema = z.enum(STATUSES);

export const CreateRequestSchema = z.object({
  topic: z.enum(TOPICS, "Choose a topic"),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters").max(120),
  details: z.string().trim().min(1, "Describe the request").max(2000),
  requesterName: z.string().trim().max(100).optional(),
});

export const WithdrawRequestSchema = z.object({
  ifHashMatch: z.string().min(1).optional(),
});

export const TriageRequestSchema = z.object({
  status: z.enum(["in-progress", "resolved", "declined"]),
  response: z.string().trim().max(1000).optional(),
  handledBy: email,
  ifHashMatch: z.string().min(1).optional(),
});

const staffTransitions: Record<RequestStatus, readonly RequestStatus[]> = {
  submitted: ["in-progress", "declined"],
  "in-progress": ["resolved", "declined"],
  resolved: [],
  declined: [],
  withdrawn: [],
};

export const ACTIVE_STATUSES = ["submitted", "in-progress"] as const satisfies readonly RequestStatus[];

export const validateTriage = (current: RequestStatus, next: RequestStatus, response?: string) => {
  if (!staffTransitions[current].includes(next)) {
    return `Cannot move a ${current} request to ${next}.`;
  }
  if ((next === "resolved" || next === "declined") && !response) {
    return "Add a reply for the client before resolving or declining.";
  }
  return undefined;
};
