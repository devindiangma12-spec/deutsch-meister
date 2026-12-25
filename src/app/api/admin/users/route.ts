import { NextResponse } from "next/server";
import { requireAdmin, adminData } from "@/lib/admin";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/users — admin ONLY (Dev, 2026-12-25).
 * Server-enforced: the session's account email must be the admin email
 * (ADMIN_EMAIL env, fallback in lib/admin.ts). Guests and normal users
 * get 403 and no data. The payload never contains password hashes or
 * session data (explicit field selection in adminData()).
 */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Forbidden. Admin access only." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }
  const data = await adminData();
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
