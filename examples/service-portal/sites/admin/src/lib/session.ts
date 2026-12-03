import type { SiteUserRecord } from "./astro-locals.ts";

// The managed Site gateway drops visitor-sent copies of its identity headers, so these locals come only from it.
export const verifiedUser = ({ authConfig, siteUser }: App.Locals): SiteUserRecord | undefined =>
  authConfig && siteUser && siteUser.authProfileId === authConfig.authProfileId ? siteUser : undefined;

// Staff are admins on the admin Site's own Auth Profile; members can sign in but cannot see or change the queue.
export const staffUser = (locals: App.Locals) => {
  const user = verifiedUser(locals);
  return user?.role === "admin" ? user : undefined;
};
