import { z } from "zod";

export const SiteAuthConfigSchema = z.object({
  authProfileId: z.string().min(1),
  organizationSlug: z.string(),
  projectId: z.string().min(1),
  publicToken: z.string().min(1),
});
export type SiteAuthConfig = z.infer<typeof SiteAuthConfigSchema>;

export const SiteUserRoleSchema = z.enum(["admin", "member"]);
export type SiteUserRole = z.infer<typeof SiteUserRoleSchema>;

export const SiteUserRecordSchema = z.object({
  id: z.string().min(1),
  externalId: z.string().min(1),
  authProfileId: z.string().min(1),
  email: z.email(),
  name: z.string().min(1).optional(),
  role: SiteUserRoleSchema,
});
export type SiteUserRecord = z.infer<typeof SiteUserRecordSchema>;

export type LoggerFn = (format: string, ...args: unknown[]) => Promise<void>;

export type Logger = {
  debug: LoggerFn;
  info: LoggerFn;
  warn: LoggerFn;
  error: LoggerFn;
};

export type AstroLocals = {
  authConfig?: SiteAuthConfig;
  siteUser?: SiteUserRecord | null;
  logger: Logger;
};
