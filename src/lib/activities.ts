import { cardsFor, curriculumFor, type LangCode } from "@/lib/content";

/**
 * Fun activities woven into the serial path (Dev, 2026-12-25): at least 30
 * per language across A1+A2 — 2 per unit × 16 units + 2 Pre-A1 = 34.
 * Every activity is generated ONLY from material already taught by that
 * point (the unit's own dialogue/exercises + vocabulary up to that level),
 * with a "loophole/trick" tip that makes the hard bit easy — e.g. German
 * noun endings that always reveal the gender. Instant feedback, Pip
 * reactions and +10 XP live in the client (ActivityGame).
 */
export type Round =
  | { kind: "choice"; prompt: string; speak?: string; options: string[]; answer: string; why?: string }
  | { kind: "match"; pairs: [string, string][] }
  | { kind: "order"; prompt: string; words: string[]; answer: string; why?: string }
  | { kind: "flip"; pairs: [string, string][] }
  | { kind: "speak"; prompt: string; say: string; english: string }
  | { kind: "type"; prompt: string; answer: string; why?: string };
export type Activity = {
  id: string; unitIndex: number; // -1 = Pre-A1, 0..15 = units 1..16
  type: string; icon: string; title: string; trick: string; rounds: Round[];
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

const TYPES = [
  { type: "matching", icon: "🧩", title: "Matching pairs" },
  { type: "article-race", icon: "🏁", title: "Tap-the-article race" },
  { type: "listen-choose", icon: "🎧", title: "Listen & choose" },
  { type: "sentence-order", icon: "🧱", title: "Sentence builder" },
  { type: "odd-one-out", icon: "🕵️", title: "Odd one out" },
  { type: "dialogue-complete", icon: "💬", title: "Dialogue completion" },
  { type: "memory-flip", icon: "🃏", title: "Memory flip" },
  { type: "speed-round", icon: "⚡", title: "Speed round" },
  { type: "word-building", icon: "🔤", title: "Word building" },
  { type: "picture-choice", icon: "🖼️", title: "Picture choice" },
] as const;

const TRICKS: Record<string, Record<LangCode, string>> = {
  "matching": { de: "Trick: say each pair out loud — your ear remembers what your eyes forget.", fr: "Trick: say each pair out loud — your ear remembers what your eyes forget." },
  "article-race": {
    de: "Loophole! Endings betray the gender: -ung, -heit, -keit, -ion, -ei are ALWAYS die. -chen, -lein are ALWAYS das. -er (person/machine) and -ig/-ich/-ismus are usually der. And plural is always die — free marks!",
    fr: "Loophole! Endings betray the gender: -tion, -sion, -té, -ette, -ence are almost always la. -age, -ment, -eau, -isme are almost always le. Plural is always les — free marks!",
  },
  "listen-choose": { de: "Trick: don't translate word by word — catch the one word you know, the rest follows.", fr: "Trick: don't translate word by word — catch the one word you know, the rest follows." },
  "sentence-order": {
    de: "Loophole: the verb is king and sits in position 2. Find the verb first, the rest lines up around it.",
    fr: "Loophole: French order is mostly Subject → Verb → Object, just like English. Build it in English order first.",
  },
  "odd-one-out": { de: "Trick: three belong to one family (same theme or same article) — hunt the family, the stranger pops out.", fr: "Trick: three belong to one family (same theme or same article) — hunt the family, the stranger pops out." },
  "dialogue-complete": { de: "Trick: natives answer with chunks, not grammar rules. Pick the chunk that sounds like real life.", fr: "Trick: natives answer with chunks, not grammar rules. Pick the chunk that sounds like real life." },
  "memory-flip": { de: "Trick: make a silly picture in your head linking word + meaning. Silly = sticky.", fr: "Trick: make a silly picture in your head linking word + meaning. Silly = sticky." },
  "speed-round": { de: "Trick: first instinct is usually right. Fast and wrong beats slow and frozen — Pip forgives!", fr: "Trick: first instinct is usually right. Fast and wrong beats slow and frozen — Pip forgives!" },
  "word-building": { de: "Loophole: German builds Lego words — split long words into pieces you already know.", fr: "Loophole: split the word into sounds you know — French spelling hides familiar sounds." },
  "picture-choice": { de: "Trick: picture first, word second. If you can see it, you can say it.", fr: "Trick: picture first, word second. If you can see it, you can say it." },
};

const EMOJI: [RegExp, string][] = [
  [/dog|hund|chien/i, "🐶"], [/cat|katze|chat/i, "🐱"], [/house|haus|maison/i, "🏠"],
  [/coffee|kaffee|café/i, "☕"], [/water|wasser|eau/i, "💧"], [/book|buch|livre/i, "📖"],
  [/car|auto|voiture/i, "🚗"], [/train|zug/i, "🚆"], [/bread|brot|pain/i, "🍞"],
  [/apple|apfel|pomme/i, "🍎"], [/school|schule|école/i, "🏫"], [/friend|freund|ami/i, "🧑‍🤝‍🧑"],
  [/family|familie|famille/i, "👨‍👩‍👧"], [/sun|sonne|soleil/i, "☀️"], [/rain|regen|pluie/i, "🌧️"],
  [/doctor|arzt|médecin/i, "🩺"], [/money|geld|argent/i, "💶"], [/time|zeit|heure/i, "⏰"],
  [/food|essen|nourriture/i, "🍽️"], [/city|stadt|ville/i, "🏙️"], [/phone|telefon|téléphone/i, "📱"],
  [/key|schlüssel|clé/i, "🔑"], [/door|tür|porte/i, "🚪"], [/table|tisch/i, "🪑"],
  [/child|kind|enfant/i, "🧒"], [/man|mann|homme/i, "👨"], [/woman|frau|femme/i, "👩"],
  [/bird|vogel|oiseau/i, "🐦"], [/fish|fisch|poisson/i, "🐟"], [/tree|baum|arbre/i, "🌳"],
];
const emojiFor = (w: string, en: string) => EMOJI.find(([re]) => re.test(w) || re.test(en))?.[1];

function articleOf(word: string, lang: LangCode): { article: string; noun: string } | null {
  const m = word.trim().match(/^(der|die|das|le|la|les|l')\s*(.+)$/i);
  if (!m) return null;
  const article = m[1].toLowerCase();
  if (lang === "de" && !["der", "die", "das"].includes(article)) return null;
  if (lang === "fr" && !["le", "la"].includes(article)) return null; // l'/les hide gender — skip in race
  return { article, noun: m[2] };
}

export function activitiesFor(lang: LangCode): Activity[] {
  const { preA1, units } = curriculumFor(lang);
  const words = cardsFor(lang).filter((c) => c.kind === "word");
  const out: Activity[] = [];

  const vocabUpTo = (unitIdx: number) => {
    // Serial guarantee: an activity only draws words from the share of the
    // course already reached — A1 unit k gets the first (k+1)/8 of A1 words,
    // A2 unit k gets all A1 + first (k-7)/8 of A2. B1+ words never leak in.
    const a1 = words.filter((w) => w.level === "A1");
    const a2 = words.filter((w) => w.level === "A2");
    if (unitIdx < 0) return a1.slice(0, 60); // pre-A1 on-ramp: first words only
    if (unitIdx < 8) return a1.slice(0, Math.max(40, Math.ceil((a1.length * (unitIdx + 1)) / 8)));
    return [...a1, ...a2.slice(0, Math.ceil((a2.length * (unitIdx - 7)) / 8))];
  };

  function build(typeIdx: number, unitIdx: number, unit: any, slot: number): Activity {
    const t = TYPES[typeIdx % TYPES.length];
    const seed = (unitIdx + 2) * 100 + slot * 17 + (lang === "fr" ? 7 : 0);
    const pool = vocabUpTo(Math.max(unitIdx, 0));
    const dialogue: any[] = unit?.dialogue ?? [];
    const exercises: any[] = (unit?.exercises ?? []).filter((e: any) => e.options?.length && e.answer);
    const rounds: Round[] = [];
    const wordPairs = (n: number, s: number): [string, string][] =>
      pick(pool, n, s).map((w) => [w.word, w.english] as [string, string]);

    switch (t.type) {
      case "matching":
        rounds.push({ kind: "match", pairs: wordPairs(5, seed) });
        break;
      case "memory-flip":
        rounds.push({ kind: "flip", pairs: wordPairs(4, seed) });
        break;
      case "article-race": {
        const nouns = pool.map((w) => ({ w, a: articleOf(w.word, lang) })).filter((x) => x.a);
        const options = lang === "de" ? ["der", "die", "das"] : ["le", "la"];
        pick(nouns, 6, seed).forEach(({ w, a }) => rounds.push({
          kind: "choice", prompt: `___ ${a!.noun}  (${w.english})`, speak: w.word,
          options, answer: a!.article,
          why: `It's ${w.word} — learn noun + article as one chunk.`,
        }));
        break;
      }
      case "listen-choose":
        pick(pool, 5, seed).forEach((w, i) => {
          const wrong = pick(pool.filter((x) => x.slug !== w.slug), 3, seed + i).map((x) => x.english);
          rounds.push({ kind: "choice", prompt: "🎧 What did Pip say?", speak: w.word,
            options: seeded([w.english, ...wrong], seed + i), answer: w.english, why: `${w.word} = ${w.english}` });
        });
        break;
      case "speed-round":
        pick(pool, 6, seed).forEach((w, i) => {
          const wrong = pick(pool.filter((x) => x.slug !== w.slug), 3, seed + i).map((x) => x.word);
          rounds.push({ kind: "choice", prompt: `⚡ Fast! “${w.english}” = ?`,
            options: seeded([w.word, ...wrong], seed + i), answer: w.word });
        });
        break;
      case "picture-choice": {
        const withEmoji = pool.map((w) => ({ w, e: emojiFor(w.word, w.english) })).filter((x) => x.e);
        pick(withEmoji.length >= 4 ? withEmoji : pool.map((w) => ({ w, e: "⭐" })), 5, seed).forEach(({ w, e }, i) => {
          const wrong = pick(pool.filter((x) => x.slug !== w.slug), 3, seed + i).map((x) => x.word);
          rounds.push({ kind: "choice", prompt: `${e}  (${w.english}) — say it!`, speak: w.word,
            options: seeded([w.word, ...wrong], seed + i), answer: w.word });
        });
        break;
      }
      case "odd-one-out": {
        const byTheme = new Map<string, typeof pool>();
        pool.forEach((w) => { const a = byTheme.get(w.theme) ?? []; a.push(w); byTheme.set(w.theme, a); });
        const themes = [...byTheme.entries()].filter(([, a]) => a.length >= 3);
        pick(themes, 4, seed).forEach(([theme, arr], i) => {
          const trio = pick(arr, 3, seed + i);
          const stranger = pick(pool.filter((w) => w.theme !== theme), 1, seed + i)[0];
          if (!stranger) return;
          rounds.push({ kind: "choice", prompt: "🕵️ Which one does NOT belong?",
            options: seeded([...trio.map((w) => w.word), stranger.word], seed + i),
            answer: stranger.word, why: `The others are all “${theme}”. ${stranger.word} = ${stranger.english}.` });
        });
        break;
      }
      case "sentence-order": {
        const lines = dialogue.map((d) => d.target).filter((s: string) => s && s.split(/\s+/).length >= 3 && s.split(/\s+/).length <= 8);
        pick(lines.length ? lines : pool.map((w) => w.example).filter(Boolean), 4, seed).forEach((line: string, i) => {
          const clean = line.replace(/[.!?]+$/, "");
          rounds.push({ kind: "order", prompt: "🧱 Build the sentence:", words: seeded(clean.split(/\s+/), seed + i),
            answer: clean, why: line });
        });
        break;
      }
      case "dialogue-complete": {
        if (exercises.length) {
          pick(exercises, Math.min(5, exercises.length), seed).forEach((e) => rounds.push({
            kind: "choice", prompt: e.prompt, options: e.options, answer: e.answer, why: e.explanation,
          }));
        } else {
          pick(dialogue, 4, seed).forEach((d, i) => {
            const wrong = pick(dialogue.filter((x) => x.target !== d.target), 3, seed + i).map((x) => x.target);
            rounds.push({ kind: "choice", prompt: `💬 “${d.english}” — how does Pip say it?`,
              options: seeded([d.target, ...wrong], seed + i), answer: d.target });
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
          rounds.push({ kind: "order", prompt: `🔤 Build the word for “${w.english}”:`,
            words: letters, answer: bare.replace(/\s/g, ""), why: w.word });
        });
        break;
      }
    }
    return {
      id: `${lang}:act:${unitIdx}:${slot}`, unitIndex: unitIdx, type: t.type, icon: t.icon,
      title: t.title, trick: TRICKS[t.type][lang], rounds: rounds.filter(Boolean),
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
export function lessonActivityFor(lang: LangCode, lessonSlug: string): Activity | null {
  const { preA1, units } = curriculumFor(lang);
  const words = cardsFor(lang).filter((c) => c.kind === "word");
  const a1 = words.filter((w) => w.level === "A1");
  const a2 = words.filter((w) => w.level === "A2");
  const poolUpTo = (unitIdx: number) =>
    unitIdx < 0 ? a1.slice(0, 60)
    : unitIdx < 8 ? a1.slice(0, Math.max(40, Math.ceil((a1.length * (unitIdx + 1)) / 8)))
    : [...a1, ...a2.slice(0, Math.ceil((a2.length * (unitIdx - 7)) / 8))];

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
  const pool = poolUpTo(unitIdx);
  const seed = (unitIdx + 3) * 1000 + roleIdx * 131 + (lang === "fr" ? 7 : 0);
  const dialogue: any[] = unit.dialogue ?? [];
  const examples: any[] = [...(unit.examples ?? []), ...(unit.grammar?.examples ?? [])]
    .map((e: any) => ({ target: e.target || e.german || e.french, english: e.english }))
    .filter((e: any) => e.target && e.english);
  const lines = [...dialogue.map((d: any) => ({ target: d.target, english: d.english })), ...examples]
    .filter((l: any) => l.target && l.english);
  const exercises: any[] = (unit.exercises ?? []).filter((e: any) => e.options?.length && e.answer);
  const rounds: Round[] = [];
  const wrongWords = (w: any, n: number, s: number) =>
    pick(pool.filter((x) => x.slug !== w.slug), n, s).map((x) => x.word);
  const wrongEnglish = (w: any, n: number, s: number) =>
    pick(pool.filter((x) => x.slug !== w.slug), n, s).map((x) => x.english);

  // Listening ×4 — hear it, choose the meaning
  pick(pool, 4, seed + 1).forEach((w, i) => rounds.push({
    kind: "choice", prompt: "🎧 Listen — what does it mean?", speak: w.word,
    options: seeded([w.english, ...wrongEnglish(w, 3, seed + i)], seed + i),
    answer: w.english, why: `${w.word} = ${w.english}`,
  }));
  // Speaking ×4 — say the line out loud (mic check, tolerant)
  pick(lines.length ? lines : pool.map((w) => ({ target: w.word, english: w.english })), 4, seed + 2)
    .forEach((l: any) => rounds.push({
      kind: "speak", prompt: "🎤 Say it out loud:", say: l.target, english: l.english,
    }));
  // Word arranging ×4 — build the sentence
  const sentences = lines.map((l: any) => l.target).filter((t: string) => t.split(/\s+/).length >= 3 && t.split(/\s+/).length <= 9);
  pick(sentences.length ? sentences : pool.map((w) => w.example).filter(Boolean), 4, seed + 3)
    .forEach((line: string, i: number) => {
      const clean = line.replace(/[.!?]+$/, "");
      rounds.push({ kind: "order", prompt: "🧱 Arrange the words:", words: seeded(clean.split(/\s+/), seed + i), answer: clean, why: line });
    });
  // Matching ×2 + memory flip ×1
  rounds.push({ kind: "match", pairs: pick(pool, 5, seed + 4).map((w) => [w.word, w.english] as [string, string]) });
  rounds.push({ kind: "match", pairs: pick(pool, 5, seed + 5).map((w) => [w.english, w.word] as [string, string]) });
  rounds.push({ kind: "flip", pairs: pick(pool, 4, seed + 6).map((w) => [w.word, w.english] as [string, string]) });
  // Choosing ×4 — meaning both directions
  pick(pool, 2, seed + 7).forEach((w, i) => rounds.push({
    kind: "choice", prompt: `What does “${w.word}” mean?`, speak: w.word,
    options: seeded([w.english, ...wrongEnglish(w, 3, seed + i)], seed + i), answer: w.english, why: `${w.word} = ${w.english}`,
  }));
  pick(pool, 2, seed + 8).forEach((w, i) => rounds.push({
    kind: "choice", prompt: `How do you say “${w.english}”?`,
    options: seeded([w.word, ...wrongWords(w, 3, seed + i)], seed + i), answer: w.word, why: `${w.word} = ${w.english}`,
  }));
  // Grammar / dialogue choice ×3 (unit exercises, else dialogue meaning)
  if (exercises.length) {
    pick(exercises, Math.min(3, exercises.length), seed + 9).forEach((e) => rounds.push({
      kind: "choice", prompt: e.prompt, options: e.options, answer: e.answer, why: e.explanation,
    }));
  }
  while (rounds.length < 21 && lines.length) {
    const d = pick(lines, 1, seed + rounds.length)[0];
    const wrong = pick(lines.filter((x: any) => x.target !== d.target), 3, seed + rounds.length).map((x: any) => x.target);
    if (wrong.length < 3) break;
    rounds.push({ kind: "choice", prompt: `💬 “${d.english}” — how does Pip say it?`,
      options: seeded([d.target, ...wrong], seed + rounds.length), answer: d.target });
  }
  // Typing ×3 — write the word
  pick(pool, 3, seed + 10).forEach((w) => rounds.push({
    kind: "type", prompt: `⌨️ Type it in ${lang === "de" ? "German" : "French"}: “${w.english}”`,
    answer: w.word, why: `${w.word} = ${w.english}`,
  }));
  // Article race top-up to 24
  const nouns = pool.map((w) => ({ w, a: articleOf(w.word, lang) })).filter((x) => x.a);
  let ti = 0;
  while (rounds.length < 24 && nouns.length) {
    const { w, a } = pick(nouns, 1, seed + 20 + ti)[0]; ti += 1;
    rounds.push({ kind: "choice", prompt: `🏁 ___ ${a!.noun}  (${w.english})`, speak: w.word,
      options: lang === "de" ? ["der", "die", "das"] : ["le", "la"], answer: a!.article,
      why: `It's ${w.word} — noun + article, one chunk.` });
  }
  return {
    id: `${lessonSlug}:act:lesson`, unitIndex: unitIdx, type: "lesson-activity",
    icon: "🎮", title: `Activity — ${title}`,
    trick: TRICKS["article-race"][lang],
    rounds: seeded(rounds, seed).slice(0, 24),
  };
}
