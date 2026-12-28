import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { connectDb, User, PasswordReset } from "@/lib/db";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";

// TEMPORARY one-time helper (2026-12-28): mint a password-reset link for the
// site owner only, while the email service key is being fixed. Gated by a
// random secret; only its SHA-256 hash lives here. Remove immediately after use.
const SECRET_HASH = "a4a4a460e8e38cc8687637d0e50d02c7143b71b7e7ba5f6a88c14ff5c56cb811";
const OWNER_EMAIL = "devindiangma12@gmail.com";

export async function POST(req: Request) {
  if (!rateLimit(`tmp-reset:${clientIp(req)}`, 3, 15 * 60_000)) return tooMany();
  const given = req.headers.get("x-tmp-secret") || "";
  const givenHash = crypto.createHash("sha256").update(given).digest();
  const wantHash = Buffer.from(SECRET_HASH, "hex");
  if (givenHash.length !== wantHash.length || !crypto.timingSafeEqual(givenHash, wantHash)) {
    return NextResponse.json({ error: "Not found." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  await connectDb();
  const user: any = await User.findOne({ email: OWNER_EMAIL }).select("_id email").lean();
  if (!user) return NextResponse.json({ error: "Owner account not found." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  const raw = crypto.randomBytes(32).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
  await PasswordReset.updateMany({ userId: user._id, usedAt: null }, { usedAt: new Date() });
  await PasswordReset.create({ userId: user._id, tokenHash, expiresAt: new Date(Date.now() + 60 * 60_000) });
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  return NextResponse.json(
    { resetLink: `${origin}/reset-password?token=${raw}`, expiresInMinutes: 60 },
    { headers: { "Cache-Control": "no-store" } },
  );
}
