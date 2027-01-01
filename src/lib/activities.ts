import { curriculumFor, serialLessons, taughtCards, type Card, type LangCode } from "@/lib/content";
import { annotateRound, injectReviews, type ReviewForm, type ReviewItem } from "@/lib/mistake-review";
import { normOption, pickUniqueOptions, uniqueOptions } from "@/lib/options";

/**
 * Fun activities woven into the serial path (Dev, 2026-12-25): at least 30
 * per language across A1+A2 — 2 per unit × 16 units + 2 Pre-A1 = 34.
 * Every activity is generated ONLY from material already taught by that
 * point (the unit's own dialogue/exercises + vocabulary up to that level),
 * with a "loophole/trick" tip that makes the hard bit easy — e.g. German
 * noun endings that always reveal the gender. Instant feedback, Pip
 * reactions and +10 XP live in the client (ActivityGame).
 */
/**
 * Every round tells the child, in simple English, exactly what to do
 * (`instruction`), what the target means (`english`), and the correct
 * target-language text to show + speak in feedback (`targetText`) —
 * Dev, 2026-12-25: after answering, the learner must always know what
 * was right, what was wrong, and what they were supposed to make.
 */
/** Mistake-review metadata (Dev, 2026-12-25): which item a round teaches,
 *  in which form, and whether it is a  review of an earlier mistake.
 *  Match/flip carry one item per pair ([target, english]; `reversed`
 *  only flips which side is shown first). */
export type RoundMeta = {
  itemKey?: string; targetText?: string; english?: string;
  form?: ReviewForm; review?: boolean; reversed?: boolean;
  /** Pattern-varied question (Dev, 2026-12-27): same taught pattern,
   *  slightly changed (name/number/object/context) — never an exact
   *  copy of the taught line, so the learner applies the pattern. */
  varied?: boolean;
  pairItems?: { targetText: string; english: string }[];
  /** Task distribution (Dev, 2026-12-29): 70% recent (current +
   *  previous 2 lessons), 30% earlier lessons. */
  band?: "recent" | "earlier";
};
export type Round = RoundMeta & (
  | { kind: "choice"; instruction: string; prompt: string; speak?: string; options: string[]; answer: string; why?: string }
  | { kind: "match"; instruction: string; pairs: [string, string][]; audio?: boolean }
  | { kind: "fill"; instruction: string; prompt: string; answer: string; why?: string }
  | { kind: "hear"; instruction: string; prompt: string; speak: string; words: string[]; answer: string; why?: string }
  | { kind: "order"; instruction: string; prompt: string; words: string[]; answer: string; why?: string }
  | { kind: "flip"; instruction: string; pairs: [string, string][] }
  | { kind: "speak"; instruction: string; prompt: string; say: string; english: string }
  | { kind: "type"; instruction: string; prompt: string; answer: string; why?: string }
);
export type Activity = {
  id: string; unitIndex: number; // -1 = Pre-A1, 0..47 = units 1..48
  type: string; icon: string; title: string; trick: string; rounds: Round[];
  lessonSlug?: string; lessonOrder?: number; // serial index — mistake-review scheduling
  /** Boss test (deep course): first-try scoring, pass at passPct, wrong
   *  answers move on (no same-question retry), retry = new questions. */
  boss?: boolean; passPct?: number; repairHref?: string; repairLabel?: string;
};

/** Deterministic shuffle so activities are stable between loads. */
function seeded<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed * 2654435761 % 4294967296;
  const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const pick = <T,>(arr: T[], n: number, seed: number) => seeded(arr, seed).slice(0, n);
/** Match/flip pairs unique on BOTH sides (shared glosses would make
 *  two cards match the same meaning). */
function uniquePairs(pool: Card[], n: number, seed: number): [string, string][] {
  const seenW = new Set<string>(), seenE = new Set<string>(), out: [string, string][] = [];
  for (const w of seeded(pool, seed)) {
    if (seenW.has(normOption(w.word)) || seenE.has(normOption(w.english))) continue;
    seenW.add(normOption(w.word)); seenE.add(normOption(w.english));
    out.push([w.word, w.english]);
    if (out.length >= n) break;
  }
  return out;
}

const TYPES = [
  { type: "matching", icon: "puzzle", title: "Matching pairs" },
  { type: "article-race", icon: "flag", title: "Tap-the-article race" },
  { type: "listen-choose", icon: "headphones", title: "Listen & choose" },
  { type: "sentence-order", icon: "blocks", title: "Sentence builder" },
  { type: "odd-one-out", icon: "search", title: "Odd one out" },
  { type: "dialogue-complete", icon: "chat", title: "Dialogue completion" },
  { type: "memory-flip", icon: "cards", title: "Memory flip" },
  { type: "speed-round", icon: "bolt", title: "Speed round" },
  { type: "word-building", icon: "letters", title: "Word building" },
  { type: "picture-choice", icon: "image", title: "Picture choice" },
] as const;

const TRICKS: Record<string, Record<LangCode, string>> = {
  "matching": { de: "Say each pair out loud. Your ear remembers!", fr: "Say each pair out loud. Your ear remembers!" },
  "article-race": {
    de: "Secret trick! Words ending in -ung, -heit, -keit are always die. Words ending in -chen are always das. Many words (plural) are always die!",
    fr: "Secret trick! Words ending in -tion or -té are almost always la. Words ending in -age or -ment are almost always le. Many words (plural) are always les!",
  },
  "listen-choose": { de: "Just catch one word you know. The rest will come.", fr: "Just catch one word you know. The rest will come." },
  "sentence-order": {
    de: "Secret trick! The doing word (verb) is almost always word number 2. Find it first!",
    fr: "Secret trick! French is like English: who → doing word → thing. Build it in English order.",
  },
  "odd-one-out": { de: "Three words are friends. Find the family first.", fr: "Three words are friends. Find the family first." },
  "dialogue-complete": { de: "Pick the answer that sounds like real talking.", fr: "Pick the answer that sounds like real talking." },
  "memory-flip": { de: "Make a funny picture in your head. Funny things stick!", fr: "Make a funny picture in your head. Funny things stick!" },
  "speed-round": { de: "Your first idea is usually right. Go fast!", fr: "Your first idea is usually right. Go fast!" },
  "word-building": { de: "Long words are Lego. Split them into small pieces.", fr: "Split the word into sounds you know." },
  "picture-choice": { de: "See the picture in your head. Then say the word.", fr: "See the picture in your head. Then say the word." },
};

