import { NextResponse, type NextRequest } from "next/server";

/**
 * Landing page is pre-login only. This edge check (cookie presence +
 * unverified claims read for the redirect target only) keeps "/" a
 * static, CDN-cached page instead of a force-dynamic function that
 * cold-started with the whole content bundle (21s first hits,
 * 2026-12-28). Real auth is still enforced by every page/API.
 */
export function middleware(req: NextRequest) {
  const cookie = req.cookies.get("dm_session")?.value;
  if (!cookie) return NextResponse.next();
  let dest = "/dashboard";
  try {
    const payload = cookie.split(".")[0];
    const claims = JSON.parse(
      Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString(),
    );
    if (!claims.languageChoice) dest = "/choose-language";
  } catch { /* malformed cookie: dashboard/auth will sort it out */ }
  return NextResponse.redirect(new URL(dest, req.url));
}

export const config = { matcher: ["/"] };
