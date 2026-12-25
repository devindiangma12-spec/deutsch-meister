import { NextResponse } from "next/server";
import { translate, type Lang } from "@/lib/translate";

const LANGS = ["de", "fr", "en"];

// The translator is public (no login), but each AI call costs provider
// quota — simple per-IP limit for the AI part only. The dictionary part
// always answers, even when the AI limit is hit. No XP is ever awarded here.
const AI_LIMIT_PER_HOUR = 30;
const hits = new Map<string, number[]>();
function aiRateLimited(ip: string) {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  if (arr.length >= AI_LIMIT_PER_HOUR) { hits.set(ip, arr); return true; }
  arr.push(now); hits.set(ip, arr); return false;
}

/**
 * POST { text, from, to } — public, no login needed.
 * → { translation, matched, note, alternatives,      // dictionary result
 *     ai: { translation, available, note } }          // AI full-sentence
 */
export async function POST(req: Request) {
  const { text, from, to } = await req.json().catch(() => ({}));
  if (!text?.trim() || !LANGS.includes(from) || !LANGS.includes(to)) {
    return NextResponse.json({ error: "Provide text, from and to (de/fr/en)." }, { status: 400 });
  }
  const ip = (req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const limited = aiRateLimited(ip);
  const result = await translate(String(text).slice(0, 500), from as Lang, to as Lang, {
    allowAi: !limited,
    aiBlockedNote: "AI translation limit reached for this hour. The dictionary result still works.",
  });
  return NextResponse.json(result);
}
