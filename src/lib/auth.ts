import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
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
 *
 * Mobile app (Flutter, 28 Dec 2026): the SAME signed token is also
 * returned by login/register and accepted as `Authorization: Bearer
 * <token>` on every API route — currentUser()/currentUserDb() check the
 * header first, then the cookie, so all existing routes work for the
 * app unchanged. The app stores the token in secure storage (Keychain /
 * Keystore), never plain preferences. POST /api/auth/refresh exchanges
 * a still-valid token for a fresh 30-day one (sliding session). Logout
 * on mobile = delete the stored token (stateless token, like cookie).
 */

// Fail closed: in production a missing SESSION_SECRET must never fall back
// to a known default (anyone could forge sessions). Dev-only fallback keeps
// local work running; production without the secret cannot sign or verify.
function sessionSecret(): string | null {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  return process.env.NODE_ENV === "production" ? null : "dev-only-insecure-secret-change-me";
}
const COOKIE = "dm_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  languageChoice: LanguageChoice | null;
  /** Only set by currentUserDb(); null from cookie claims (never trust stale XP). */
  xp: number | null;
  sessionVersion?: number;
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
  const secret = sessionSecret();
  if (!secret) throw new Error("SESSION_SECRET is not set in production");
  return crypto.createHmac("sha256", secret).update(payload).digest("base64url");
}

export function issueToken(claims: {
  uid: string; name: string; email: string; languageChoice: LanguageChoice | null; sv?: number;
}): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + MAX_AGE * 1000;
  const payload = Buffer.from(
    JSON.stringify({ ...claims, exp: expiresAt }),
  ).toString("base64url");
  return { token: `${payload}.${sign(payload)}`, expiresAt };
}

async function writeSession(claims: {
  uid: string; name: string; email: string; languageChoice: LanguageChoice | null; sv?: number;
}) {
  const { token } = issueToken(claims);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function createSession(user: {
  id: string; name: string; email: string; languageChoice: LanguageChoice | null; sessionVersion?: number;
}) {
  await writeSession({ uid: user.id, name: user.name, email: user.email, languageChoice: user.languageChoice, sv: user.sessionVersion ?? 0 });
}

/** Token for the mobile app: same claims/signature as the cookie. */
export function createToken(user: {
  id: string; name: string; email: string; languageChoice: LanguageChoice | null; sessionVersion?: number;
}) {
  return issueToken({ uid: user.id, name: user.name, email: user.email, languageChoice: user.languageChoice, sv: user.sessionVersion ?? 0 });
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
    // Carry sessionVersion: dropping it made password-reset invalidation
    // bypassable after a language change.
    sv: user.sessionVersion ?? 0,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

async function rawToken(): Promise<string | null> {
  // Mobile app first: Authorization: Bearer <token>. Web: cookie.
  try {
    const auth = (await headers()).get("authorization");
    if (auth?.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim() || null;
  } catch { /* no request headers in this context */ }
  const jar = await cookies();
  return jar.get(COOKIE)?.value ?? null;
}

async function parseCookie() {
  const raw = await rawToken();
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  let expected: string;
  try { expected = sign(payload); } catch { return null; }
  // Constant-time compare; lengths must match first.
  if (sig.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!claims?.uid || !claims?.exp || claims.exp < Date.now()) return null;
    return claims as { uid: string; name?: string; email?: string; languageChoice?: unknown; sv?: number };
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
  if (typeof claims.sv === "number") {
    try {
      await connectDb();
      const u: any = await User.findById(claims.uid).select("sessionVersion").lean();
      if (!u || (u.sessionVersion ?? 0) !== claims.sv) return null;
    } catch { return null; }
  } else {
    // Token without sessionVersion (pre-fix language-change cookie or legacy):
    // verify against DB and upgrade; never trust it on claims alone.
    return currentUserDb();
  }
  if (typeof claims.name === "string" && typeof claims.email === "string") {
    return {
      id: claims.uid,
      name: claims.name,
      email: claims.email,
      languageChoice: isLanguageChoice(claims.languageChoice) ? claims.languageChoice : null,
      xp: null,
      streak: null,
      sessionVersion: claims.sv,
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
    if (typeof claims.sv === "number" && (user.sessionVersion ?? 0) !== claims.sv) return null;
    if (typeof claims.sv !== "number" && (user.sessionVersion ?? 0) > 0) return null; // pre-fix token after a reset
    // Legacy "both" accounts migrate once to their most recently used
    // language as the single main language (progress per language kept).
    const languageChoice = migrateLegacyChoice(user);
    if (user.languageChoice === "both" && languageChoice) {
      await User.updateOne({ _id: user._id }, { languageChoice, targetLang: languageChoice });
    }
    const sessionUser: SessionUser & { sessionVersion: number } = {
      id: String(user._id), name: user.name, email: user.email,
      xp: user.xp ?? 0, streak: user.streak ?? 0, languageChoice,
      sessionVersion: user.sessionVersion ?? 0,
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
