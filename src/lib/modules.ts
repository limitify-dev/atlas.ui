/**
 * Per-tenant platform-module entitlements (Academics / Finance / Attendance).
 *
 * The API reports `user.enabledModules`. Access is **fail-open**: if the field
 * is missing (older token, API didn't send it) every module is treated as
 * enabled, so nothing disappears unexpectedly.
 */

import type { AuthUser, GatedModule } from "@/types/auth";

export const GATED_MODULES: GatedModule[] = [
  "academics",
  "finance",
  "attendance",
  "connect",
];

/** Is a given platform module available to this user's tenant? Fail-open. */
export function hasModule(
  user: Pick<AuthUser, "enabledModules"> | null | undefined,
  moduleKey: GatedModule,
): boolean {
  const list = user?.enabledModules;
  if (!list || list.length === 0) return true;
  return list.includes(moduleKey);
}

/** Does the tenant have at least one of the given modules? Fail-open. */
export function hasAnyModule(
  user: Pick<AuthUser, "enabledModules"> | null | undefined,
  moduleKeys: GatedModule[],
): boolean {
  const list = user?.enabledModules;
  if (!list || list.length === 0) return true;
  return moduleKeys.some((k) => list.includes(k));
}

/** Which gated module (if any) owns a given admin route. */
export function moduleForPath(pathname: string): GatedModule | null {
  if (pathname.startsWith("/academics")) return "academics";
  if (pathname.startsWith("/finance")) return "finance";
  if (pathname.startsWith("/attendance")) return "attendance";
  if (pathname.startsWith("/messages")) return "connect";
  return null;
}