const EMOJI: [RegExp, string][] = [
  [/dog|hund|chien/i, "fox"], [/cat|katze|chat/i, "fox"], [/house|haus|maison/i, "home"],
  [/coffee|kaffee|café/i, "coffee"], [/water|wasser|eau/i, ""], [/book|buch|livre/i, "book"],
  [/car|auto|voiture/i, ""], [/train|zug/i, ""], [/bread|brot|pain/i, ""],
  [/apple|apfel|pomme/i, ""], [/school|schule|école/i, ""], [/friend|freund|ami/i, "‍‍"],
  [/family|familie|famille/i, "‍‍"], [/sun|sonne|soleil/i, "sun"], [/rain|regen|pluie/i, ""],
  [/doctor|arzt|médecin/i, "medical"], [/money|geld|argent/i, ""], [/time|zeit|heure/i, "target"],
  [/food|essen|nourriture/i, ""], [/city|stadt|ville/i, ""], [/phone|telefon|téléphone/i, "phone"],
  [/key|schlüssel|clé/i, "key"], [/door|tür|porte/i, ""], [/table|tisch/i, ""],
  [/child|kind|enfant/i, ""], [/man|mann|homme/i, "person"], [/woman|frau|femme/i, "person"],
  [/bird|vogel|oiseau/i, ""], [/fish|fisch|poisson/i, ""], [/tree|baum|arbre/i, ""],
];
const emojiFor = (w: string, en: string) => EMOJI.find(([re]) => re.test(w) || re.test(en))?.[1];

