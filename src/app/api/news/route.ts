import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getNews } from "@/lib/news";
import type { LangCode } from "@/lib/content";

/** GET /api/news?lang=de|fr — daily live news feed (RSS, hourly cache). */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const lang: LangCode = new URL(req.url).searchParams.get("lang") === "fr" ? "fr" : "de";
  return NextResponse.json(await getNews(lang), { headers: { "Cache-Control": "private, max-age=900" } });
}
