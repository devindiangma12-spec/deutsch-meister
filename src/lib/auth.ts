import crypto from "node:crypto";
import { cookies } from "next/headers";
import { connectDb, User } from "./db";
import { migrateLegacyChoice, isLanguageChoice, type LanguageChoice } from "./choice";

/**
 * Auth: email + password (scrypt hash) and a signed session cookie.
 * Cookie value = base64url(payload).base64url(HMAC-SHA256(payload, secret)).
 * Payload claims: uid, name, email, languageChoice, exp — so currentUser()
 * needs no Mongo query on every API call (that was a per-request DB hit,
 * repeated by Nav + page). XP/streak are NOT in the cookie: they change
 * constantly and dashboard/progress read them from their own queries.
 * Claims are re-issued whenever name/language changes (see
 * refreshSessionClaims), so they never go stale through the app itself.
 * Sensitive actions (admin, profile/language change) use currentUserDb(),
 * which still verifies the user exists in Mongo. No external auth service
 * needed. Set SESSION_SECRET in production.
 */

const SECRET = process.env.SESSION_SECRET || "dev-only-insecure-secret-change-me";
const COOKIE = "dm_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  languageChoice: LanguageChoice | null;
  /** Only set by currentUserDb(); null from cookie claims (never trust stale XP). */
  xp: number | null;
  streak: number | null;
};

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

async function writeSession(claims: {
  uid: string; name: string; email: string; languageChoice: LanguageChoice | null;
}) {
  const payload = Buffer.from(
    JSON.stringify({ ...claims, exp: Date.now() + MAX_AGE * 1000 }),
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

export async function createSession(user: {
  id: string; name: string; email: string; languageChoice: LanguageChoice | null;
}) {
  await writeSession({ uid: user.id, name: user.name, email: user.email, languageChoice: user.languageChoice });
}

/**
 * Re-issue the cookie after a profile change so claims stay fresh.
 * Call in the same request that updates name/languageChoice in Mongo.
 */
export async function refreshSessionClaims(user: SessionUser, patch: Partial<Pick<SessionUser, "name" | "email" | "languageChoice">>) {
  await writeSession({
    uid: user.id,
    name: patch.name ?? user.name,
    email: patch.email ?? user.email,
    languageChoice: patch.languageChoice !== undefined ? patch.languageChoice : user.languageChoice,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

async function parseCookie() {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  // Constant-time compare; lengths must match first.
  if (sig.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!claims?.uid || !claims?.exp || claims.exp < Date.now()) return null;
    return claims as { uid: string; name?: string; email?: string; languageChoice?: unknown };
  } catch {
    return null;
  }
}

/**
 * Logged-in user from signed cookie claims — no DB query.
 * Legacy uid-only cookies fall back to one DB lookup, migrate legacy
 * "both" language, and upgrade the cookie so later calls skip Mongo.
 */
export async function currentUser(): Promise<SessionUser | null> {
  const claims = await parseCookie();
  if (!claims) return null;
  if (typeof claims.name === "string" && typeof claims.email === "string") {
    return {
      id: claims.uid,
      name: claims.name,
      email: claims.email,
      languageChoice: isLanguageChoice(claims.languageChoice) ? claims.languageChoice : null,
      xp: null,
      streak: null,
    };
  }
  return currentUserDb(); // legacy cookie: DB once + upgrade inside
}

/**
 * Logged-in user verified against Mongo (fresh xp/streak, deleted users
 * rejected). Use for sensitive actions: admin, profile/language change,
 * password/delete if added. Also upgrades the cookie claims.
 */
export async function currentUserDb(): Promise<SessionUser | null> {
  const claims = await parseCookie();
  if (!claims) return null;
  try {
    await connectDb();
    const user: any = await User.findById(claims.uid).select("-passwordHash").lean();
    if (!user) return null;
    // Legacy "both" accounts migrate once to their most recently used
    // language as the single main language (progress per language kept).
    const languageChoice = migrateLegacyChoice(user);
    if (user.languageChoice === "both" && languageChoice) {
      await User.updateOne({ _id: user._id }, { languageChoice, targetLang: languageChoice });
    }
    const sessionUser: SessionUser = {
      id: String(user._id), name: user.name, email: user.email,
      xp: user.xp ?? 0, streak: user.streak ?? 0, languageChoice,
    };
    // Upgrade/refresh claims so plain currentUser() skips Mongo next time.
    // Cookie writes can throw in Server Component render — ignore there;
    // the next API-route call will upgrade it.
    try { await createSession(sessionUser); } catch { /* read-only context */ }
    return sessionUser;
  } catch {
    return null;
  }
}
