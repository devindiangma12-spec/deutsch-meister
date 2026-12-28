import { NextResponse } from "next/server";
import { currentUserDb, createToken } from "@/lib/auth";

/**
 * Sliding session for the mobile app: exchange a still-valid Bearer
 * token (or cookie) for a fresh 30-day token. Verified against Mongo
 * so deleted users cannot refresh. App calls this on launch when the
 * stored token is near expiry; 401 means log in again.
 */
export async function POST() {
  const user = await currentUserDb();
  if (!user) return NextResponse.json({ error: "Session expired. Please log in again." }, { status: 401 });
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email, languageChoice: user.languageChoice }, ...createToken(user) });
}
