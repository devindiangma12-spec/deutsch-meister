import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { connectDb, User, EmailVerification } from "@/lib/db";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";

export async function POST(req: Request) {
  if (!rateLimit(`verify:${clientIp(req)}`, 20, 15 * 60_000)) return tooMany();
  const body = await req.json().catch(() => ({}));
  const token = typeof body?.token === "string" ? body.token : "";
  if (!token) return NextResponse.json({ error: "This verification link is not valid." }, { status: 400 });
  await connectDb();
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const rec: any = await EmailVerification.findOne({ tokenHash });
  if (!rec || rec.usedAt || rec.expiresAt < new Date()) {
    return NextResponse.json({ error: "This verification link has expired or was already used. Log in and tap resend to get a new one." }, { status: 400 });
  }
  rec.usedAt = new Date(); await rec.save();
  await User.updateOne({ _id: rec.userId }, { emailVerified: true });
  return NextResponse.json({ ok: true, message: "Email verified. Your account is active — please log in." });
}
