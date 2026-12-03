import {
  SiteAuthConfigSchema,
  SiteUserRecordSchema,
  type AstroLocals,
  type Logger,
  type LoggerFn,
} from "./astro-locals.ts";

const base64UrlPattern = /^[A-Za-z0-9_-]+$/u;

const decodeHeader = (headers: Headers, name: string): { present: false } | { present: true; value: unknown } | { present: true; invalid: true } => {
  const raw = headers.get(name);
  if (raw === null) return { present: false };
  if (!base64UrlPattern.test(raw)) return { present: true, invalid: true };
  try {
    return { present: true, value: JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as unknown };
  } catch {
    return { present: true, invalid: true };
  }
};

export const consoleLogger = (): Logger => {
  const write = (level: "debug" | "info" | "warn" | "error"): LoggerFn =>
    async (format, ...args) => console[level](`[${level}] ${format}`, ...args);

  return { debug: write("debug"), info: write("info"), warn: write("warn"), error: write("error") };
};

export const readGatewayLocals = (headers: Headers): AstroLocals => {
  const logger = consoleLogger();
  const rawAuth = decodeHeader(headers, "x-contextual-auth-config");
  const rawUser = decodeHeader(headers, "x-contextual-site-user");

  let authConfig: AstroLocals["authConfig"];
  if (rawAuth.present) {
    if ("invalid" in rawAuth) {
      void logger.error("Malformed x-contextual-auth-config header");
    } else {
      const parsed = SiteAuthConfigSchema.safeParse(rawAuth.value);
      if (parsed.success) {
        authConfig = parsed.data;
      } else {
        void logger.error("Invalid x-contextual-auth-config payload");
      }
    }
  }

  let siteUser: AstroLocals["siteUser"];
  if (rawUser.present) {
    if ("invalid" in rawUser) {
      siteUser = null;
    } else if (rawUser.value === null) {
      siteUser = null;
    } else {
      const parsed = SiteUserRecordSchema.safeParse(rawUser.value);
      siteUser = parsed.success ? parsed.data : null;
    }
  }

  return { authConfig, siteUser, logger };
};
