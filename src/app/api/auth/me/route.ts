import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin-email";

export async function GET() {
  const user = await currentUser();
  // Additive: isAdmin only controls whether the menu shows the Admin
  // link. /admin and /api/admin/users re-check on the server.
  return NextResponse.json({
    user: user ? { ...user, isAdmin: isAdminEmail(user.email) } : null,
  });
}
