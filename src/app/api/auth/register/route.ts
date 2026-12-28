import { NextResponse } from "next/server";
import { connectDb, User } from "@/lib/db";
import { hashPassword, createSession, createToken } from "@/lib/auth";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";

export async function POST(req: Request) {
  if (!rateLimit(`register:${clientIp(req)}`, 10, 60 * 60_000)) return tooMany();
  const body = await req.json().catch(() => ({}));
  const name = typeof body?.name === "string" ? body.name : "";
  const email = typeof body?.email === "string" ? body.email : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    return NextResponse.json({ error: "Name, a valid email and a password of 8+ characters are required." }, { status: 400 });
  }
  await connectDb();
  if (await User.findOne({ email: email.toLowerCase() })) {
    return NextResponse.json({ error: "Account already exists. Please log in." }, { status: 409 });
  }
  const user = await User.create({ name: name.trim(), email: email.toLowerCase(), passwordHash: hashPassword(password) });
  const sessionUser = { id: String(user._id), name: user.name, email: user.email, languageChoice: null };
  await createSession(sessionUser);
  // languageChoice starts null → the app asks for the one main language next.
  return NextResponse.json({ ok: true, user: sessionUser, ...createToken(sessionUser) });
}
