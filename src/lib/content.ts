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
import { normOption, pickUniqueOptions, uniqueOptions } from "./options";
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

// Merged ONCE. This spread used to run inside normVocab's per-row map:
// ~7,000 German rows each copying ~6,000 plural keys made every cold
// start take ~18-21s (measured 2026-12-28, local + live).
const GERMAN_PLURALS: Record<string, string> = {
  ...(germanPlurals as any), ...(germanPluralsB1 as any),
  ...(germanPluralsB2 as any), ...(germanPluralsC1 as any),
  ...(germanPluralsC2 as any),
};

function normVocab(rows: any[], lang: LangCode, key: string): Card[] {
  return rows.map((v) => ({
    slug: `${lang}:${v.id}`, language: lang, word: v[key], spoken: v.spoken ?? v[key],
    english: v.english, example: v.example ?? "", level: v.level ?? "A1", theme: v.theme ?? "General",
    register: v.register ?? "neutral", examSafe: v.examSafe ?? true, kind: "word" as const,
    plural: lang === "de" ? GERMAN_PLURALS[v[key]] : undefined,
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
  kind: "onramp" | "dialogue" | "grammar" | "listening" | "words" | "mission" | "review" | "dictation" | "speaking" | "reading" | "writing" | "combos" | "mastery" | "boss";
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
  const others = lines.filter((l) => l !== focus && l.english && normOption(l.english) !== normOption(focus.english));
  const distractors = pickUniqueOptions(rotated(others, seed, others.length).map((l) => l.english), 2, focus.english);
  const options = [...distractors];
  options.splice(seed % (options.length + 1), 0, focus.english);
  return {
    prompt: `What does this mean? “${focus.target}”`,
    options, answer: focus.english,
    explanation: `“${focus.target}” = “${focus.english}”`,
  };
}

/** Teach sentences (Dev, 2026-12-29): EVERY lesson teaches 8–10
 *  sentences (min 7 new), not 3. Pool = unit dialogue + grammar
 *  examples + unit examples, unique; rotated per lesson role so
 *  consecutive lessons do not show the identical set. */
export function teachSentencesFor(u: any, seed: number) {
  const seen = new Set<string>(); const pool: any[] = [];
  for (const x of [...(u.dialogue ?? []), ...(u.grammar?.examples ?? []), ...(u.examples ?? [])]) {
    const t = x.target || x.german || x.french;
    if (!t || seen.has(String(t).toLowerCase())) continue;
    seen.add(String(t).toLowerCase());
    pool.push({ speaker: x.speaker, target: t, english: x.english });
  }
  return rotated(pool, pool.length ? (seed * 3) % pool.length : 0, 10);
}
/** Pre-A1 teach sentences (Dev, 2026-12-29): every on-ramp lesson
 *  TEACHES 10 real target-language sentences with meanings — never an
 *  English instruction/prompt ("Say ten sentences...") in place of
 *  sentences the learner has not been taught yet. Lesson 1 = the
 *  essential first sentences; later lessons match their topic. */
const PRE_SENTENCES: Record<LangCode, { target: string; english: string }[][]> = {
  de: [
    [
      { target: "Hallo! Wie geht es dir?", english: "Hello! How are you?" },
      { target: "Mir geht es gut, danke.", english: "I am fine, thanks." },
      { target: "Ich heiße Anna.", english: "My name is Anna." },
      { target: "Ich komme aus Indien.", english: "I come from India." },
      { target: "Ich wohne in Berlin.", english: "I live in Berlin." },
      { target: "Ich lerne Deutsch.", english: "I am learning German." },
      { target: "Das ist mein Buch.", english: "That is my book." },
      { target: "Der Kaffee ist heiß.", english: "The coffee is hot." },
      { target: "Die Stadt ist groß.", english: "The city is big." },
      { target: "Bis morgen!", english: "See you tomorrow!" },
    ],
    [
      { target: "Der Tisch ist neu.", english: "The table is new." },
      { target: "Die Tür ist offen.", english: "The door is open." },
      { target: "Das Haus ist klein.", english: "The house is small." },
      { target: "Der Apfel ist rot.", english: "The apple is red." },
      { target: "Die Stadt ist groß.", english: "The city is big." },
      { target: "Das Buch ist gut.", english: "The book is good." },
      { target: "Der Kaffee ist heiß.", english: "The coffee is hot." },
      { target: "Die Schule ist nah.", english: "The school is near." },
      { target: "Das Wasser ist kalt.", english: "The water is cold." },
      { target: "Die Frau ist nett.", english: "The woman is nice." },
    ],
    [
      { target: "Wie heißt du?", english: "What is your name? (friendly)" },
      { target: "Wie heißen Sie?", english: "What is your name? (formal)" },
      { target: "Du bist nett.", english: "You are nice. (friendly)" },
      { target: "Sie sind nett.", english: "You are nice. (formal)" },
      { target: "Woher kommst du?", english: "Where do you come from? (friendly)" },
      { target: "Woher kommen Sie?", english: "Where do you come from? (formal)" },
      { target: "Sprichst du Deutsch?", english: "Do you speak German? (friendly)" },
      { target: "Sprechen Sie Deutsch?", english: "Do you speak German? (formal)" },
      { target: "Danke dir!", english: "Thanks to you! (friendly)" },
      { target: "Vielen Dank, Frau Müller.", english: "Thank you very much, Mrs Müller. (formal)" },
    ],
    [
      { target: "Das ist schön.", english: "That is beautiful." },
      { target: "Ich bin schon hier.", english: "I am already here." },
      { target: "Die Straße ist lang.", english: "The street is long." },
      { target: "Das Mädchen ist nett.", english: "The girl is nice." },
      { target: "Ich möchte einen Kaffee.", english: "I would like a coffee." },
      { target: "Fünf ist eine Zahl.", english: "Five is a number." },
      { target: "Das Frühstück ist gut.", english: "The breakfast is good." },
      { target: "Ich höre Musik.", english: "I listen to music." },
      { target: "Der Käse ist gut.", english: "The cheese is good." },
      { target: "Ich trinke Wasser.", english: "I drink water." },
    ],
    [
      { target: "Noch einmal, bitte.", english: "Once more, please." },
      { target: "Langsamer, bitte.", english: "More slowly, please." },
      { target: "Ich übe jeden Tag.", english: "I practise every day." },
      { target: "Ich spreche laut.", english: "I speak out loud." },
      { target: "Ich höre zuerst zu.", english: "I listen first." },
      { target: "Dann spreche ich.", english: "Then I speak." },
      { target: "Zehn Minuten sind genug.", english: "Ten minutes are enough." },
      { target: "Kleine Schritte sind gut.", english: "Small steps are good." },
      { target: "Fehler sind okay.", english: "Mistakes are okay." },
      { target: "Morgen übe ich wieder.", english: "Tomorrow I practise again." },
    ],
    [
      { target: "Lena lernt Deutsch.", english: "Lena is learning German." },
      { target: "Ich lerne Deutsch.", english: "I am learning German." },
      { target: "Das Haus ist klein.", english: "The house is small." },
      { target: "Heute lerne ich Deutsch.", english: "Today I am learning German." },
      { target: "Er trinkt Kaffee.", english: "He drinks coffee." },
      { target: "Wir wohnen in Berlin.", english: "We live in Berlin." },
      { target: "Sie liest ein Buch.", english: "She is reading a book." },
      { target: "Morgen fahren wir nach Hause.", english: "Tomorrow we are going home." },
      { target: "Das Kind spielt im Garten.", english: "The child is playing in the garden." },
      { target: "Ich spreche langsam.", english: "I speak slowly." },
    ],
  ],
  fr: [
    [
      { target: "Bonjour ! Comment ça va ?", english: "Hello! How are you?" },
      { target: "Je vais bien, merci.", english: "I am fine, thanks." },
      { target: "Je m'appelle Anna.", english: "My name is Anna." },
      { target: "Je viens d'Inde.", english: "I come from India." },
      { target: "J'habite à Paris.", english: "I live in Paris." },
      { target: "J'apprends le français.", english: "I am learning French." },
      { target: "C'est mon livre.", english: "That is my book." },
      { target: "Le café est chaud.", english: "The coffee is hot." },
      { target: "La ville est grande.", english: "The city is big." },
      { target: "À demain !", english: "See you tomorrow!" },
    ],
    [
      { target: "Le livre est nouveau.", english: "The book is new." },
      { target: "La table est grande.", english: "The table is big." },
      { target: "Un café, s'il vous plaît.", english: "A coffee, please." },
      { target: "Une maison est ici.", english: "A house is here." },
      { target: "Les livres sont bons.", english: "The books are good." },
      { target: "La ville est grande.", english: "The city is big." },
      { target: "Le café est chaud.", english: "The coffee is hot." },
      { target: "La porte est ouverte.", english: "The door is open." },
      { target: "Le chat est petit.", english: "The cat is small." },
      { target: "La femme est gentille.", english: "The woman is kind." },
    ],
    [
      { target: "Comment tu t'appelles ?", english: "What is your name? (friendly)" },
      { target: "Comment vous appelez-vous ?", english: "What is your name? (formal)" },
      { target: "Tu es gentil.", english: "You are kind. (friendly)" },
      { target: "Vous êtes gentil.", english: "You are kind. (formal)" },
      { target: "Tu viens d'où ?", english: "Where do you come from? (friendly)" },
      { target: "Vous venez d'où ?", english: "Where do you come from? (formal)" },
      { target: "Tu parles français ?", english: "Do you speak French? (friendly)" },
      { target: "Vous parlez français ?", english: "Do you speak French? (formal)" },
      { target: "Merci à toi !", english: "Thanks to you! (friendly)" },
      { target: "Merci beaucoup, Madame Martin.", english: "Thank you very much, Mrs Martin. (formal)" },
    ],
    [
      { target: "Un café, s'il vous plaît.", english: "A coffee, please." },
      { target: "C'est très bien.", english: "That is very good." },
      { target: "J'habite à Paris.", english: "I live in Paris." },
      { target: "Je parle français.", english: "I speak French." },
      { target: "Où est la gare ?", english: "Where is the station?" },
      { target: "Le thé est chaud.", english: "The tea is hot." },
      { target: "La fête est demain.", english: "The party is tomorrow." },
      { target: "C'est mon frère.", english: "That is my brother." },
      { target: "La leçon est facile.", english: "The lesson is easy." },
      { target: "Je suis prêt.", english: "I am ready." },
    ],
    [
      { target: "Encore une fois, s'il vous plaît.", english: "Once more, please." },
      { target: "Plus lentement, s'il vous plaît.", english: "More slowly, please." },
      { target: "Je pratique tous les jours.", english: "I practise every day." },
      { target: "Je parle à voix haute.", english: "I speak out loud." },
      { target: "J'écoute d'abord.", english: "I listen first." },
      { target: "Ensuite, je parle.", english: "Then I speak." },
      { target: "Dix minutes suffisent.", english: "Ten minutes are enough." },
      { target: "Les petits pas sont bons.", english: "Small steps are good." },
      { target: "Les erreurs sont normales.", english: "Mistakes are normal." },
      { target: "Demain, je pratique encore.", english: "Tomorrow I practise again." },
    ],
    [
      { target: "Léa apprend le français.", english: "Léa is learning French." },
      { target: "Je parle français.", english: "I speak French." },
      { target: "La maison est petite.", english: "The house is small." },
      { target: "Aujourd'hui, j'apprends le français.", english: "Today I am learning French." },
      { target: "Il boit un café.", english: "He drinks a coffee." },
      { target: "Nous habitons à Lyon.", english: "We live in Lyon." },
      { target: "Elle lit un livre.", english: "She is reading a book." },
      { target: "Demain, nous rentrons à la maison.", english: "Tomorrow we are going home." },
      { target: "L'enfant joue dans le jardin.", english: "The child is playing in the garden." },
      { target: "Je parle lentement.", english: "I speak slowly." },
    ],
  ],
};
export function buildRoleTask(lang: LangCode, u: any, ui: number, ri: number): RoleTask {
  const dialogue: any[] = u.dialogue ?? [];
  const exercises: any[] = u.exercises ?? [];
  const langName = lang === "de" ? "German" : "French";
  const choiceEx = exercises.filter((e) => Array.isArray(e.options) && e.options.length > 1 && e.type !== "order" && e.options.includes(e.answer));
  const typeEx = exercises.filter((e) => !e.options || e.type === "fill" || e.type === "order");
  const exQuestion = (pool: any[], offset: number, typeIt = false) => {
    const e = pool.length ? pool[(ui + offset) % pool.length] : null;
    return e ? { prompt: e.prompt, options: typeIt || !e.options ? undefined : e.type === "order" ? e.options : uniqueOptions(e.options, String(e.answer)),
      answer: String(e.answer), explanation: e.explanation, typeIt } : undefined;
  };
  switch (ri) {
    case 0: return {
      kind: "dialogue", icon: "chat", title: "Meet the talk",
      instruction: "First meet the people and the new words. Read the first lines, listen, then check what line 1 means.",
      lines: teachSentencesFor(u, ri),
      question: dialogue[0] ? meaningQuestion(dialogue, dialogue[0], ui) : undefined,
    };
    case 1: return {
      kind: "grammar", icon: "puzzle", title: `Rule detective: ${u.grammar?.title ?? "the easy rule"}`,
      instruction: "This lesson is about ONE rule. Look at the examples, find the pattern, then answer the rule question.",
      lines: teachSentencesFor(u, ri),
      question: exQuestion(choiceEx, 0),
    };
    case 2: {
      // Listening variant: start point rotates per unit, so the subset
      // and order of dialogue lines differ from unit to unit.
      const start = dialogue.length ? (ui * 2 + 1) % dialogue.length : 0;
      const lines = teachSentencesFor(u, ri);
      const order = lines.map((l: any) => dialogue.findIndex((d: any) => d.target === l.target) + 1).filter((n: number) => n > 0).join(" → ");
      const focus = lines[1] ?? lines[0];
      return {
        kind: "listening", icon: "headphones", title: "Listening challenge — ears first!",
        instruction: "Do NOT read first. Press play, listen to the whole talk, then answer. Open the words only after you tried.",
        lines, orderLabel: `Talk order in this unit: lines ${order}`,
        question: focus ? { ...meaningQuestion(dialogue, focus, ui + 2),
          prompt: "You heard the talk. What does the second line you heard mean?" } : undefined,
      };
    }
    case 3: return {
      kind: "words", icon: "letters", title: "More words — type it yourself",
      instruction: `Words about: ${(u.vocabThemes ?? []).join(" · ") || u.title}. No buttons this time — type the answer yourself.`,
      lines: teachSentencesFor(u, ri),
      question: exQuestion(typeEx.length ? typeEx : choiceEx, 1, typeEx.length > 0),
    };
    case 4: {
      const modelLine = dialogue.length ? dialogue[ui % dialogue.length] : null;
      const model: string = modelLine?.target ?? u.grammar?.examples?.[0]?.target ?? "";
      const keywords: string[] = [...new Set<string>(model.toLowerCase().replace(/[^\p{L}\s-]/gu, " ")
        .split(/\s+/).filter((w) => w.length > 3))].slice(0, 6);
      return {
        kind: "mission", icon: "pen", title: "Speaking + writing mission",
        lines: teachSentencesFor(u, ri),
        instruction: "Your real-life mission. First say it out loud, then write your own sentence — true for YOU.",
        writingPrompt: `Mission: ${u.mission} Now write 1–3 sentences in ${langName}. Start like the model sentence, then make it true for you.`,
        model, modelEnglish: modelLine?.english ?? u.grammar?.examples?.[0]?.english,
        keywords, speakPrompt: u.mission,
        checklist: ["I said it out loud first", "My sentence is true for me", "I used a word from this unit"],
      };
    }
    default: return {
      kind: "review", icon: "trophy", title: "Review + mistake clinic",
      lines: teachSentencesFor(u, ri),
      instruction: "Last lesson of the unit: check everything, fix one mistake, and prove the can-do.",
      question: exQuestion(choiceEx.length ? choiceEx : exercises, 2),
      checklist: [
        "I found and fixed one mistake",
        "I can do the mission without reading",
      ],
    };
  }
}


/**
 * DEEP course (Dev, 2026-12-25): 6 core lessons alone were too thin — a
 * fast child could click through A1+A2 in days with retention untested.
 * Each unit now has 6 extra SHORT practice lessons (L7–L12, ~5 minutes,
 * game/story/mission variety, no repeated text walls) + a boss-level
 * unit test; each level ends with a level boss. Guardrail: deepening
 * must never feel lengthy or boring — practice lessons show only their
 * own fun task + game, never the whole unit dialogue/grammar again.
 */
export const PRACTICE_ROLES = [
  { role: " Dictation detective", kind: "dictation", icon: "headphones",
    title: "Dictation detective", instruction: "Ears only! Listen to each line, catch the words, then type what you heard in the game. Slow replay is your friend " },
  { role: " Speaking mission", kind: "speaking", icon: "chat",
    title: "Speaking mission — your story", instruction: "Retell the unit story in your own words, out loud. No reading! Pip listens in the game." },
  { role: " Reading adventure", kind: "reading", icon: "book",
    title: "Reading adventure", instruction: "Read the talk like a little story. Who says what? What happens next? Answer in the game." },
  { role: " Writing workshop", kind: "writing", icon: "pen",
    title: "Writing workshop", instruction: "Write your own sentences with this unit's words — true for YOU. Short and fun, 1–3 sentences." },
  { role: " Mix-and-match combos", kind: "combos", icon: "shuffle",
    title: "Mix-and-match combos", instruction: "New combinations! Old words, new sentences — this is how real talking works." },
  { role: " Mastery game", kind: "mastery", icon: "crown",
    title: "Mastery game", instruction: "Everything from this unit, mixed like a game show. Beat it and the Boss level opens!" },
] as const;

export function buildDeepTask(lang: LangCode, u: any, ui: number, pi: number): RoleTask {
  const meta = PRACTICE_ROLES[pi];
  const dialogue: any[] = u.dialogue ?? [];
  const langName = lang === "de" ? "German" : "French";
  const start = dialogue.length ? (ui * 2 + pi) % dialogue.length : 0;
  const lines = teachSentencesFor(u, 6 + pi);
  const modelLine = dialogue.length ? dialogue[(ui + pi) % dialogue.length] : null;
  const model: string = modelLine?.target ?? u.grammar?.examples?.[0]?.target ?? "";
  const keywords: string[] = [...new Set<string>(model.toLowerCase().replace(/[^\p{L}\s-]/gu, " ")
    .split(/\s+/).filter((w) => w.length > 3))].slice(0, 6);
  const base: RoleTask = { kind: meta.kind as RoleTask["kind"], icon: meta.icon,
    title: meta.title, instruction: meta.instruction };
  if (meta.kind === "dictation" || meta.kind === "reading") {
    return { ...base, lines,
      question: lines[0] ? meaningQuestion(dialogue, lines[0], ui + pi) : undefined,
      checklist: meta.kind === "dictation"
        ? ["I listened before reading", "I used slow replay when I needed it"]
        : ["I read the whole story", "I can say what happened"] };
  }
  if (meta.kind === "speaking") {
    return { ...base, lines, speakPrompt: u.mission,
      checklist: ["I retold it without reading", "I spoke out loud, not in my head"] };
  }
  if (meta.kind === "writing") {
    return { ...base, lines, writingPrompt: `Mission: ${u.mission} Write 1–3 sentences in ${langName}, true for you.`,
      model, modelEnglish: modelLine?.english, keywords,
      checklist: ["My sentences are true for me", "I read them out loud"] };
  }
  return { ...base, lines,
    question: lines[1] ? meaningQuestion(dialogue, lines[1], ui + pi + 1) : undefined,
    checklist: ["I mixed old words into new sentences", "I am ready for the next circle"] };
}

export function bossTask(levelBoss: boolean, label: string): RoleTask {
  return { kind: "boss", icon: "crown",
    title: levelBoss ? `Level Boss — ${label}` : `Unit Boss — ${label}`,
    instruction: levelBoss
      ? "Boss level! Beat 80% to open the next level. First try counts — wrong answers show you the right one, then you move on. No punishment: fail and Pip gives you a quick repair round, then try again with new questions."
      : "Boss level! Beat 80% to open the next unit. First try counts — wrong answers show you the right one, then you move on. No punishment: fail and Pip gives you a quick repair round, then try again with new questions.",
    checklist: ["I did it without peeking", "I said the answers out loud"] };
}

/** Items seeded into the spaced-review queue when a lesson clears:
 *  3 short items from that lesson's own material (dialogue/grammar). */
export function lessonReviewItems(lang: LangCode, slug: string): { targetText: string; english?: string; unitNumber: number; level: string }[] {
  const lesson = serialLessons(lang).find((l) => l.slug === slug);
  if (!lesson) return [];
  const lines = [...(lesson.dialogue ?? []), ...(lesson.grammar?.examples ?? []), ...(lesson.examples ?? [])]
    .map((d: any) => ({ targetText: d.target || d.german || d.french, english: d.english }))
    .filter((d: any) => d.targetText && d.targetText.split(/\s+/).length <= 9);
  const start = lines.length ? (lesson.roleIndex ?? 1) % lines.length : 0;
  return rotated(lines, start, 3).map((d: any) => ({
    ...d, unitNumber: lesson.unitNumber, level: lesson.level }));
}

/** Flatten units into the serial path: Pre-A1 6 + boss; each unit =
 *  6 core (L1–L6) + 6 short practice (L7–L12) + unit boss test;
 *  each level ends with a level boss. Existing core slugs unchanged,
 *  so saved progress migrates safely (new circles insert after core). */
const serialCache = new Map<LangCode, any[]>();
export function serialLessons(lang: LangCode) {
  // Memoized per process: building 637 lesson objects (with tasks) on
  // every call was a major cold/warm cost on dashboard/lessons APIs.
  // Callers must treat the returned lessons as read-only (they map/find).
  const hit = serialCache.get(lang);
  if (hit) return hit;
  const built = buildSerialLessons(lang);
  serialCache.set(lang, built);
  return built;
}

function buildSerialLessons(lang: LangCode) {
  const { preA1, units } = curriculumFor(lang);
  const lessons: any[] = (preA1 ?? []).map((l: any, i: number) => ({
    slug: `${lang}:pre:${l.slug}`, language: lang, level: "Pre-A1", unit: "Pre-A1 · Start here",
    unitNumber: 0, unitTitle: "Start here", unitIndex: -1,
    order: i, role: "On-ramp",
    title: i === 0 ? (lang === "de" ? "Your first German sentences" : "Your first French sentences")
      : i === 4 ? "A little every day" : l.title,
    canDo: i === 0
      ? (lang === "de" ? "I can introduce myself in German." : "I can introduce myself in French.")
      : "I can use my first sounds, letters and sentences.",
    // No English instruction body in the teach display (Dev, 2026-12-29):
    // the lesson teaches 10 real sentences, then the game asks.
    examples: l.examples ?? [], practice: l.practice ?? [], kind: "pre",
    roleIndex: i + 1,
    teachSentences: PRE_SENTENCES[lang][i] ?? PRE_SENTENCES[lang][0],
    task: { kind: "onramp", icon: "sprout", title: `Start here ${i + 1}: ${i === 0 ? (lang === "de" ? "Your first German sentences" : "Your first French sentences") : i === 4 ? "A little every day" : l.title}`,
      instruction: "Sounds and letters first — listen, say it out loud, then play the game.",
      lines: PRE_SENTENCES[lang][i] ?? PRE_SENTENCES[lang][0],
      checklist: ["I listened to every line", "I said every line out loud"] } as RoleTask,
  }));
  // Pre-A1 boss: prove the start before A1 opens.
  lessons.push({
    slug: `${lang}:pre:boss`, language: lang, level: "Pre-A1", unit: "Pre-A1 · Start here",
    unitNumber: 0, unitTitle: "Start here", unitIndex: -1, order: 50,
    role: " Start Boss", title: "Start Boss — sounds and letters",
    canDo: "I can use my first sounds, letters and sentences.",
    kind: "boss", bossScope: "pre", roleIndex: 7, task: bossTask(false, "Start here"),
  });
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
        unit: `Unit ${ui + 1} · ${u.title}`, order: 100 + ui * 20 + ri, role,
        unitNumber: ui + 1, unitTitle: u.title, unitIndex: ui,
        title: `${u.title} — ${role}`, canDo: u.canDo, story: u.story, mission: u.mission,
        grammar: u.grammar, dialogue: u.dialogue,
        // Stored exercises can carry a duplicated option; show each once.
        // ("order" exercises are word tiles — repeated words are real.)
        exercises: (u.exercises ?? []).map((e: any) => e.options && e.type !== "order"
          ? { ...e, options: uniqueOptions(e.options, String(e.answer)) } : e),
        vocabThemes: u.vocabThemes ?? [], subtitle: sub, kind: "unit", unitSlug: u.slug,
        roleIndex: ri + 1, teachSentences: teachSentencesFor(u, ri), task: buildRoleTask(lang, u, ui, ri),
      });
    });
    // 6 short practice lessons — own fun task only, no text-wall repeat.
    PRACTICE_ROLES.forEach((meta, pi) => {
      lessons.push({
        slug: `${lang}:u${ui + 1}:l${7 + pi}`, language: lang, level: u.level ?? "A1",
        unit: `Unit ${ui + 1} · ${u.title}`, order: 100 + ui * 20 + 6 + pi, role: meta.role,
        unitNumber: ui + 1, unitTitle: u.title, unitIndex: ui,
        title: `${u.title} — ${meta.title}`, canDo: u.canDo, mission: u.mission,
        vocabThemes: u.vocabThemes ?? [], subtitle: "Short practice game · about 5 minutes",
        kind: "practice", unitSlug: u.slug, roleIndex: 7 + pi, teachSentences: teachSentencesFor(u, 6 + pi),
        task: buildDeepTask(lang, u, ui, pi),
      });
    });
    // Unit boss test — 80% first-try to unlock the next unit.
    lessons.push({
      slug: `${lang}:u${ui + 1}:boss`, language: lang, level: u.level ?? "A1",
      unit: `Unit ${ui + 1} · ${u.title}`, order: 100 + ui * 20 + 12,
      role: " Unit Boss", unitNumber: ui + 1, unitTitle: u.title, unitIndex: ui,
      title: `Unit ${ui + 1} Boss — ${u.title}`, canDo: u.canDo,
      subtitle: "Boss level · beat 80% to open the next unit",
      kind: "boss", bossScope: "unit", unitSlug: u.slug, roleIndex: 13,
      task: bossTask(false, u.title),
    });
    // Level boss after every 8th unit — 80% to unlock the next level.
    if ((ui + 1) % 8 === 0) {
      const lvl = u.level ?? "A1";
      lessons.push({
        slug: `${lang}:level:${String(lvl).toLowerCase()}:boss`, language: lang, level: lvl,
        unit: `${lvl} · Level Boss`, order: 100 + ui * 20 + 13,
        role: ` ${lvl} Level Boss`, unitNumber: ui + 1, unitTitle: u.title, unitIndex: ui,
        title: `${lvl} Level Boss`, canDo: `I can use my whole ${lvl} — all 8 units mixed.`,
        subtitle: "Level boss · beat 80% to open the next level",
        kind: "boss", bossScope: "level", roleIndex: 14,
        task: bossTask(true, lvl),
      });
    }
  });
  return lessons;
}
let countsCache: ReturnType<typeof buildContentCounts> | null = null;
export function contentCounts() {
  if (!countsCache) countsCache = buildContentCounts();
  return countsCache;
}

