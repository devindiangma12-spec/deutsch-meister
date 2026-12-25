import { NextResponse } from "next/server";
import { buildMock, type MockLevel } from "@/lib/mocks";
import type { LangCode } from "@/lib/content";

/**
 * GET /api/mock?lang=de|fr&level=A1|A2&seed=1
 * One full timed practice paper (non-official Goethe/DELF style),
 * generated from existing A1/A2 content. Same seed = same paper;
 * seed+1 = a fresh paper. No user data, so guests can practise too.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const lang: LangCode = url.searchParams.get("lang") === "fr" ? "fr" : "de";
  const lv = url.searchParams.get("level");
  const level: MockLevel = (["A1","A2","B1","B2","C1","C2"].includes(lv ?? "") ? lv : "A1") as MockLevel;
  const rawSeed = Number(url.searchParams.get("seed") ?? 1);
  const seed = Number.isFinite(rawSeed) ? Math.min(999999, Math.max(1, Math.floor(rawSeed))) : 1;
  return NextResponse.json({ paper: buildMock(lang, level, seed) });
}
