import { z } from "zod";

import configJson from "../../config.json" with { type: "json" };
import { minutesPerUnit, SessionsSchema, type ResolvedSessions } from "./sessions.ts";

export const StytchConfigSchema = z.object({
  authMethods: z.array(z.string().min(1)).min(1).default(["magic-link"]),
});

export const ConfigSchema = z.object({
  publicPaths: z.array(z.string()),
  sessions: SessionsSchema,
  stytchConfig: StytchConfigSchema.prefault({}),
});

export type ResolvedConfig = {
  publicPaths: string[];
  sessions: ResolvedSessions;
  stytchConfig: z.infer<typeof StytchConfigSchema>;
};

const parsed = ConfigSchema.parse(configJson);

export const config: ResolvedConfig = {
  publicPaths: parsed.publicPaths,
  stytchConfig: parsed.stytchConfig,
  sessions: {
    sessionMinutes: parsed.sessions.duration * minutesPerUnit[parsed.sessions.unit],
    extendWithUse: parsed.sessions.type === "extend-with-use" || undefined,
  },
};
