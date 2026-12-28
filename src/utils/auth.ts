import { AccessTokenClaims, type Role } from "@/types/auth";

// Signing in and out is the same in every application
export { normalizeTheme, returnPath, loginHref } from "@bloomper/fgv-web-ui/shell/auth";

export const CLIENT_ID = "fgv-spexipedia";

export const hasAccess = (roles: Role[]) => roles.includes("USER");
/** Authors write the texts and images of spex pages and publish articles; editors and admins can too. */
export const isAuthor = (roles: Role[]) =>
  hasAccess(roles) && (roles.includes("AUTHOR") || roles.includes("EDITOR") || roles.includes("ADMIN"));
/** Editors keep base data and the structured parts of spex pages; admins can do everything editors can. */
export const isEditor = (roles: Role[]) => hasAccess(roles) && (roles.includes("EDITOR") || roles.includes("ADMIN"));
export const isAdmin = (roles: Role[]) => hasAccess(roles) && roles.includes("ADMIN");

function normalizeRole(value: string): Role | null {
  const v = value.trim().toUpperCase();
  if (v === "USER" || v === "AUTHOR" || v === "EDITOR" || v === "ADMIN") {
    return v;
  }
  return null;
}

/**
 * Roles from the `fgv-spexipedia` client roles in the access token. They only decide which pages to show; the server
 * enforces every rule.
 */
export function extractRolesFromClaims(claims: AccessTokenClaims): Role[] {
  const rawRoles = claims.resource_access?.[CLIENT_ID]?.roles ?? [];
  const roles = rawRoles.map(normalizeRole).filter((r): r is Role => r !== null);

  return Array.from(new Set(roles));
}
