import germanVocab from "@/data/german-vocabulary.json";
import germanA1Extra from "@/data/german-vocabulary-a1-extra.json";
import germanA2Extra from "@/data/german-vocabulary-a2-extra.json";
import germanB1Extra from "@/data/german-vocabulary-b1-extra.json";
import frenchVocab from "@/data/french-vocabulary.json";
import frenchExtra from "@/data/french-vocabulary-a1-extra.json";
import frenchA2Extra from "@/data/french-vocabulary-a2-extra.json";
import frenchB1Extra from "@/data/french-vocabulary-b1-extra.json";
import chunksData from "@/data/chunks.json";
import chunksA2Data from "@/data/chunks-a2.json";
import chunksB1De from "@/data/chunks-b1-de.json";
import chunksB1Fr from "@/data/chunks-b1-fr.json";
import curriculum from "@/data/curriculum-a1.json";
import curriculumA2De from "@/data/curriculum-a2-de.json";
import curriculumA2Fr from "@/data/curriculum-a2-fr.json";
import curriculumB1De from "@/data/curriculum-b1-de.json";
import curriculumB1Fr from "@/data/curriculum-b1-fr.json";
import germanPlurals from "@/data/german-plurals.json";
import germanPluralsB1 from "@/data/german-plurals-b1.json";
import germanB2Extra from "@/data/german-vocabulary-b2-extra.json";
import germanC1Extra from "@/data/german-vocabulary-c1-extra.json";
import germanC2Extra from "@/data/german-vocabulary-c2-extra.json";
import frenchB2Extra from "@/data/french-vocabulary-b2-extra.json";
import frenchC1Extra from "@/data/french-vocabulary-c1-extra.json";
import frenchC2Extra from "@/data/french-vocabulary-c2-extra.json";
import chunksB2De from "@/data/chunks-b2-de.json";
import chunksB2Fr from "@/data/chunks-b2-fr.json";
import chunksC1De from "@/data/chunks-c1-de.json";
import chunksC1Fr from "@/data/chunks-c1-fr.json";
import chunksC2De from "@/data/chunks-c2-de.json";
import chunksC2Fr from "@/data/chunks-c2-fr.json";
import curriculumB2De from "@/data/curriculum-b2-de.json";
import curriculumB2Fr from "@/data/curriculum-b2-fr.json";
import curriculumC1De from "@/data/curriculum-c1-de.json";
import curriculumC1Fr from "@/data/curriculum-c1-fr.json";
import curriculumC2De from "@/data/curriculum-c2-de.json";
import curriculumC2Fr from "@/data/curriculum-c2-fr.json";
import germanPluralsB2 from "@/data/german-plurals-b2.json";
import germanPluralsC1 from "@/data/german-plurals-c1.json";
import germanPluralsC2 from "@/data/german-plurals-c2.json";
import { CEFR_PATH } from "./levels";
export { CEFR_PATH };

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
    plural: lang === "de" ? ({ ...(germanPlurals as any), ...(germanPluralsB1 as any), ...(germanPluralsB2 as any), ...(germanPluralsC1 as any), ...(germanPluralsC2 as any) } as Record<string, string>)[v[key]] : undefined,
  }));
}

const chunkCards: Card[] = (["de", "fr"] as LangCode[]).flatMap((lang) =>
  [...((chunksData as any)[lang] ?? []), ...((chunksA2Data as any)[lang] ?? []), ...(((lang === "de" ? chunksB1De : chunksB1Fr) as any)[lang] ?? []), ...(((lang === "de" ? chunksB2De : chunksB2Fr) as any)[lang] ?? []), ...(((lang === "de" ? chunksC1De : chunksC1Fr) as any)[lang] ?? []), ...(((lang === "de" ? chunksC2De : chunksC2Fr) as any)[lang] ?? [])].map((c: any) => ({
    slug: `${lang}:chunk:${c.id}`, language: lang, word: c.book, spoken: c.spoken ?? c.book,
    english: c.english, example: "", level: c.level ?? "A1", theme: c.theme ?? "Real life",
    register: c.register ?? "neutral", examSafe: c.examSafe ?? true, kind: "chunk" as const,
  })),
);

