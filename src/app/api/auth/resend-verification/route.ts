import { NextResponse } from "next/server";
import { connectDb, User } from "@/lib/db";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";
import { issueVerification, isEmailVerified } from "@/lib/verify-email";

/** Generic answer always; only unverified accounts actually get a new link. */
export async function POST(req: Request) {
  if (!rateLimit(`resend-verify:${clientIp(req)}`, 5, 15 * 60_000)) return tooMany();
  const body = await req.json().catch(() => ({}));
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const generic = NextResponse.json({ ok: true, message: "If that email is waiting for verification, a new link is on its way. It works for 24 hours." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return generic;
  if (!rateLimit(`resend-verify-mail:${email}`, 3, 60 * 60_000)) return generic;
  try {
    await connectDb();
    const user: any = await User.findOne({ email });
    if (user && !isEmailVerified(user)) {
      const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
      await issueVerification(user, origin);
    }
  } catch { /* generic either way */ }
  return generic;
}
