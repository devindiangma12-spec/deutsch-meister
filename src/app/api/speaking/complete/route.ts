import { NextResponse } from "next/server";
import { awardXp } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import type { LangCode } from "@/lib/content";

/** POST { lang, scenario } — speaking-practice completion (+15 XP on that
 *  language only). The tutor itself is rule-based (see /learn/speaking). */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const { lang: raw } = await req.json().catch(() => ({}));
  const lang: LangCode = raw === "fr" ? "fr" : "de";
  await awardXp(user.id, 15, lang);
  return NextResponse.json({ ok: true, xpAwarded: 15, language: lang });
}