export const ALL_CARDS: Card[] = [
  ...normVocab(germanVocab as any[], "de", "german"),
  ...normVocab(germanA1Extra as any[], "de", "german"),
  ...normVocab(germanA2Extra as any[], "de", "german"),
  ...normVocab(germanB1Extra as any[], "de", "german"),
  ...normVocab(germanB2Extra as any[], "de", "german"),
  ...normVocab(germanC1Extra as any[], "de", "german"),
  ...normVocab(germanC2Extra as any[], "de", "german"),
  ...normVocab(frenchVocab as any[], "fr", "french"),
  ...normVocab(frenchExtra as any[], "fr", "french"),
  ...normVocab(frenchA2Extra as any[], "fr", "french"),
  ...normVocab(frenchB1Extra as any[], "fr", "french"),
  ...normVocab(frenchB2Extra as any[], "fr", "french"),
  ...normVocab(frenchC1Extra as any[], "fr", "french"),
  ...normVocab(frenchC2Extra as any[], "fr", "french"),
  ...chunkCards,
];
export const cardsFor = (lang: LangCode) => ALL_CARDS.filter((c) => c.language === lang);
export const cardBySlug = (slug: string) => ALL_CARDS.find((c) => c.slug === slug);

/** A1 units (1–8) + A2 units (9–16) in one locked serial path per language.
 *  B1/B2 coming next, structure ready (see CEFR_PATH in lib/levels):
 *  their units slot in after unit 16, but no B1/B2 data exists yet. */
export const CURRICULUM: any = {
  de: { preA1: (curriculum as any).de.preA1, units: [...(curriculum as any).de.units, ...(curriculumA2De as any[]), ...(curriculumB1De as any[]), ...(curriculumB2De as any[]), ...(curriculumC1De as any[]), ...(curriculumC2De as any[])] },
  fr: { preA1: (curriculum as any).fr.preA1, units: [...(curriculum as any).fr.units, ...(curriculumA2Fr as any[]), ...(curriculumB1Fr as any[]), ...(curriculumB2Fr as any[]), ...(curriculumC1Fr as any[]), ...(curriculumC2Fr as any[])] },
};
export function curriculumFor(lang: LangCode) {
  return CURRICULUM[lang] ?? { preA1: [], units: [] };
}

/**
 * Distinct task per lesson role (the 6 lessons of a unit must visibly
 * differ, not repeat the same page six times):
 *  L1 dialogue  — meet the talk, meaning check on the first lines
 *  L2 grammar   — rule detective, choice question on the unit rule
 *  L3 listening — rotated dialogue subset/order per unit, listen first,
 *                 transcript hidden until revealed, meaning question
 *  L4 words     — type-it word/grammar practice (fill / word order)
 *  L5 mission   — speaking + writing mission: write your own sentence
 *                 from the mission, checked against a model sentence
 *  L6 review    — review + mistake clinic question and self-check list
 * Everything is derived deterministically from the unit's own dialogue,
 * grammar examples and exercises — no extra data files, A1/A2 only.
 */
