import { z } from "zod";

export const SessionsSchema = z.object({
  type: z.enum(["static", "extend-with-use"]),
  duration: z.number().positive(),
  unit: z.enum(["minutes", "hours", "days"]),
});

export const minutesPerUnit = { minutes: 1, hours: 60, days: 60 * 24 } as const;

export type ResolvedSessions = {
  sessionMinutes: number;
  extendWithUse?: true;
};
