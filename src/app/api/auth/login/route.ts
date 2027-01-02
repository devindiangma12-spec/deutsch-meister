import { NextResponse } from "next/server";
import { connectDb, User } from "@/lib/db";
import { verifyPassword, createSession, createToken } from "@/lib/auth";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";
import { migrateLegacyChoice } from "@/lib/choice";
import { isEmailVerified } from "@/lib/verify-email";

export async function POST(req: Request) {
  if (!rateLimit(`login:${clientIp(req)}`, 20, 15 * 60_000)) return tooMany();
  const body = await req.json().catch(() => ({}));
  const email = typeof body?.email === "string" ? body.email : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (email.length > 254 || password.length > 128) return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
  await connectDb();
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !verifyPassword(password ?? "", user.passwordHash)) {
    return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
  }
  if (!isEmailVerified(user)) {
    return NextResponse.json({ error: "Verify your email first: open the verification link we sent to your email, then log in.", needsVerification: true }, { status: 403 });
  }
  const sessionUser = { id: String(user._id), name: user.name, email: user.email, languageChoice: migrateLegacyChoice(user), sessionVersion: user.sessionVersion ?? 0 };
  await createSession(sessionUser);
  // token: mobile app stores it securely and sends Authorization: Bearer.
  return NextResponse.json({ ok: true, user: sessionUser, ...createToken(sessionUser) });
}