export type RoleTask = {
  kind: "onramp" | "dialogue" | "grammar" | "listening" | "words" | "mission" | "review";
  icon: string; title: string; instruction: string;
  lines?: { speaker?: string; target: string; english?: string }[];
  orderLabel?: string;
  question?: { prompt: string; options?: string[]; answer: string; explanation?: string; typeIt?: boolean };
  writingPrompt?: string; model?: string; modelEnglish?: string; keywords?: string[];
  speakPrompt?: string; checklist?: string[];
};
function rotated<T>(arr: T[], start: number, take: number): T[] {
  if (!arr.length) return [];
  return Array.from({ length: Math.min(take, arr.length) }, (_, i) => arr[(start + i) % arr.length]);
}
function meaningQuestion(lines: any[], focus: any, seed: number) {
  const others = lines.filter((l) => l !== focus && l.english && l.english !== focus.english);
  const distractors = rotated(others, seed, 2).map((l) => l.english);
  const options = [...distractors];
  options.splice(seed % (options.length + 1), 0, focus.english);
  return {
    prompt: `What does this mean? “${focus.target}”`,
    options, answer: focus.english,
    explanation: `“${focus.target}” = “${focus.english}”`,
  };
}
export function buildRoleTask(lang: LangCode, u: any, ui: number, ri: number): RoleTask {
  const dialogue: any[] = u.dialogue ?? [];
  const exercises: any[] = u.exercises ?? [];
  const langName = lang === "de" ? "German" : "French";
  const choiceEx = exercises.filter((e) => Array.isArray(e.options) && e.options.length > 1 && e.type !== "order" && e.options.includes(e.answer));
  const typeEx = exercises.filter((e) => !e.options || e.type === "fill" || e.type === "order");
  const exQuestion = (pool: any[], offset: number, typeIt = false) => {
    const e = pool.length ? pool[(ui + offset) % pool.length] : null;
    return e ? { prompt: e.prompt, options: typeIt ? undefined : e.options,
      answer: String(e.answer), explanation: e.explanation, typeIt } : undefined;
  };
  switch (ri) {
    case 0: return {
      kind: "dialogue", icon: "💬", title: "Meet the talk",
      instruction: "First meet the people and the new words. Read the first lines, listen, then check what line 1 means.",
      lines: dialogue.slice(0, 3),
      question: dialogue[0] ? meaningQuestion(dialogue, dialogue[0], ui) : undefined,
    };
    case 1: return {
      kind: "grammar", icon: "🧩", title: `Rule detective: ${u.grammar?.title ?? "the easy rule"}`,
      instruction: "This lesson is about ONE rule. Look at the examples, find the pattern, then answer the rule question.",
      lines: rotated(u.grammar?.examples ?? [], ui, 3),
      question: exQuestion(choiceEx, 0),
    };
    case 2: {
      // Listening variant: start point rotates per unit, so the subset
      // and order of dialogue lines differ from unit to unit.
      const start = dialogue.length ? (ui * 2 + 1) % dialogue.length : 0;
      const lines = rotated(dialogue, start, 4);
      const order = lines.map((l) => dialogue.indexOf(l) + 1).join(" → ");
      const focus = lines[1] ?? lines[0];
      return {
        kind: "listening", icon: "🎧", title: "Listening challenge — ears first!",
        instruction: "Do NOT read first. Press play, listen to the whole talk, then answer. Open the words only after you tried.",
        lines, orderLabel: `Talk order in this unit: lines ${order}`,
        question: focus ? { ...meaningQuestion(dialogue, focus, ui + 2),
          prompt: "You heard the talk. What does the second line you heard mean?" } : undefined,
      };
    }
    case 3: return {
      kind: "words", icon: "🔤", title: "More words — type it yourself",
      instruction: `Words about: ${(u.vocabThemes ?? []).join(" · ") || u.title}. No buttons this time — type the answer yourself.`,
      lines: rotated(u.grammar?.examples ?? [], ui + 2, 2),
      question: exQuestion(typeEx.length ? typeEx : choiceEx, 1, typeEx.length > 0),
    };
    case 4: {
      const modelLine = dialogue.length ? dialogue[ui % dialogue.length] : null;
      const model: string = modelLine?.target ?? u.grammar?.examples?.[0]?.target ?? "";
      const keywords: string[] = [...new Set<string>(model.toLowerCase().replace(/[^\p{L}\s-]/gu, " ")
        .split(/\s+/).filter((w) => w.length > 3))].slice(0, 6);
      return {
        kind: "mission", icon: "✍️", title: "Speaking + writing mission",
        instruction: "Your real-life mission. First say it out loud, then write your own sentence — true for YOU.",
        writingPrompt: `Mission: ${u.mission} Now write 1–3 sentences in ${langName}. Start like the model sentence, then make it true for you.`,
        model, modelEnglish: modelLine?.english ?? u.grammar?.examples?.[0]?.english,
        keywords, speakPrompt: u.mission,
        checklist: ["I said it out loud first", "My sentence is true for me", "I used a word from this unit"],
      };
    }
    default: return {
      kind: "review", icon: "🏆", title: "Review + mistake clinic",
      instruction: "Last lesson of the unit: check everything, fix one mistake, and prove the can-do.",
      question: exQuestion(choiceEx.length ? choiceEx : exercises, 2),
      checklist: [
        `I can do this: ${u.canDo}`,
        "I found and fixed one mistake",
        "I can do the mission without reading",
      ],
    };
  }
}

