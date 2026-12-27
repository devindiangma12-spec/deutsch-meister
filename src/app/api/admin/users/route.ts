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
export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Forbidden. Admin access only." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }
  const data = await adminData();
  const url = new URL(req.url);
  const limit = Math.min(500, Math.max(1, Number(url.searchParams.get("limit")) || 200));
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const total = data.users.length;
  const users = data.users.slice((page - 1) * limit, page * limit);
  return NextResponse.json(
    { ...data, users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
    { headers: { "Cache-Control": "no-store" } },
  );
}
