import type { APIContext, MiddlewareNext } from "astro";
import { defineMiddleware } from "astro:middleware";
import picomatch from "picomatch";

import { config } from "./config/index.ts";
import { readGatewayLocals } from "./lib/gateway.ts";
import { verifiedUser } from "./lib/session.ts";

const stripTrailingSlash = (p: string) => p.replace(/(.)\/+$/u, "$1");
const stripLeadingSlashes = (p: string) => p.replace(/^[/\\\s]+/u, "");
const isPublicPath = picomatch(["/sign-in", "/sign-out", ...config.publicPaths.map(stripTrailingSlash)]);
const isWriteMethod = (method: string) => !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());

const route = async (context: APIContext, next: MiddlewareNext) => {
  const pathname = stripTrailingSlash(context.url.pathname);
  const authorized = Boolean(verifiedUser(context.locals));

  // Never relay API writes without a validated Site User session, even if the Site has no Auth Profile.
  if (pathname.startsWith("/api/")) {
    if (context.locals.siteUser === null) {
      await context.locals.logger.error("Site user could not be resolved for API route %s.", pathname);
      return Response.json(
        { error: "Your Site user profile could not be verified. Sign in again." },
        { status: 500 },
      );
    }
    if (!context.locals.authConfig) {
      if (isWriteMethod(context.request.method)) {
        return Response.json(
          { error: "Writes require Site authentication. Attach an Auth Profile to this Site and sign in." },
          { status: 403 },
        );
      }
      return next();
    }
    if (!authorized) {
      return Response.json({ error: "Sign in required." }, { status: 401 });
    }
    return next();
  }

  // Without an Auth Profile, pages stay readable in read-only mode.
  if (!context.locals.authConfig) {
    return next();
  }

  if (isPublicPath(pathname)) {
    if (authorized && pathname === "/sign-in") {
      const target = new URL(
        `${context.url.origin}/${stripLeadingSlashes(context.url.searchParams.get("redirect") ?? "")}`,
      );
      if (stripTrailingSlash(target.pathname) === "/sign-in") {
        return context.redirect("/");
      }
      return context.redirect(target.pathname + target.search);
    }
    return next();
  }

  if (!authorized) {
    if (context.locals.siteUser === null) {
      await context.locals.logger.error("Site user could not be resolved for visitor requesting %s.", pathname);
      return context.redirect("/sign-in");
    }
    return context.redirect(`/sign-in?redirect=${encodeURIComponent(pathname + context.url.search)}`);
  }

  return next();
};

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) {
    throw new Error(`Prerendering is not supported. Remove prerender from ${context.url.pathname}.`);
  }

  Object.assign(context.locals, readGatewayLocals(context.request.headers));

  // Pages and API responses depend on who is signed in, so no shared cache may keep them.
  const response = await route(context, next);
  response.headers.set("cache-control", "private, no-store");
  return response;
});