/** Flatten units into serial lessons: each unit = 6 lesson roles (L1-L6). */
export function serialLessons(lang: LangCode) {
  const { preA1, units } = curriculumFor(lang);
  const lessons: any[] = (preA1 ?? []).map((l: any, i: number) => ({
    slug: `${lang}:pre:${l.slug}`, language: lang, level: "Pre-A1", unit: "Pre-A1 · Start here",
    // Unit-wise path (Dev, 2026-12-25): additive grouping fields only —
    // Pre-A1 is unit 0; real units are 1–48. Slugs/fields above unchanged.
    unitNumber: 0, unitTitle: "Start here", unitIndex: -1,
    order: i, role: "On-ramp", title: l.title, canDo: "Sounds, letters and how this course works — before Lesson 1.",
    body: l.body, examples: l.examples ?? [], practice: l.practice ?? [], kind: "pre",
    roleIndex: i + 1,
    task: { kind: "onramp", icon: "🌱", title: `Start here ${i + 1}: ${l.title}`,
      instruction: "Sounds and letters first — listen, say it out loud, then play the game.",
      lines: (l.examples ?? []).map((e: any) => ({ target: e.target, english: e.english })),
      checklist: ["I listened to every line", "I said every line out loud"] } as RoleTask,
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
        unitNumber: ui + 1, unitTitle: u.title, unitIndex: ui,
        title: `${u.title} — ${role}`, canDo: u.canDo, story: u.story, mission: u.mission,
        grammar: u.grammar, dialogue: u.dialogue, exercises: u.exercises ?? [],
        vocabThemes: u.vocabThemes ?? [], subtitle: sub, kind: "unit", unitSlug: u.slug,
        roleIndex: ri + 1, task: buildRoleTask(lang, u, ui, ri),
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
  return { de: by("de"), fr: by("fr"), cefrPath: CEFR_PATH };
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
  const unitIdx = !next ? 47 : next.kind === "pre" ? -1
    : Number(String(next.slug).match(/:u(\d+):/)?.[1] ?? 1) - 1;
  const share = <T,>(pools: T[][]): T[] => {
    if (locked) return [];
    if (unitIdx < 0) return pools[0].slice(0, 60);
    const lvl = Math.min(5, Math.floor(unitIdx / 8));
    const out: T[] = pools.slice(0, lvl).flat();
    const cur = pools[lvl];
    const n = Math.ceil((cur.length * (unitIdx - lvl * 8 + 1)) / 8);
    return [...out, ...cur.slice(0, lvl === 0 ? Math.max(40, n) : n)];
  };
  const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const cards = cardsFor(lang);
  const words = share(LEVELS.map((l) => cards.filter((c) => c.kind === "word" && c.level === l)));
  const chunks = share(LEVELS.map((l) => cards.filter((c) => c.kind === "chunk" && c.level === l)));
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
