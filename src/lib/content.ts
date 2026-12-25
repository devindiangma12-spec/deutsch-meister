import germanVocab from "@/data/german-vocabulary.json";
import germanA1Extra from "@/data/german-vocabulary-a1-extra.json";
import germanA2Extra from "@/data/german-vocabulary-a2-extra.json";
import frenchVocab from "@/data/french-vocabulary.json";
import frenchExtra from "@/data/french-vocabulary-a1-extra.json";
import frenchA2Extra from "@/data/french-vocabulary-a2-extra.json";
import chunksData from "@/data/chunks.json";
import chunksA2Data from "@/data/chunks-a2.json";
import curriculum from "@/data/curriculum-a1.json";
import curriculumA2De from "@/data/curriculum-a2-de.json";
import curriculumA2Fr from "@/data/curriculum-a2-fr.json";
import germanPlurals from "@/data/german-plurals.json";

/**
 * Versioned content served from data files (not DB seed), so production
 * always matches the deployed code. Progress in MongoDB is keyed by slug.
 * Dual-track model: every item can carry book form + native spoken form +
 * register + examSafe (research §17).
 */
export type LangCode = "de" | "fr";
export type Card = {
  slug: string; language: LangCode; word: string; spoken: string; english: string;
  example: string; level: string; theme: string; register: string; examSafe: boolean; kind: "word" | "chunk";
  /** German nouns only: plural with article ("die Hunde"), or "—" = no plural in normal use. */
  plural?: string;
};

function normVocab(rows: any[], lang: LangCode, key: string): Card[] {
  return rows.map((v) => ({
    slug: `${lang}:${v.id}`, language: lang, word: v[key], spoken: v.spoken ?? v[key],
    english: v.english, example: v.example ?? "", level: v.level ?? "A1", theme: v.theme ?? "General",
    register: v.register ?? "neutral", examSafe: v.examSafe ?? true, kind: "word" as const,
    plural: lang === "de" ? (germanPlurals as Record<string, string>)[v[key]] : undefined,
  }));
}

const chunkCards: Card[] = (["de", "fr"] as LangCode[]).flatMap((lang) =>
  [...((chunksData as any)[lang] ?? []), ...((chunksA2Data as any)[lang] ?? [])].map((c: any) => ({
    slug: `${lang}:chunk:${c.id}`, language: lang, word: c.book, spoken: c.spoken ?? c.book,
    english: c.english, example: "", level: c.level ?? "A1", theme: c.theme ?? "Real life",
    register: c.register ?? "neutral", examSafe: c.examSafe ?? true, kind: "chunk" as const,
  })),
);

export const ALL_CARDS: Card[] = [
  ...normVocab(germanVocab as any[], "de", "german"),
  ...normVocab(germanA1Extra as any[], "de", "german"),
  ...normVocab(germanA2Extra as any[], "de", "german"),
  ...normVocab(frenchVocab as any[], "fr", "french"),
  ...normVocab(frenchExtra as any[], "fr", "french"),
  ...normVocab(frenchA2Extra as any[], "fr", "french"),
  ...chunkCards,
];
export const cardsFor = (lang: LangCode) => ALL_CARDS.filter((c) => c.language === lang);
export const cardBySlug = (slug: string) => ALL_CARDS.find((c) => c.slug === slug);

/** A1 units (1–8) + A2 units (9–16) in one locked serial path per language.
 *  B1/B2 units are in preparation and slot in after unit 16. */