function buildContentCounts() {
  const by = (lang: LangCode) => {
    const cards = cardsFor(lang);
    const levels: Record<string, number> = {};
    cards.forEach((c) => (levels[c.level] = (levels[c.level] ?? 0) + 1));
    return { cards: cards.length, words: cards.filter((c) => c.kind === "word").length,
      chunks: cards.filter((c) => c.kind === "chunk").length, levels,
      lessons: serialLessons(lang).length,
      coreLessons: serialLessons(lang).filter((l) => l.kind === "pre" || l.kind === "unit").length,
      practiceLessons: serialLessons(lang).filter((l) => l.kind === "practice").length,
      bossTests: serialLessons(lang).filter((l) => l.kind === "boss").length,
      units: (curriculumFor(lang).units ?? []).length,
      preA1: (curriculumFor(lang).preA1 ?? []).length };
  };
  return { de: by("de"), fr: by("fr"), cefrPath: CEFR_PATH };
}

/**
 * SERIAL RULE (Dev, 2026-12-27): questions/tasks may only ask from
 * things actually TAUGHT in that lesson or earlier lessons — never
 * words/grammar from lessons ahead. A card counts as taught only when
 * its word(s) really appear in taught material (Pre-A1 examples up to
 * that on-ramp lesson; unit dialogue/spoken forms, examples, grammar
 * examples, exercises and practice of units up to the current one —
 * a core lesson page teaches its whole unit before the game).
 * This replaces the old proportional level-share pool, which could
 * ask words no lesson had shown yet.
 */
