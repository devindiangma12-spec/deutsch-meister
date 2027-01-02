import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { connectDb, User, PasswordReset } from "@/lib/db";
import { hashPassword, destroySession } from "@/lib/auth";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";

/** Set a new password from an emailed token: single-use, 1-hour expiry,
 *  sessionVersion bump kills every old cookie/app token. */
export async function POST(req: Request) {
  if (!rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60_000)) return tooMany();
  const body = await req.json().catch(() => ({}));
  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (password.length < 8 || password.length > 128) return NextResponse.json({ error: "Password must be 8-128 characters." }, { status: 400 });
  if (!token) return NextResponse.json({ error: "This reset link is not valid. Ask for a new one." }, { status: 400 });
  await connectDb();
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const rec: any = await PasswordReset.findOne({ tokenHash, usedAt: null });
  if (!rec || rec.expiresAt < new Date()) {
    return NextResponse.json({ error: "This reset link has expired or was already used. Ask for a new one." }, { status: 400 });
  }
  rec.usedAt = new Date();
  await rec.save();
  await User.updateOne({ _id: rec.userId }, { passwordHash: hashPassword(password), $inc: { sessionVersion: 1 } });
  try { await destroySession(); } catch { /* no cookie in this context */ }
  return NextResponse.json({ ok: true, message: "Password changed. Log in with your new password." });
}
