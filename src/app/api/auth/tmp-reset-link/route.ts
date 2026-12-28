import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { connectDb, User, PasswordReset } from "@/lib/db";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";

// TEMPORARY one-time helper for the site owner only. Remove after use.
const SECRET_HASH = "cc5da4ddd84a3f1316a84828e126a33621cf62fc0a1c45f2d8eb7e4dc1801df9";
const OWNER_EMAIL = "devindiangma12@gmail.com";

export async function POST(req: Request) {
  if (!rateLimit(`tmp-reset:${clientIp(req)}`, 3, 15 * 60_000)) return tooMany();
  const body = await req.json().catch(() => ({}));
  const given = typeof body?.secret === "string" ? body.secret : "";
  const givenHash = crypto.createHash("sha256").update(given).digest();
  const expected = Buffer.from(SECRET_HASH, "hex");
  if (givenHash.length !== expected.length || !crypto.timingSafeEqual(givenHash, expected)) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  await connectDb();
  const user: any = await User.findOne({ email: OWNER_EMAIL }).select("_id email").lean();
  if (!user) return NextResponse.json({ ok: false, error: "no user" }, { status: 404 });
  const raw = crypto.randomBytes(32).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
  await PasswordReset.updateMany({ userId: user._id, usedAt: null }, { usedAt: new Date() });
  const expiresAt = new Date(Date.now() + 60 * 60_000);
  await PasswordReset.create({ userId: user._id, tokenHash, expiresAt });
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  return NextResponse.json({ ok: true, link: `${origin}/reset-password?token=${raw}`, expiresAt: expiresAt.toISOString() });
}
