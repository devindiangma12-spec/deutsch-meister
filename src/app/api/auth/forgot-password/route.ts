import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { connectDb, User, PasswordReset } from "@/lib/db";
import { rateLimit, clientIp, tooMany } from "@/lib/ratelimit";
import { sendMail } from "@/lib/mailer";

/**
 * Forgot password: always the same generic answer (never reveals
 * whether the email has an account). Raw token goes only into the
 * email link; Mongo stores its sha256 hash, 1-hour expiry, single use.
 */
export async function POST(req: Request) {
  if (!rateLimit(`forgot:${clientIp(req)}`, 5, 15 * 60_000)) return tooMany();
  const body = await req.json().catch(() => ({}));
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const generic = NextResponse.json({ ok: true, message: "If that email has a DeuFra account, a reset link is on its way. It works for 1 hour." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return generic;
  if (!rateLimit(`forgot-mail:${email}`, 3, 60 * 60_000)) {
    console.error("[forgot-password] per-email rate limit hit — no email sent");
    return generic;
  }
  try {
    await connectDb();
    const user: any = await User.findOne({ email }).select("_id email name").lean();
    console.log(`[forgot-password] user found: ${!!user}`);
    if (user) {
      const raw = crypto.randomBytes(32).toString("base64url");
      const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
      await PasswordReset.updateMany({ userId: user._id, usedAt: null }, { usedAt: new Date() });
      await PasswordReset.create({ userId: user._id, tokenHash, expiresAt: new Date(Date.now() + 60 * 60_000) });
      const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
      const sent = await sendMail(user.email, "Reset your DeuFra password",
        `Hi ${user.name || "there"},\n\nSomeone asked to reset the password for your DeuFra account. Open this link within 1 hour to set a new password:\n\n${origin}/reset-password?token=${raw}\n\nIf this was not you, ignore this email — your password stays the same.\n\nDeuFra`);
      console.log(`[forgot-password] sendMail result: ${sent}`);
    }
  } catch (err) {
    console.error(`[forgot-password] failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  return generic;
}
