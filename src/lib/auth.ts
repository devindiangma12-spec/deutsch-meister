import crypto from "node:crypto";
import { cookies } from "next/headers";
import { connectDb, User } from "./db";
import { migrateLegacyChoice } from "./choice";

/**
 * Auth: email + password (scrypt hash) and a signed session cookie.
 * Cookie value = base64url(payload).base64url(HMAC-SHA256(payload, secret)).
 * No external auth service needed. Set SESSION_SECRET in production.
 */

const SECRET = process.env.SESSION_SECRET || "dev-only-insecure-secret-change-me";
const COOKIE = "dm_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(candidate, Buffer.from(hash, "hex"));
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", SECRET).update(payload).digest("base64url");
}

export async function createSession(userId: string) {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + MAX_AGE * 1000 }),
  ).toString("base64url");
  const jar = await cookies();
  jar.set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

/** Returns the logged-in user (without password hash) or null. */
export async function currentUser() {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig || sign(payload) !== sig) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!uid || exp < Date.now()) return null;
    await connectDb();
    const user = await User.findById(uid).select("-passwordHash").lean();
    if (!user) return null;
    // Legacy "both" accounts migrate once to their most recently used
    // language as the single main language (progress per language kept).
    let languageChoice = migrateLegacyChoice(user);
    if (user.languageChoice === "both" && languageChoice) {
      await User.updateOne({ _id: user._id }, { languageChoice, targetLang: languageChoice });
    }
    return { id: String(user._id), name: user.name, email: user.email, xp: user.xp, streak: user.streak,
      languageChoice };
  } catch {
    return null;
  }
}
