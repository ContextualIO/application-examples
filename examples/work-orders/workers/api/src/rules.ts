import { z } from "zod";

export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export const STATUSES = ["open", "in-progress", "completed"] as const;

export type Priority = (typeof PRIORITIES)[number];
export type WorkOrderStatus = (typeof STATUSES)[number];

export const CategorySchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/u),
  name: z.string().min(1),
  defaultPriority: z.enum(PRIORITIES),
});
export type Category = z.infer<typeof CategorySchema>;

export const WorkOrderSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(3).max(140),
  assetName: z.string().min(1).max(100),
  categoryId: z.string().regex(/^[a-z][a-z0-9-]*$/u),
  priority: z.enum(PRIORITIES),
  status: z.enum(STATUSES),
  assignedTo: z.string().max(100).optional(),
  notes: z.string().max(1000).optional(),
});
export type WorkOrder = z.infer<typeof WorkOrderSchema>;

export type WorkOrderRecord = WorkOrder & { hash?: string };

export const CreateWorkOrderSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(140),
  assetName: z.string().trim().min(1, "Asset name is required").max(100),
  categoryId: z.string().trim().regex(/^[a-z][a-z0-9-]*$/u, "Choose a valid category"),
  priority: z.enum(PRIORITIES).optional(),
  assignedTo: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(1000).optional(),
});
export type CreateWorkOrderInput = z.infer<typeof CreateWorkOrderSchema>;

export const UpdateWorkOrderSchema = z
  .object({
    status: z.enum(STATUSES).optional(),
    assignedTo: z.string().trim().max(100).optional(),
    notes: z.string().trim().max(1000).optional(),
    ifHashMatch: z.string().min(1).optional(),
  })
  .refine(
    (value) => value.status !== undefined || value.assignedTo !== undefined || value.notes !== undefined,
    { message: "Provide status, assignedTo, or notes to update" },
  );
export type UpdateWorkOrderInput = z.infer<typeof UpdateWorkOrderSchema>;

export const StatusFilterSchema = z.enum(STATUSES);

const allowedTransitions: Record<WorkOrderStatus, readonly WorkOrderStatus[]> = {
  open: ["in-progress"],
  "in-progress": ["completed", "open"],
  completed: ["open"],
};

export const validateStatusTransition = (current: WorkOrderStatus, next: WorkOrderStatus): string | undefined => {
  if (current === next) return undefined;
  if (allowedTransitions[current].includes(next)) return undefined;
  if (current === "open" && next === "completed") {
    return "Move an open work order to in-progress before completing it.";
  }
  return `Cannot change status from ${current} to ${next}.`;
};
