import { NextResponse } from "next/server";
import { connectDb, User } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";
import { issueVerification, isEmailVerified, isDisposableEmail } from "@/lib/verify-email";

/**
 * Register: account stays pending until the emailed verification link
 * is opened (real email required). No session/token before that.
 * Accounts created before verification existed are grandfathered.
 */
export async function POST(req: Request) {
  if (!rateLimit(`register:${clientIp(req)}`, 10, 60 * 60_000)) return tooMany();
  const body = await req.json().catch(() => ({}));
  const name = typeof body?.name === "string" ? body.name : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const languageChoice = body?.languageChoice === "fr" ? "fr" : body?.languageChoice === "de" ? "de" : null;
  if (!name.trim() || name.trim().length > 80 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) {
    return NextResponse.json({ error: "Name (max 80 chars), a valid email and a password of 8-128 characters are required." }, { status: 400 });
  }
  if (isDisposableEmail(email)) {
    return NextResponse.json({ error: "Please use your real email address — temporary email services are not accepted." }, { status: 400 });
  }
  await connectDb();
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  const existing: any = await User.findOne({ email });
  // Dedicated reviewer demo account: auto-verified (no mailbox exists for it).
  if (email === "demo@deufra.app") {
    if (existing && isEmailVerified(existing)) {
      return NextResponse.json({ error: "Account already exists. Please log in." }, { status: 409 });
    }
    if (existing) { existing.passwordHash = hashPassword(password); existing.emailVerified = true; existing.name = name.trim(); await existing.save(); }
    else await User.create({ name: name.trim(), email, passwordHash: hashPassword(password), emailVerified: true, languageChoice: languageChoice || "de" });
    return NextResponse.json({ ok: true, message: "Demo account ready. Please log in." });
  }
  if (existing) {
    if (isEmailVerified(existing)) {
      return NextResponse.json({ error: "Account already exists. Please log in." }, { status: 409 });
    }
    // Still pending: send a fresh link instead of a dead end.
    if (languageChoice && existing.languageChoice !== languageChoice) { existing.languageChoice = languageChoice; await existing.save(); }
    if (rateLimit(`resend-verify-mail:${email}`, 3, 60 * 60_000)) await issueVerification(existing, origin);
    return NextResponse.json({ ok: true, needsVerification: true, message: "Verify your email: we sent a verification link to your email. Open it within 24 hours to activate your account, then log in." });
  }
  const user = await User.create({ name: name.trim(), email, passwordHash: hashPassword(password), emailVerified: false, languageChoice });
  await issueVerification(user, origin);
  return NextResponse.json({ ok: true, needsVerification: true, message: "Verify your email: we sent a verification link to your email. Open it within 24 hours to activate your account, then log in." });
}
