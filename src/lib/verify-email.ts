import crypto from "node:crypto";
import { EmailVerification } from "@/lib/db";
import { sendMail } from "@/lib/mailer";

/** Grandfathered: only accounts explicitly created unverified (false) are blocked. */
export const isEmailVerified = (user: any) => user?.emailVerified !== false;

// Basic disposable-domain block; the emailed link is the real guarantee.
const DISPOSABLE = new Set(["mailinator.com","tempmail.com","temp-mail.org","guerrillamail.com","10minutemail.com","yopmail.com","throwawaymail.com","getnada.com","sharklasers.com","dispostable.com","fakeinbox.com","maildrop.cc"]);
export const isDisposableEmail = (email: string) => DISPOSABLE.has(email.split("@")[1]?.toLowerCase() || "");

/** Issue a fresh 24h single-use verification link (hashed at rest) and email it. */
export async function issueVerification(user: any, origin: string): Promise<boolean> {
  const raw = crypto.randomBytes(32).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
  await EmailVerification.updateMany({ userId: user._id, usedAt: null }, { usedAt: new Date() });
  await EmailVerification.create({ userId: user._id, tokenHash, expiresAt: new Date(Date.now() + 24 * 60 * 60_000) });
  return sendMail(user.email, "Verify your DeuFra email",
    `Hi ${user.name || "there"},\n\nWelcome to DeuFra! Open this link within 24 hours to verify your email and activate your account:\n\n${origin}/verify-email?token=${raw}\n\nIf you did not create a DeuFra account, ignore this email.\n\nDeuFra`);
}
