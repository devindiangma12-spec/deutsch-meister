import { NextResponse } from "next/server";
import { translate, type Lang } from "@/lib/translate";

const LANGS = ["de", "fr", "en"];

/** POST { text, from, to } — public, no login needed. */
export async function POST(req: Request) {
  const { text, from, to } = await req.json().catch(() => ({}));
  if (!text?.trim() || !LANGS.includes(from) || !LANGS.includes(to)) {
    return NextResponse.json({ error: "Provide text, from and to (de/fr/en)." }, { status: 400 });
  }
  const result = await translate(String(text).slice(0, 500), from as Lang, to as Lang);
  return NextResponse.json(result);
}
