import { NextResponse } from "next/server";
import { connectDb, User } from "@/lib/db";
import { hashPassword, createSession } from "@/lib/auth";

export async function POST(req: Request) {
  const { name, email, password } = await req.json().catch(() => ({}));
  if (!name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? "") || (password ?? "").length < 8) {
    return NextResponse.json({ error: "Name, a valid email and a password of 8+ characters are required." }, { status: 400 });
  }
  await connectDb();
  if (await User.findOne({ email: email.toLowerCase() })) {
    return NextResponse.json({ error: "Account already exists. Please log in." }, { status: 409 });
  }
  const user = await User.create({ name: name.trim(), email: email.toLowerCase(), passwordHash: hashPassword(password) });
  await createSession({ id: String(user._id), name: user.name, email: user.email, languageChoice: null });
  // languageChoice starts null → the app asks for the one main language next.
  return NextResponse.json({ ok: true, user: { id: String(user._id), name: user.name, email: user.email, languageChoice: null } });
}
