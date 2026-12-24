import { ALL_CARDS } from "./content";
import phrases from "@/data/phrases.json";

export type Lang = "de" | "fr" | "en";

export type TranslateResult = {
  input: string;
  from: Lang;
  to: Lang;
  translation: string | null;
  matched: "phrase" | "word" | "partial" | "none";
  note: string;
  alternatives: string[];
};

const norm = (s: string) =>
  s.toLowerCase().trim().replace(/[.!?]+$/g, "").replace(/\s+/g, " ");
const stripArticle = (s: string) =>
  norm(s).replace(/^(der|die|das|den|dem|le|la|les|l'|un|une|the|a|an)\s+/i, "");

/**
 * Dictionary translator (no external API key needed).
 *
 * Coverage, honestly: the built-in phrase book (~28 everyday phrases) plus
 * every vocabulary word in the database, pivoting through English for
 * German <-> French. Unknown words are reported, never invented.
 *
 * To plug in a real translation API later: set TRANSLATE_API_KEY /
 * TRANSLATE_API_URL in .env and implement `translateViaApi()` below —
 * the API route and UI already handle its result shape.
 */
export async function translate(text: string, from: Lang, to: Lang): Promise<TranslateResult> {
  if (process.env.TRANSLATE_API_KEY) {
    const api = await translateViaApi(text, from, to);
    if (api) return api;
  }
  return translateViaDictionary(text, from, to);
}

async function translateViaApi(
  _text: string, _from: Lang, _to: Lang,
): Promise<TranslateResult | null> {
  // TODO(phase 2): call DeepL / Google Translate with TRANSLATE_API_KEY.
  return null;
}

async function translateViaDictionary(text: string, from: Lang, to: Lang): Promise<TranslateResult> {
  const q = norm(text);
  const base = { input: text, from, to, alternatives: [] as string[] };

  // 1) Exact phrase match
  for (const p of phrases as Record<Lang, string>[]) {
    if (norm(p[from]) === q) {
      return { ...base, translation: p[to], matched: "phrase", note: "Phrase book match." };
    }
  }

  // 1b) Real-life chunk match (book or spoken form)
  for (const c of ALL_CARDS.filter((x) => x.kind === "chunk")) {
    if ((from === c.language && (norm(c.word) === q || norm(c.spoken) === q)) || (from === "en" && norm(c.english) === q)) {
      const translation = to === "en" ? c.english : to === c.language ? c.word : null;
      if (translation) return { ...base, translation, matched: "phrase" as const,
        note: `Real-life chunk (${c.register}${c.examSafe ? ", exam-safe" : ", recognise only — not for exams"}; natives say: ${c.spoken}).` };
    }
  }

  // 2) Single word / vocabulary match (pivot through English for de<->fr)
  const word = await lookupWord(q, from, to);
  if (word) return { ...base, ...word };

  // 3) Word-by-word fallback, clearly labelled partial
  const tokens = q.split(" ");
  if (tokens.length > 1) {
    const parts: string[] = [];
    let hits = 0;
    for (const t of tokens) {
      const r = await lookupWord(t, from, to);
      if (r?.translation) { parts.push(r.translation); hits++; }
      else parts.push(`[${t}?]`);
    }
    if (hits > 0) {
      return {
        ...base, translation: parts.join(" "), matched: "partial",
        note: `Word-by-word dictionary result (${hits}/${tokens.length} words known). Grammar is not translated — treat as a learning aid, not a full translation.`,
      };
    }
  }

  return {
    ...base, translation: null, matched: "none",
    note: "Not in the built-in dictionary yet. Try a single word or a common phrase, or add it to your flashcards.",
  };
}

async function lookupWord(q: string, from: Lang, to: Lang) {
  const bare = stripArticle(q);
  if (from === to) return null;

  const findIn = async (lang: "de" | "fr", byEnglish: boolean, value: string = bare) => {
    const rows = ALL_CARDS.filter((c) => c.language === lang);
    return rows.filter((r) =>
      byEnglish
        ? norm(r.english) === value || norm(r.english).split(" / ").includes(value)
        : stripArticle(r.word) === bare || norm(r.word) === q,
    );
  };

  if (from === "en" && (to === "de" || to === "fr")) {
    const hits = await findIn(to, true);
    if (hits.length) return {
      translation: hits[0].word, matched: "word" as const,
      note: `Dictionary match (${hits[0].register}${hits[0].examSafe ? ", exam-safe" : ", recognise only — not for exams"}${hits[0].spoken !== hits[0].word ? `; natives say: ${hits[0].spoken}` : ""}).`,
      alternatives: hits.slice(1, 4).map((h) => h.word),
    };
  }
  if ((from === "de" || from === "fr") && to === "en") {
    const hits = await findIn(from, false);
    if (hits.length) return {
      translation: hits[0].english, matched: "word" as const,
      note: `Dictionary match (${hits[0].word}, ${hits[0].register}${hits[0].examSafe ? ", exam-safe" : ", recognise only"}${hits[0].spoken !== hits[0].word ? `; natives say: ${hits[0].spoken}` : ""}).`, alternatives: [],
    };
  }
  if ((from === "de" && to === "fr") || (from === "fr" && to === "de")) {
    const src = await findIn(from, false);
    if (src.length) {
      const english = norm(src[0].english).split(" / ")[0];
      const dst = (await findIn(to, true, english)).filter(
        (r) => norm(r.english) === english || norm(r.english).split(" / ").includes(english),
      );
      if (dst.length) return {
        translation: dst[0].word, matched: "word" as const,
        note: `Via English: ${src[0].word} → ${src[0].english} → ${dst[0].word}.`,
        alternatives: dst.slice(1, 4).map((h) => h.word),
      };
      return {
        translation: null, matched: "none" as const,
        note: `"${src[0].word}" means "${src[0].english}" in English, but that word is not in the ${to === "fr" ? "French" : "German"} deck yet.`,
        alternatives: [],
      };
    }
  }
  return null;
}