const taughtCache = new Map<string, { words: Card[]; chunks: Card[]; lines: { target: string; english: string }[] }>();
const normTokens = (s: string): string[] =>
  s.toLowerCase().replace(/[^\p{L}\p{N}'’-]+/gu, " ").split(/[\s'’]+/).filter(Boolean);
const ARTICLES = new Set(["der", "die", "das", "le", "la", "les", "l"]);
export function taughtCards(lang: LangCode, unitIdx: number, preIdx = 5) {
  const key = `${lang}:${unitIdx}:${unitIdx < 0 ? preIdx : ""}`;
  const hit = taughtCache.get(key);
  if (hit) return hit;
  const { preA1, units } = curriculumFor(lang);
  const texts: string[] = [];
  const lines: { target: string; english: string }[] = [];
  const addLine = (target: any, english: any) => {
    if (target) texts.push(String(target));
    if (target && english) lines.push({ target: String(target), english: String(english) });
  };
  const preUpTo = unitIdx < 0 ? Math.min(preIdx, (preA1 ?? []).length - 1) : (preA1 ?? []).length - 1;
  (preA1 ?? []).slice(0, preUpTo + 1).forEach((l: any) =>
    (l.examples ?? []).forEach((e: any) => addLine(e.target || e.german || e.french, e.english)));
  (units ?? []).slice(0, unitIdx + 1).forEach((u: any) => {
    (u.dialogue ?? []).forEach((d: any) => { addLine(d.target, d.english); if (d.spoken) texts.push(String(d.spoken)); });
    (u.examples ?? []).forEach((e: any) => addLine(e.target || e.german || e.french, e.english));
    (u.grammar?.examples ?? []).forEach((e: any) => addLine(e.target, e.english));
    (u.exercises ?? []).forEach((e: any) => texts.push([e.prompt, e.answer, ...(e.options ?? [])].join(" ")));
    (u.practice ?? []).forEach((p: any) => texts.push([p.prompt, p.answer].join(" ")));
  });
  const taught = new Set<string>();
  texts.forEach((t) => normTokens(t).forEach((tok) => taught.add(tok)));
  const isTaught = (word: string) => {
    const bare = normTokens(word).filter((t) => !ARTICLES.has(t));
    return bare.length > 0 && bare.every((t) => taught.has(t));
  };
  const cards = cardsFor(lang);
  let words = cards.filter((c) => c.kind === "word" && isTaught(c.word));
  const chunks = cards.filter((c) => c.kind === "chunk" && isTaught(c.word));
  // Very early lessons teach few dictionary words: the taught example
  // lines themselves become askable items (they were shown + translated
  // on the lesson page), so the game never needs untaught filler.
  if (words.length < 14) {
    const seen = new Set(words.map((w) => w.word.toLowerCase()));
    const extra: Card[] = [];
    for (const l of lines) {
      const w = l.target.replace(/[.!?]+$/, "");
      if (seen.has(w.toLowerCase())) continue;
      seen.add(w.toLowerCase());
      extra.push({ slug: `${lang}:taught:${extra.length}`, language: lang, word: w, spoken: w,
        english: l.english, example: "", level: "A1", theme: "This lesson",
        register: "neutral", examSafe: true, kind: "word" });
      if (words.length + extra.length >= 20) break;
    }
    words = [...words, ...extra];
  }
  const out = { words, chunks, lines };
  taughtCache.set(key, out);
  return out;
}