export const CURRICULUM: any = {
  de: { preA1: (curriculum as any).de.preA1, units: [...(curriculum as any).de.units, ...(curriculumA2De as any[])] },
  fr: { preA1: (curriculum as any).fr.preA1, units: [...(curriculum as any).fr.units, ...(curriculumA2Fr as any[])] },
};
export function curriculumFor(lang: LangCode) {
  return CURRICULUM[lang] ?? { preA1: [], units: [] };
}
/** Flatten units into serial lessons: each unit = 6 lesson roles (L1-L6). */
export function serialLessons(lang: LangCode) {
  const { preA1, units } = curriculumFor(lang);
  const lessons: any[] = (preA1 ?? []).map((l: any, i: number) => ({
    slug: `${lang}:pre:${l.slug}`, language: lang, level: "Pre-A1", unit: "Pre-A1 · Start here",
    order: i, role: "On-ramp", title: l.title, canDo: "Sounds, letters and how this course works — before Lesson 1.",
    body: l.body, examples: l.examples ?? [], practice: l.practice ?? [], kind: "pre",
  }));
  (units ?? []).forEach((u: any, ui: number) => {
    const roles = [
      ["Dialogue + new words", u.dialogue, u.canDo],
      ["Grammar in plain English", null, u.grammar?.title],
      ["Listening + reading", u.dialogue, "Understand the unit dialogue at natural speed, then read it."],
      ["More words + grammar practice", null, u.grammar?.title],
      ["Speaking + writing mission", null, u.mission],
      ["Review, quiz + mistake clinic", null, "Check the whole unit and repair your mistakes."],
    ];
    roles.forEach(([role, , sub]: any, ri: number) => {
      lessons.push({
        slug: `${lang}:u${ui + 1}:l${ri + 1}`, language: lang, level: u.level ?? "A1",
        unit: `Unit ${ui + 1} · ${u.title}`, order: 100 + ui * 6 + ri, role,
        title: `${u.title} — ${role}`, canDo: u.canDo, story: u.story, mission: u.mission,
        grammar: u.grammar, dialogue: u.dialogue, exercises: u.exercises ?? [],
        vocabThemes: u.vocabThemes ?? [], subtitle: sub, kind: "unit", unitSlug: u.slug,
      });
    });
  });
  return lessons;
}
export function contentCounts() {
  const by = (lang: LangCode) => {
    const cards = cardsFor(lang);
    const levels: Record<string, number> = {};
    cards.forEach((c) => (levels[c.level] = (levels[c.level] ?? 0) + 1));
    return { cards: cards.length, words: cards.filter((c) => c.kind === "word").length,
      chunks: cards.filter((c) => c.kind === "chunk").length, levels,
      lessons: serialLessons(lang).length,
      units: (curriculumFor(lang).units ?? []).length,
      preA1: (curriculumFor(lang).preA1 ?? []).length };
  };
  return { de: by("de"), fr: by("fr") };
}

/**
 * Serial gating for flashcards + quiz (Dev, 2026-12-25): only material
 * from lessons already reached in the ONE main language. A brand-new
 * learner (no lesson finished yet) gets nothing — "Finish your first
 * lesson first" — never A2 words they have not been taught.
 * The unlocked share follows the same serial rule as lesson activities:
 * Pre-A1 = first 60 A1 words; A1 unit k = first (k+1)/8 of A1;
 * A2 unit k = all A1 + first (k-7)/8 of A2. B1+ cards never unlock
 * until B1 lessons exist. Chunks unlock by the same share.
 */
export function reachedPool(lang: LangCode, doneSlugs: Set<string>) {
  const lessons = serialLessons(lang);
  let contiguous = 0;
  while (contiguous < lessons.length && doneSlugs.has(lessons[contiguous].slug)) contiguous++;
  const locked = contiguous === 0;
  const next = lessons[contiguous] ?? null;
  const unitIdx = !next ? 15 : next.kind === "pre" ? -1
    : Number(String(next.slug).match(/:u(\d+):/)?.[1] ?? 1) - 1;
  const share = <T,>(a1: T[], a2: T[]): T[] => {
    if (locked) return [];
    if (unitIdx < 0) return a1.slice(0, 60);
    if (unitIdx < 8) return a1.slice(0, Math.max(40, Math.ceil((a1.length * (unitIdx + 1)) / 8)));
    return [...a1, ...a2.slice(0, Math.ceil((a2.length * (unitIdx - 7)) / 8))];
  };
  const cards = cardsFor(lang);
  const words = share(
    cards.filter((c) => c.kind === "word" && c.level === "A1"),
    cards.filter((c) => c.kind === "word" && c.level === "A2"),
  );
  const chunks = share(
    cards.filter((c) => c.kind === "chunk" && c.level === "A1"),
    cards.filter((c) => c.kind === "chunk" && c.level === "A2"),
  );
  const unlocked = [...words, ...chunks];
  return {
    locked,
    lessonsDone: lessons.filter((l) => doneSlugs.has(l.slug)).length,
    contiguous,
    unitIdx,
    words, chunks, unlocked,
    unlockedSlugs: new Set(unlocked.map((c) => c.slug)),
    totalCards: cards.length,
  };
}
export const FINISH_FIRST_LESSON =
  "Finish your first lesson first — then your flashcards and quiz unlock with exactly the words you learned. 🦊";
