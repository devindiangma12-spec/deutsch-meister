import { NextResponse } from "next/server";
import { connectDb, User } from "@/lib/db";
import { verifyPassword, createSession } from "@/lib/auth";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";
import { migrateLegacyChoice } from "@/lib/choice";

export async function POST(req: Request) {
  if (!rateLimit(`login:${clientIp(req)}`, 20, 15 * 60_000)) return tooMany();
  const body = await req.json().catch(() => ({}));
  const email = typeof body?.email === "string" ? body.email : "";
  const password = typeof body?.password === "string" ? body.password : "";
  await connectDb();
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !verifyPassword(password ?? "", user.passwordHash)) {
    return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
  }
  await createSession({ id: String(user._id), name: user.name, email: user.email, languageChoice: migrateLegacyChoice(user) });
  return NextResponse.json({ ok: true, user: { id: String(user._id), name: user.name, email: user.email,
    languageChoice: migrateLegacyChoice(user) } });
}
