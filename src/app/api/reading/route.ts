import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import reading from "@/data/reading.json";
import readingB1De from "@/data/reading-b1-de.json";
import readingB1Fr from "@/data/reading-b1-fr.json";
import readingB2De from "@/data/reading-b2-de.json";
import readingB2Fr from "@/data/reading-b2-fr.json";
import readingC1De from "@/data/reading-c1-de.json";
import readingC1Fr from "@/data/reading-c1-fr.json";
import readingC2De from "@/data/reading-c2-de.json";
import readingC2Fr from "@/data/reading-c2-fr.json";
import type { LangCode } from "@/lib/content";

/** GET /api/reading?lang=de&type=joke|story|fact&level=Pre-A1|A1|A2 — fun reading. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const url = new URL(req.url);
  const lang: LangCode = url.searchParams.get("lang") === "fr" ? "fr" : "de";
  const type = url.searchParams.get("type");
  const level = url.searchParams.get("level");
  const extra = lang === "de" ? [readingB1De, readingB2De, readingC1De, readingC2De] : [readingB1Fr, readingB2Fr, readingC1Fr, readingC2Fr];
  let items = [...(((reading as any)[lang] ?? []) as any[]), ...extra.flatMap((r: any) => (r[lang] ?? []) as any[])];
  if (type) items = items.filter((i) => i.type === type);
  if (level) items = items.filter((i) => i.level === level);
  return NextResponse.json({ lang, items }, { headers: { "Cache-Control": "private, max-age=3600" } });
}