function articleOf(word: string, lang: LangCode): { article: string; noun: string } | null {
  const m = word.trim().match(/^(der|die|das|le|la|les|l')\s*(.+)$/i);  if (!m) return null;
  const article = m[1].toLowerCase();
  if (lang === "de" && !["der", "die", "das"].includes(article)) return null;
  if (lang === "fr" && !["le", "la"].includes(article)) return null; // l'/les hide gender — skip in race
  return { article, noun: m[2] };
}

/* ---- Pattern variation (Dev, 2026-12-27) ----
 * Same lesson, NOT exactly the same thing: questions slightly change
 * the taught pattern — a different name, number, or a different
 * already-taught object in the same sentence frame — so the learner
 * applies the pattern instead of copying/recognising the identical
 * line. Variation uses ONLY taught material (serial rule): noun swaps
 * keep the same article/gender so grammar stays correct, and the
 * English meaning is swapped in step or the variant is dropped. */
const NAMES = ["Lena", "Ben", "Anna", "Paul", "Maria", "Jonas", "Emma", "Felix",
  "Léa", "Lucas", "Marie", "Hugo", "Chloé", "Louis", "Mia", "Noah", "Dev", "Gaurav"];
const glossCore = (en: string) => en.replace(/^(the|a|an)\s+/i, "").trim();
export type VariedLine = { target: string; english: string };
export function varyLine(
  line: VariedLine, pool: Card[], lang: LangCode, seed: number,
): VariedLine | null {
  const { target, english } = line;
  // 1) Different name in the same pattern ("Ich heiße Dev" → "…Anna").
  const nameIn = NAMES.find((n) => new RegExp(`\\b${n}\\b`).test(target));
  if (nameIn) {
    const other = pick(NAMES.filter((n) => n !== nameIn), 1, seed)[0];
    return { target: target.replace(new RegExp(`\\b${nameIn}\\b`, "g"), other),
      english: english.replace(new RegExp(`\\b${nameIn}\\b`, "g"), other) };
  }
  // 2) Different number in the same pattern.
  const num = target.match(/\d+/);
  if (num) {
    const n = Number(num[0]);
    const other = String(((n + 1 + (seed % 7)) % 20) + 1);
    if (other !== num[0]) return {
      target: target.replace(num[0], other),
      english: english.replace(num[0], other) };
  }
  // 2b) Different weekday/month in the same pattern (same category,
  // grammar unchanged): "Am Samstag …" → "Am Montag …".
  const CATEGORIES: [string[], string[]][] = [
    [["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
     ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]],
    [["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
     ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]],
    [["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
     ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]],
    [["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
     ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]],
  ];
  for (const [words, gloss] of CATEGORIES) {
    const i = words.findIndex((w) => new RegExp(`\\b${w}\\b`).test(target));
    if (i < 0) continue;
    const j = (i + 1 + (seed % (words.length - 1))) % words.length;
    return { target: target.replace(new RegExp(`\\b${words[i]}\\b`, "g"), words[j]),
      english: english.replace(new RegExp(`\\b${gloss[i]}\\b`, "g"), gloss[j]) };
  }
  // 3) Different taught object, same article/gender, same frame.
  const nouns = pool.map((w) => ({ w, a: articleOf(w.word, lang) })).filter((x) => x.a);
  for (const { w, a } of seeded(nouns, seed)) {
    const bare = a!.noun;
    if (!new RegExp(`\b${bare.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\b`).test(target)) continue;
    if (target.includes(`l'${bare}`) || target.includes(`l’${bare}`)) continue; // elision frame
    const core = glossCore(w.english);
    if (!core || core.includes(" ") || !new RegExp(`\\b${core.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(english)) continue;
    // Only swap in a plain article frame ("einen Kaffee" → "einen Tee"
    // is safe; bare/possessive/case frames turned nonsense in testing).
    const before = target.slice(0, target.indexOf(bare)).trim().split(/\s+/).pop()?.toLowerCase() ?? "";
    if (!["ein", "eine", "einen", "der", "die", "das", "le", "la", "les", "un", "une"].includes(before)) continue;
    const swaps = nouns.filter((x) => x.a!.article === a!.article && x.a!.noun !== bare
      && x.w.theme === w.theme // same family: food→food, place→place
      && !(lang === "fr" && /^[aeiouàâéèêîôûh]/i.test(x.a!.noun)) // would need l'
      && glossCore(x.w.english) && !english.toLowerCase().includes(glossCore(x.w.english).toLowerCase()));
    if (!swaps.length) continue;
    const swap = pick(swaps, 1, seed + 3)[0];
    return {
      target: target.replace(new RegExp(`\b${bare.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\b`), swap.a!.noun),
      english: english.replace(new RegExp(`\\b${core.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"),
        glossCore(swap.w.english)),
    };
  }
  return null;
}

/** Cloze pattern question: a taught sentence with one taught noun
 *  blanked; options are taught nouns with the same article. The
 *  learner must use the sentence pattern + meaning, not copy. */
export function clozeRound(
  line: VariedLine, pool: Card[], lang: LangCode, seed: number,
): Round | null {
  const nouns = pool.map((w) => ({ w, a: articleOf(w.word, lang) })).filter((x) => x.a);
  for (const { w, a } of seeded(nouns, seed)) {
    const bare = a!.noun;
    if (!new RegExp(`\b${bare.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\b`).test(line.target)) continue;
    const sameArticle = nouns.filter((x) => x.a!.article === a!.article && x.a!.noun !== bare);
    if (sameArticle.length < 3) continue;
    const wrong = pickUniqueOptions(seeded(sameArticle, seed + 5).map((x) => x.a!.noun), 3, bare);
    return {
      kind: "choice", varied: true,
      instruction: "New twist! Complete the sentence.",
      prompt: `${line.target.replace(new RegExp(`\b${bare.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\b`), "___")}  (“${line.english}”)`,
      options: seeded([bare, ...wrong], seed + 6), answer: bare,
      english: line.english, targetText: line.target,
      why: `The full sentence is “${line.target}” — “${line.english}”.`,
    };
  }
  return null;
}

/** Hard fill-the-blank (Dev, 2027-01-02): same taught sentence,
 *  missing taught noun, NO options — type it from memory. */
export function fillRound(
  line: VariedLine, pool: Card[], lang: LangCode, seed: number,
): Round | null {
  const nouns = pool.map((w) => ({ w, a: articleOf(w.word, lang) })).filter((x) => x.a);
  for (const { w, a } of seeded(nouns, seed)) {
    const bare = a!.noun;
    if (!new RegExp(`\b${bare.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\b`).test(line.target)) continue;
    return {
      kind: "fill", varied: true,
      instruction: "Hard one! Fill the blank.",
      prompt: line.target.replace(new RegExp(`\b${bare.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\b`), "___"),
      answer: bare, english: line.english, targetText: line.target,
      why: `The full sentence is “${line.target}” — “${line.english}”.`,
    };
  }
  // Fallback: blank any taught content word in the sentence.
  const strip = (t: string) => t.replace(/[^\p{L}'-]/gu, "");
  const tokens = line.target.replace(/[.!?]+$/, "").split(/\s+/);
  const taught = new Set(pool.flatMap((w) =>
    w.word.replace(/^(der|die|das|le|la|les|l')\s+/i, "").split(/\s+/).map((t) => strip(t).toLowerCase())));
  const candidates = tokens.slice(1).map(strip).filter((t) => t.length >= 3 && taught.has(t.toLowerCase()));
  if (!candidates.length) return null;
  const answer = pick(candidates.sort((a, b) => b.length - a.length).slice(0, 3), 1, seed)[0];
  return {
    kind: "fill", varied: true,
    instruction: "Hard one! Fill the blank.",
    prompt: line.target.replace(new RegExp(`\\b${answer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`), "___"),
    answer, english: line.english, targetText: line.target,
    why: `The full sentence is “${line.target}” — “${line.english}”.`,
  };
}

const activitiesCache = new Map<LangCode, Activity[]>();
export function activitiesFor(lang: LangCode): Activity[] {
  // Memoized per process: building 98 bonus games (taught-card pools +
  // rounds) on every request was a major path/activity-page cost.
  const hit = activitiesCache.get(lang);
  if (hit) return hit;
  const built = buildActivities(lang);
  activitiesCache.set(lang, built);
  return built;
}

function buildActivities(lang: LangCode): Activity[] {
  const { preA1, units } = curriculumFor(lang);
  const out: Activity[] = [];

  function build(typeIdx: number, unitIdx: number, unit: any, slot: number): Activity {
    const t = TYPES[typeIdx % TYPES.length];
    const seed = (unitIdx + 2) * 100 + slot * 17 + (lang === "fr" ? 7 : 0);
    // Serial rule: only words actually taught by the gate lesson.
    const pool = taughtCards(lang, unitIdx, slot === 0 ? 2 : 5).words;
    const dialogue: any[] = unit?.dialogue ?? [];
    const exercises: any[] = (unit?.exercises ?? []).filter((e: any) => e.options?.length && e.answer && e.type !== "order");
    const rounds: Round[] = [];
    const wordPairs = (n: number, s: number): [string, string][] => {
      // Unique on both sides: two cards can share a gloss ("water").
      const seenW = new Set<string>(), seenE = new Set<string>(), out: [string, string][] = [];
      for (const w of seeded(pool, s)) {
        if (seenW.has(normOption(w.word)) || seenE.has(normOption(w.english))) continue;
        seenW.add(normOption(w.word)); seenE.add(normOption(w.english));
        out.push([w.word, w.english]);
        if (out.length >= n) break;
      }
      return out;
    };
    // Distractors unique by option TEXT, not just by card: different
    // cards can share the same gloss/word, which showed "water" twice.
    const wrongEnglish = (w: any, n: number, sd: number) =>
      pickUniqueOptions(seeded(pool.filter((x) => x.slug !== w.slug), sd).map((x) => x.english), n, w.english);
    const wrongWords = (w: any, n: number, sd: number) =>
      pickUniqueOptions(seeded(pool.filter((x) => x.slug !== w.slug), sd).map((x) => x.word), n, w.word);

    switch (t.type) {
      case "matching":
        rounds.push({ kind: "match", instruction: "Match the pairs.", pairs: wordPairs(5, seed) });
        break;
      case "memory-flip":
        rounds.push({ kind: "flip", instruction: "Find the pairs.", pairs: wordPairs(4, seed) });
        break;
      case "article-race": {
        const nouns = pool.map((w) => ({ w, a: articleOf(w.word, lang) })).filter((x) => x.a);
        const options = lang === "de" ? ["der", "die", "das"] : ["le", "la"];
        pick(nouns, 6, seed).forEach(({ w, a }) => rounds.push({
          kind: "choice", instruction: "Which little word goes in front?",
          prompt: `___ ${a!.noun}`, speak: w.word, english: w.english, targetText: w.word,
          options, answer: a!.article,
          why: `It is “${w.word}”. Learn the little word and the noun together, like one word.`,
        }));
        break;
      }
      case "listen-choose":
        pick(pool, 5, seed).forEach((w, i) => {
          const wrong = wrongEnglish(w, 3, seed + i);
          rounds.push({ kind: "choice", instruction: "Listen. What does it mean?",
            prompt: " Tap to listen again.", speak: w.word, english: w.english, targetText: w.word,
            options: seeded([w.english, ...wrong], seed + i), answer: w.english, why: `“${w.word}” means “${w.english}”.` });
        });
        break;
      case "speed-round":
        pick(pool, 6, seed).forEach((w, i) => {
          const wrong = wrongWords(w, 3, seed + i);
          rounds.push({ kind: "choice", instruction: "Fast!",
            prompt: ` “${w.english}”`, english: w.english, targetText: w.word,
            options: seeded([w.word, ...wrong], seed + i), answer: w.word, why: `“${w.english}” is “${w.word}”.` });
        });
        break;
      case "picture-choice": {
        const realPool = pool.filter((w) => w.theme !== "This lesson");
        const withEmoji = realPool.map((w) => ({ w, e: emojiFor(w.word, w.english) })).filter((x) => x.e);
        pick(withEmoji.length >= 4 ? withEmoji : realPool.map((w) => ({ w, e: "star" })), 5, seed).forEach(({ w, e }, i) => {
          const wrong = wrongWords(w, 3, seed + i);
          rounds.push({ kind: "choice", instruction: "Look at the picture.",
            prompt: `${e}  “${w.english}”`, speak: w.word, english: w.english, targetText: w.word,
            options: seeded([w.word, ...wrong], seed + i), answer: w.word, why: `“${w.english}” is “${w.word}”.` });
        });
        break;
      }
      case "odd-one-out": {
        const byTheme = new Map<string, typeof pool>();
        pool.filter((w) => w.theme !== "This lesson")
          .forEach((w) => { const a = byTheme.get(w.theme) ?? []; a.push(w); byTheme.set(w.theme, a); });
        const themes = [...byTheme.entries()].filter(([, a]) => a.length >= 3);
        pick(themes, 4, seed).forEach(([theme, arr], i) => {
          const trioWords = pickUniqueOptions(seeded(arr, seed + i).map((w) => w.word), 3);
          const trio = trioWords.map((word) => arr.find((w) => w.word === word)!);
          const stranger = pick(pool.filter((w) => w.theme !== theme
            && !trioWords.some((word) => normOption(word) === normOption(w.word))), 1, seed + i)[0];
          if (!stranger) return;
          rounds.push({ kind: "choice", instruction: "One word is different. Which one?",
            prompt: " Which one is different?", english: stranger.english, targetText: stranger.word,
            options: seeded([...trio.map((w) => w.word), stranger.word], seed + i),
            answer: stranger.word, why: `The other three are all about “${theme}”. “${stranger.word}” means “${stranger.english}”.` });
        });
        break;
      }
      case "sentence-order": {
        const lines = dialogue
          .filter((d) => d.target && d.target.split(/\s+/).length >= 3 && d.target.split(/\s+/).length <= 8)
          .map((d) => ({ target: d.target as string, english: d.english as string }));
        // No card-example fallback: those sentences were never taught.
        pick(lines, 4, seed).forEach((line, i) => {
          // Pattern variation: slightly changed, not the exact taught line.
          const v = varyLine(line, pool, lang, seed + i) ?? line;
          const clean = v.target.replace(/[.!?]+$/, "");
          rounds.push({ kind: "order", varied: v !== line,
            instruction: v !== line ? "New twist! Make this sentence."
              : "Make this sentence.",
            prompt: " Make this sentence:", english: v.english,
            words: seeded(clean.split(/\s+/), seed + i),
            answer: clean, why: v.target });
        });
        break;
      }
      case "dialogue-complete": {
        if (exercises.length) {
          pick(exercises, Math.min(5, exercises.length), seed).forEach((e) => rounds.push({
            kind: "choice", instruction: "Read.",
            prompt: e.prompt, options: uniqueOptions(e.options, e.answer), answer: e.answer, why: e.explanation, targetText: e.answer,
          }));
        } else {
          pick(dialogue, 4, seed).forEach((d, i) => {
            const v = varyLine({ target: d.target, english: d.english }, pool, lang, seed + i);
            const line = v ?? { target: d.target, english: d.english };
            const wrong = pickUniqueOptions(seeded(dialogue.filter((x) => normOption(x.target) !== normOption(line.target)), seed + i).map((x) => x.target), 3, line.target);
            rounds.push({ kind: "choice", varied: !!v,
              instruction: v ? "New twist! How does Pip say this?"
                : "How does Pip say this?",
              prompt: ` “${line.english}”`, english: line.english, targetText: line.target,
              options: seeded([line.target, ...wrong], seed + i), answer: line.target, why: `“${line.english}” is “${line.target}”.` });
          });
        }
        break;
      }
      case "word-building": {
        const long = pool.filter((w) => {
          const bare = w.word.replace(/^(der|die|das|le|la|les)\s+/i, "").replace(/[^a-zäöüßàâéèêîôûç]/gi, "");
          return bare.length >= 5 && bare.length <= 11;
        });
        pick(long, 5, seed).forEach((w, i) => {
          const bare = w.word.replace(/^(der|die|das|le|la|les)\s+/i, "");
          const letters = seeded(bare.replace(/\s/g, "").split(""), seed + i);
          rounds.push({ kind: "order", instruction: "Make this word.",
            prompt: " Make this word:", english: w.english,
            words: letters, answer: bare.replace(/\s/g, ""), why: w.word });
        });
        break;
      }
    }
    // Top up thin bonus games (short dialogues) with taught pattern
    // questions so every bonus activity has at least 4 rounds.
    let guard = 0;
    while (rounds.length < 4 && pool.length >= 4 && guard++ < 8) {
      const line = dialogue.length ? pick(dialogue, 1, seed + 400 + guard)[0] : null;
      const c = line ? clozeRound({ target: line.target, english: line.english }, pool, lang, seed + 400 + guard) : null;
      if (c) { rounds.push(c); continue; }
      const w = pick(pool, 1, seed + 400 + guard)[0];
      const wrong = wrongEnglish(w, 3, seed + guard);
      rounds.push({ kind: "choice", instruction: "What does this mean?",
        prompt: `“${w.word}”`, speak: w.word, english: w.english, targetText: w.word,
        options: seeded([w.english, ...wrong], seed + guard), answer: w.english,
        why: `“${w.word}” means “${w.english}”.` });
    }
    const gateSlug = unitIdx < 0 ? serialLessons(lang)[slot === 0 ? 2 : 5]?.slug
      : `${lang}:u${unitIdx + 1}:l${slot === 0 ? 3 : 6}`;
    return {
      id: `${lang}:act:${unitIdx}:${slot}`, unitIndex: unitIdx, type: t.type, icon: t.icon,
      title: t.title, trick: TRICKS[t.type][lang],
      rounds: rounds.filter(Boolean).map(annotateRound),
      lessonSlug: gateSlug,
      lessonOrder: serialLessons(lang).findIndex((l) => l.slug === gateSlug),
    };
  }

  // Pre-A1: gender trick race (Dev's example) + listen & choose sounds.
  const genderLesson = (preA1 ?? []).find((l: any) => String(l.slug).includes("gender"));
  const preUnit = { dialogue: [], exercises: [], examples: genderLesson?.examples ?? [] };
  out.push(build(1, -1, preUnit, 0)); // article-race
  out.push(build(2, -1, preUnit, 1)); // listen-choose

  (units ?? []).forEach((u: any, ui: number) => {
    out.push(build(ui * 2, ui, u, 0));
    out.push(build(ui * 2 + 1, ui, u, 1));
  });
  return out.filter((a) => a.rounds.length > 0);
}

/**
 * EVERY lesson circle contains an activity (Dev, 2026-12-25): each of the
 * 102 lesson nodes per language (Pre-A1 through A2) opens into teach +
 * a 24-question mixed activity — speaking, listening, word arranging,
 * matching, choosing and typing — generated only from that lesson's
 * taught material (its dialogue/examples/grammar/exercises + the serial
 * vocabulary share already reached). Role-seeded so each circle differs.
 */
export function lessonActivityFor(
  lang: LangCode, lessonSlug: string, reviews: ReviewItem[] = [], attempt = 0,
): Activity | null {
  if (lessonSlug.includes(":boss")) return bossActivityFor(lang, lessonSlug, attempt);
  const { preA1, units } = curriculumFor(lang);
  let unitIdx = -1, roleIdx = 0, unit: any = null, title = "";
  const pre = (preA1 ?? []).findIndex((l: any) => `${lang}:pre:${l.slug}` === lessonSlug);
  if (pre >= 0) {
    roleIdx = pre; unit = { dialogue: [], exercises: [], examples: preA1[pre].examples ?? [], grammar: null };
    title = preA1[pre].title;
  } else {
    const m = lessonSlug.match(/:u(\d+):l(\d+)$/);
    if (!m) return null;
    unitIdx = Number(m[1]) - 1; roleIdx = Number(m[2]) - 1;
    unit = (units ?? [])[unitIdx];
    if (!unit) return null;
    title = unit.title;
  }
  // Serial rule (Dev, 2026-12-27): only words actually taught in this
  // lesson's unit or earlier (Pre-A1: up to this on-ramp lesson).
  const allLessons = serialLessons(lang);
  const myIdx = allLessons.findIndex((l) => l.slug === lessonSlug);
  const teachOf = (l: any) => (l?.teachSentences ?? []).filter((x: any) => x.target && x.english);
  const recentLines = allLessons.slice(Math.max(0, myIdx - 2), myIdx + 1).flatMap(teachOf);
  const earlierLines = allLessons.slice(0, Math.max(0, myIdx - 2))
    .filter((l) => l.kind !== "boss").flatMap(teachOf);
  const fullPool = taughtCards(lang, unitIdx, roleIdx).words;
  const recentText = recentLines.map((l: any) => l.target.toLowerCase()).join(" ");
  const recentPool = fullPool.filter((w) =>
    w.word.toLowerCase().replace(/^(der|die|das|le|la|les|l')\s+/, "").split(/\s+/)
      .every((t) => recentText.includes(t)));
  const pool = recentPool.length >= 12 ? recentPool : fullPool;
  const seed = (unitIdx + 3) * 1000 + roleIdx * 131 + attempt * 7919 + (lang === "fr" ? 7 : 0);
  // Practice-lesson flavour (short + varied, never the same grind):
  const flavour = roleIdx === 6 ? { listen: 6, speak: 2, order: 3, choice: 3, type: 6 }
    : roleIdx === 7 ? { listen: 3, speak: 7, order: 3, choice: 3, type: 2 }
    : roleIdx === 8 ? { listen: 3, speak: 2, order: 3, choice: 8, type: 2 }
    : roleIdx === 9 ? { listen: 2, speak: 2, order: 5, choice: 3, type: 6 }
    : roleIdx === 10 ? { listen: 3, speak: 3, order: 7, choice: 4, type: 2 }
    : { listen: 4, speak: 4, order: 4, choice: 4, type: 3 };
  const dialogue: any[] = unit.dialogue ?? [];
  const examples: any[] = [...(unit.examples ?? []), ...(unit.grammar?.examples ?? [])]
    .map((e: any) => ({ target: e.target || e.german || e.french, english: e.english }))
    .filter((e: any) => e.target && e.english);
  const unitLines = [...dialogue.map((d: any) => ({ target: d.target, english: d.english })), ...examples]
    .filter((l: any) => l.target && l.english);
  const lines = recentLines.length >= 8 ? recentLines : unitLines;
  const exercises: any[] = (unit.exercises ?? []).filter((e: any) => e.options?.length && e.answer && e.type !== "order");
  const rounds: Round[] = [];
  // Unique by option text, refilled from the pool (see options.ts).
  const wrongWords = (w: any, n: number, s: number) =>
    pickUniqueOptions(seeded(pool.filter((x) => x.slug !== w.slug), s).map((x) => x.word), n, w.word);
  const wrongEnglish = (w: any, n: number, s: number) =>
    pickUniqueOptions(seeded(pool.filter((x) => x.slug !== w.slug), s).map((x) => x.english), n, w.english);

  // Listening ×4 — hear it, choose the meaning
  pick(pool, flavour.listen, seed + 1).forEach((w, i) => rounds.push({
    kind: "choice", instruction: "Listen. What does it mean?",
    prompt: " Tap to listen again.", speak: w.word, english: w.english, targetText: w.word,
    options: seeded([w.english, ...wrongEnglish(w, 3, seed + i)], seed + i),
    answer: w.english, why: `“${w.word}” means “${w.english}”.`,
  }));
  // Speaking ×4 — say the line out loud (mic check, tolerant)
  pick(lines.length ? lines : pool.map((w) => ({ target: w.word, english: w.english })), flavour.speak, seed + 2)
    .forEach((l: any, i: number) => {
      const v = varyLine(l, pool, lang, seed + 40 + i);
      const line = v ?? l;
      rounds.push({
        kind: "speak", varied: !!v,
        instruction: v ? "New twist! Say this out loud."
          : "Say this out loud.",
        prompt: " Say this:", say: line.target, english: line.english,
      });
    });
  // Word arranging ×4 — build the sentence
  const sentences = lines.filter((l: any) => l.target.split(/\s+/).length >= 2 && l.target.split(/\s+/).length <= 9);
  // No card-example fallback: those sentences were never taught.
  pick(sentences, flavour.order, seed + 3)
    .forEach((line: any, i: number) => {
      const v = varyLine(line, pool, lang, seed + 60 + i);
      const l = v ?? line;
      const clean = l.target.replace(/[.!?]+$/, "");
      rounds.push({ kind: "order", varied: !!v,
        instruction: v ? "New twist! Make this sentence."
          : "Make this sentence.",
        prompt: " Make this sentence:", english: l.english,
        words: seeded(clean.split(/\s+/), seed + i), answer: clean, why: l.target });
    });
  // Matching ×2 + memory flip ×1
  if (roleIdx < 6 || roleIdx === 11) {
    rounds.push({ kind: "match", instruction: "Tap the matching pairs.", pairs: uniquePairs(pool, 4, seed + 4) });
    rounds.push({ kind: "match", audio: true, instruction: "Listen. Tap the matching pairs.", pairs: uniquePairs(pool, 4, seed + 5) });
    rounds.push({ kind: "flip", instruction: "Find the pairs.", pairs: uniquePairs(pool, 4, seed + 6) });
  }
  // Choosing ×4 — meaning both directions
  pick(pool, Math.ceil(flavour.choice / 2), seed + 7).forEach((w, i) => rounds.push({
    kind: "choice", instruction: "What does this word mean?",
    prompt: `“${w.word}”`, speak: w.word, english: w.english, targetText: w.word,
    options: seeded([w.english, ...wrongEnglish(w, 3, seed + i)], seed + i), answer: w.english, why: `“${w.word}” means “${w.english}”.`,
  }));
  pick(pool, Math.floor(flavour.choice / 2), seed + 8).forEach((w, i) => rounds.push({
    kind: "choice", instruction: `How do you say this in ${lang === "de" ? "German" : "French"}?`,
    prompt: `“${w.english}”`, english: w.english, targetText: w.word,
    options: seeded([w.word, ...wrongWords(w, 3, seed + i)], seed + i), answer: w.word, why: `“${w.english}” is “${w.word}”.`,
  }));
  // Grammar / dialogue choice ×3 (unit exercises, else dialogue meaning)
  if (exercises.length) {
    pick(exercises, Math.min(3, exercises.length), seed + 9).forEach((e) => rounds.push({
      kind: "choice", instruction: "Read.",
      prompt: e.prompt, options: uniqueOptions(e.options, e.answer), answer: e.answer, why: e.explanation, targetText: e.answer,
    }));
  }
  while (rounds.length < 21 && lines.length) {
    const d = pick(lines, 1, seed + rounds.length)[0];
    const wrong = pickUniqueOptions(seeded(lines.filter((x: any) => normOption(x.target) !== normOption(d.target)), seed + rounds.length).map((x: any) => x.target), 3, d.target);
    if (wrong.length < 3) break;
    rounds.push({ kind: "choice", instruction: "How does Pip say this?",
      prompt: ` “${d.english}”`, english: d.english, targetText: d.target,
      options: seeded([d.target, ...wrong], seed + rounds.length), answer: d.target, why: `“${d.english}” is “${d.target}”.` });
  }
  // Cloze pattern questions ×3 — taught sentence, missing taught word:
  // apply the pattern in context, not copy the identical line.
  pick(lines, Math.min(6, lines.length), seed + 11).forEach((l: any, i: number) => {
    if (rounds.filter((r) => r.varied && r.kind === "choice").length >= 3) return;
    const c = clozeRound(l, pool, lang, seed + 80 + i);
    if (c) rounds.push(c);
  });
  // Hard fill-the-blank ×2 — type the missing taught word, no options
  pick(lines, Math.min(6, lines.length), seed + 12).forEach((l: any, i: number) => {
    if (rounds.filter((r) => r.kind === "fill").length >= 2) return;
    const f = fillRound(l, pool, lang, seed + 120 + i);
    if (f) rounds.push(f);
  });
  // Tap what you hear ×2 — audio sentence, word bank with extra words
  pick(sentences, 2, seed + 13).forEach((line: any, i: number) => {
    const words = line.target.replace(/[.!?]+$/, "").split(/\s+/)
      .filter((w: string) => /[\p{L}\d]/u.test(w));
    const clean = words.join(" ");
    const extras = pickUniqueOptions(
      seeded(pool, seed + 140 + i).map((w) => w.word.replace(/^(der|die|das|le|la|les|l')\s+/i, "").split(/\s+/)[0]),
      3, words.join(" ")).filter((w) => !words.some((x: string) => normOption(x) === normOption(w)));
    rounds.push({ kind: "hear", instruction: "Tap what you hear.",
      prompt: "Listen, then tap the words in order.", speak: line.target,
      english: line.english, targetText: line.target,
      words: seeded([...words, ...extras], seed + 150 + i), answer: clean, why: line.target });
  });
  // Typing ×3 — write the word (short taught items only)
  pick(pool.filter((w) => w.word.split(/\s+/).length <= 3), flavour.type, seed + 10).forEach((w) => rounds.push({
    kind: "type", instruction: `Type this word in ${lang === "de" ? "German" : "French"}.`,
    prompt: `“${w.english}”`, english: w.english,
    answer: w.word, why: `“${w.english}” is “${w.word}”.`,
  }));
  // Article race top-up to 24
  const nouns = pool.map((w) => ({ w, a: articleOf(w.word, lang) })).filter((x) => x.a);
  let ti = 0;
  while (rounds.length < 24 && nouns.length) {
    const { w, a } = pick(nouns, 1, seed + 20 + ti)[0]; ti += 1;
    rounds.push({ kind: "choice", instruction: "Which little word goes in front?",
      prompt: ` ___ ${a!.noun}`, speak: w.word, english: w.english, targetText: w.word,
      options: lang === "de" ? ["der", "die", "das"] : ["le", "la"], answer: a!.article,
      why: `It is “${w.word}”. Learn the little word and the noun together, like one word.` });
  }
  // Final top-up (early Pre-A1 has few nouns): taught-word meaning
  // choices in varied direction until exactly 24 — still taught-only.
  while (rounds.length < 24 && pool.length >= 4) {
    const w = pick(pool, 1, seed + 200 + ti)[0]; ti += 1;
    rounds.push(ti % 2 ? {
      kind: "choice", instruction: "What does this mean?",
      prompt: `“${w.word}”`, speak: w.word, english: w.english, targetText: w.word,
      options: seeded([w.english, ...wrongEnglish(w, 3, seed + ti)], seed + ti),
      answer: w.english, why: `“${w.word}” means “${w.english}”.`,
    } : {
      kind: "choice", instruction: `How do you say this in ${lang === "de" ? "German" : "French"}?`,
      prompt: `“${w.english}”`, english: w.english, targetText: w.word,
      options: seeded([w.word, ...wrongWords(w, 3, seed + ti)], seed + ti),
      answer: w.word, why: `“${w.english}” is “${w.word}”.`,
    });
  }
  // 70/30 task rule: 17 recent + 7 earlier (of 24) when earlier
  // lessons exist; early lessons use what's available (mostly recent).
  const recentCount = earlierLines.length >= 7 ? 17 : 24;
  const mustHave: Round[] = [];
  for (const pred of [
    (r: Round) => r.kind === "match" && !r.audio,
    (r: Round) => r.kind === "match" && !!r.audio,
    (r: Round) => r.kind === "fill",
    (r: Round) => r.kind === "hear",
  ]) { const hit = rounds.find((r) => pred(r) && !mustHave.includes(r)); if (hit) mustHave.push(hit); }
  const recentRounds = [...mustHave, ...seeded(rounds.filter((r) => !mustHave.includes(r)), seed)]
    .slice(0, recentCount).map((r) => ({ ...r, band: "recent" as const }));
  const earlierRounds: Round[] = [];
  if (earlierLines.length >= 7) {
    const chosen = pick(earlierLines, 7, seed + 500);
    chosen.forEach((l: any, i: number) => {
      const kind = i % 3;
      if (kind === 1 && l.target.split(/\s+/).length >= 2 && l.target.split(/\s+/).length <= 9) {
        const clean = l.target.replace(/[.!?]+$/, "");
        earlierRounds.push({ kind: "order", band: "earlier", instruction: "Old friend! Make this sentence.",
          prompt: " Make this sentence:", english: l.english,
          words: seeded(clean.split(/\s+/), seed + 600 + i), answer: clean, why: l.target });
      } else if (kind === 2) {
        earlierRounds.push({ kind: "speak", band: "earlier", instruction: "Old friend! Say this out loud.",
          prompt: " Say this:", say: l.target, english: l.english });
      } else {
        const wrong = pickUniqueOptions(seeded(earlierLines.filter((x: any) =>
          normOption(x.english) !== normOption(l.english)), seed + 700 + i).map((x: any) => x.english), 3, l.english);
        earlierRounds.push({ kind: "choice", band: "earlier", instruction: "Old friend! What does this mean?",
          prompt: `“${l.target}”`, speak: l.target, english: l.english, targetText: l.target,
          options: seeded([l.english, ...wrong], seed + 700 + i), answer: l.english,
          why: `“${l.target}” means “${l.english}”.` });
      }
    });
  }
  const base = seeded([...recentRounds, ...earlierRounds], seed + 900).slice(0, 24).map(annotateRound);
  return {
    id: `${lessonSlug}:act:lesson`, unitIndex: unitIdx, type: "lesson-activity",
    icon: "game", title: `Activity — ${title}`,
    trick: TRICKS["article-race"][lang],
    // Mistake review (Dev, 2026-12-25): up to 3 due items from earlier
    // lessons, varied form, replacing rounds — total stays 24.
    rounds: injectReviews(base, reviews, lang, seed),
    lessonSlug,
    lessonOrder: serialLessons(lang).findIndex((l) => l.slug === lessonSlug),
  };
}

/**
 * Boss tests (deep course, Dev 2026-12-25): unit boss = 20 mixed
 * questions from the whole unit + earlier units; level boss = 30 from
 * all 8 units of the level; Pre-A1 boss = 15. First-try scoring in
 * ActivityGame (boss mode), pass 80%. Retry uses a new attempt seed =
 * different questions. Feels like a boss-level game, not an exam:
 * Pip cheers, no timer, no punishment, repair round on fail.
 */
export function bossActivityFor(lang: LangCode, slug: string, attempt = 0): Activity | null {
  const { preA1, units } = curriculumFor(lang);
  const lessons = serialLessons(lang);
  const lesson = lessons.find((l) => l.slug === slug);
  if (!lesson) return null;
  const scope = lesson.bossScope as string;
  const unitIdx: number = lesson.unitIndex;
  const seed = (unitIdx + 5) * 31337 + attempt * 104729 + (lang === "fr" ? 11 : 0);
  const total = scope === "level" ? 30 : scope === "pre" ? 15 : 20;
  // Serial rule: boss covers only material taught up to this unit.
  const pool = taughtCards(lang, unitIdx).words;
  const unitRange = scope === "level"
    ? (units ?? []).slice(Math.floor(unitIdx / 8) * 8, Math.floor(unitIdx / 8) * 8 + 8)
    : scope === "pre" ? [] : (units ?? []).slice(Math.max(0, unitIdx - 2), unitIdx + 1);
  const lines: { target: string; english: string }[] = scope === "pre"
    ? (preA1 ?? []).flatMap((l: any) => (l.examples ?? []).map((e: any) => ({ target: e.target, english: e.english })))
    : unitRange.flatMap((u: any) => [...(u.dialogue ?? []), ...(u.grammar?.examples ?? [])]
        .map((d: any) => ({ target: d.target, english: d.english })));
  const cleanLines = lines.filter((l) => l.target && l.english);
  const exercises: any[] = unitRange.flatMap((u: any) => (u.exercises ?? [])
    .filter((e: any) => e.options?.length && e.answer && e.options.includes(e.answer)));
  const rounds: Round[] = [];
  const wrongEnglish = (w: any, n: number, sd: number) =>
    pickUniqueOptions(seeded(pool.filter((x) => x.slug !== w.slug), sd).map((x) => x.english), n, w.english);
  const wrongWords = (w: any, n: number, sd: number) =>
    pickUniqueOptions(seeded(pool.filter((x) => x.slug !== w.slug), sd).map((x) => x.word), n, w.word);
  const nListen = Math.round(total * 0.25), nChoice = Math.round(total * 0.3),
    nOrder = Math.round(total * 0.2), nType = Math.round(total * 0.15);
  pick(pool, nListen, seed + 1).forEach((w, i) => rounds.push({
    kind: "choice", instruction: " Boss: Listen. What does it mean?",
    prompt: " Tap to listen again.", speak: w.word, english: w.english, targetText: w.word,
    options: seeded([w.english, ...wrongEnglish(w, 3, seed + i)], seed + i),
    answer: w.english, why: `“${w.word}” means “${w.english}”.` }));
  pick(pool, nChoice, seed + 2).forEach((w, i) => rounds.push(i % 2 ? {
    kind: "choice", instruction: ` Boss: How do you say this in ${lang === "de" ? "German" : "French"}?`,
    prompt: `“${w.english}”`, english: w.english, targetText: w.word,
    options: seeded([w.word, ...wrongWords(w, 3, seed + i)], seed + i),
    answer: w.word, why: `“${w.english}” is “${w.word}”.`,
  } : {
    kind: "choice", instruction: " Boss: What does this mean?",
    prompt: `“${w.word}”`, speak: w.word, english: w.english, targetText: w.word,
    options: seeded([w.english, ...wrongEnglish(w, 3, seed + i)], seed + i),
    answer: w.english, why: `“${w.word}” means “${w.english}”.`,
  }));
  const sentences = cleanLines.filter((l) => l.target.split(/\s+/).length >= 2 && l.target.split(/\s+/).length <= 9);
  pick(sentences, nOrder, seed + 3)
    .forEach((line: any, i: number) => {
      const v = varyLine(line, pool, lang, seed + 70 + i);
      const l = v ?? line;
      const clean = l.target.replace(/[.!?]+$/, "");
      rounds.push({ kind: "order", varied: !!v,
        instruction: v ? " Boss: New twist! Make this sentence." : " Boss: Make this sentence.",
        prompt: " Make this sentence:", english: l.english,
        words: seeded(clean.split(/\s+/), seed + i), answer: clean, why: l.target });
    });
  pick(pool.filter((w) => w.word.split(/\s+/).length <= 3), nType, seed + 4).forEach((w) => rounds.push({
    kind: "type", instruction: ` Boss: Type this word in ${lang === "de" ? "German" : "French"}.`,
    prompt: `“${w.english}”`, english: w.english, answer: w.word,
    why: `“${w.english}” is “${w.word}”.` }));
  if (exercises.length) pick(exercises, Math.min(4, exercises.length), seed + 5)
    .forEach((e) => rounds.push({
      kind: "choice", instruction: " Boss: Read.",
      prompt: e.prompt, options: uniqueOptions(e.options, e.answer), answer: e.answer, why: e.explanation, targetText: e.answer }));
  let ti = 0;
  while (rounds.length < total && cleanLines.length) {
    const d = pick(cleanLines, 1, seed + 50 + ti)[0]; ti += 1;
    const wrong = pickUniqueOptions(seeded(cleanLines.filter((x) => normOption(x.target) !== normOption(d.target)), seed + 50 + ti).map((x) => x.target), 3, d.target);
    if (wrong.length < 3) break;
    rounds.push({ kind: "choice", instruction: " Boss: How does Pip say this?",
      prompt: ` “${d.english}”`, english: d.english, targetText: d.target,
      options: seeded([d.target, ...wrong], seed + 50 + ti), answer: d.target,
      why: `“${d.english}” is “${d.target}”.` });
  }
  while (rounds.length < total && pool.length >= 4) {
    const w = pick(pool, 1, seed + 300 + ti)[0]; ti += 1;
    rounds.push({ kind: "choice", instruction: " Boss: What does this mean?",
      prompt: `“${w.word}”`, speak: w.word, english: w.english, targetText: w.word,
      options: seeded([w.english, ...wrongEnglish(w, 3, seed + ti)], seed + ti),
      answer: w.english, why: `“${w.word}” means “${w.english}”.` });
  }
  const repairSlug = scope === "pre" ? `${lang}:pre:${(preA1 ?? [])[1]?.slug ?? ""}`
    : `${lang}:u${unitIdx + 1}:l12`;
  return {
    id: `${slug}:act:lesson`, unitIndex: unitIdx, type: "boss-test",
    icon: "crown", title: lesson.title, trick: "Boss trick: say every answer out loud first. Your mouth remembers!",
    rounds: seeded(rounds, seed).slice(0, total).map(annotateRound),
    lessonSlug: slug, lessonOrder: lessons.findIndex((l) => l.slug === slug),
    boss: true, passPct: 80,
    repairHref: `/learn/lesson/${encodeURIComponent(repairSlug)}`,
    repairLabel: scope === "level" ? "Quick repair: Mastery game of the last unit"
      : "Quick repair: Mastery game, then try the Boss again",
  };
}
