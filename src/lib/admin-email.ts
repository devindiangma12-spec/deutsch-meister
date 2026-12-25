/**
 * Who the admin is (Dev, 2026-12-25). Kept in its own tiny module so
 * /api/auth/me (hit on every page for the menu) does not pull in the
 * database/content graph. ADMIN_EMAIL env overrides; the fallback is
 * Dev's account email. It is an identifier, not a secret — admin access
 * still requires logging in as that account, and /admin +
 * /api/admin/users re-check it on the server (lib/admin.ts).
 */
export const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || "devindiangma12@gmail.com"
).toLowerCase();

export function isAdminEmail(email?: string | null): boolean {
  return !!email && email.toLowerCase() === ADMIN_EMAIL;
}