/**
 * Serial gating for flashcards + quiz (Dev, 2026-12-25; tightened
 * 2026-12-27): only material actually taught in lessons already
 * reached in the ONE main language (see taughtCards). A brand-new
 * learner (no lesson finished yet) gets nothing — "Finish your first
 * lesson first" — never words they have not been taught.
 */
export function reachedPool(lang: LangCode, doneSlugs: Set<string>) {
  const lessons = serialLessons(lang);
  let contiguous = 0;
  while (contiguous < lessons.length && doneSlugs.has(lessons[contiguous].slug)) contiguous++;
  const locked = contiguous === 0;
  const next = lessons[contiguous] ?? null;
  const unitIdx = !next ? 47 : next.kind === "pre" || next.bossScope === "pre" ? -1
    : typeof next.unitIndex === "number" ? next.unitIndex
    : Number(String(next.slug).match(/:u(\d+):/)?.[1] ?? 1) - 1;
  const cards = cardsFor(lang);
  // Taught-only pool: Pre-A1 progress counts the on-ramp lessons done.
  const taught = locked ? { words: [] as Card[], chunks: [] as Card[] }
    : taughtCards(lang, unitIdx, Math.max(0, contiguous - 1));
  const words = taught.words;
  const chunks = taught.chunks;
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
  "Finish your first lesson first — then your flashcards and quiz unlock with exactly the words you learned. ";
