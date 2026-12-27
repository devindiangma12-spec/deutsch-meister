import { cardsFor, curriculumFor, type Card, type LangCode } from "./content";
import { uniqueOptions } from "./options";

/**
 * Full timed mock papers (practice, NON-official) for A1 + A2, German
 * (Goethe-style) and French (DELF-style). Questions are generated
 * deterministically (seeded) from existing content only — cardsFor +
 * curriculumFor, serially A1/A2: an A1 paper uses A1 material only, an
 * A2 paper uses A2 dialogues/exercises plus A1+A2 words (like the real
 * exam, which tests everything up to that level). No B1/B2 material.
 *
 * Shape mirrors the real exams: 4 sections × 25 points = 100.
 *  - Goethe (de): pass at 60/100 overall.
 *  - DELF (fr):   pass at 50/100 AND at least 5/25 in every section.
 * Speaking is prompt + self-check (say it out loud, tick honestly,
 * optional typed transcript) — there is no examiner here, and the UI
 * says so. This is practice in the style of the exams, not an official
 * Goethe/DELF paper and not a certificate.
 */
export type MockLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type MockSectionId = "listening" | "reading" | "writing" | "speaking";
export type MockQuestion = {
  id: string;
  section: MockSectionId;
  kind: "choice" | "type" | "speaking";
  /** Real-exam task type, in simple English ("Sign / message", …). */
  taskType: string;
  prompt: string;
  /** Text to read (reading/writing stimulus). */
  stimulus?: string;
  /** Text to hear via TTS (listening); transcript shown only in review. */
  audioText?: string;
  options?: string[];
  answer?: string;
  /** Extra accepted typed answers (spoken form, no article, …). */
  accept?: string[];
  explanation?: string;
  /** Speaking only: a word to use + a model line to peek at. */
  targetWord?: string;
  model?: string;
  checklist?: string[];
  points: number;
};
export type MockSection = {
  id: MockSectionId; title: string; icon: string;
  instructions: string; points: number; questions: MockQuestion[];
};
export type MockPaper = {
  id: string; lang: LangCode; level: MockLevel; seed: number;
  title: string; examLabel: string; official: false; disclaimer: string;
  durationMinutes: number; totalPoints: number;
  passRule: { minTotal: number; minPerSection: number | null; text: string };
  sections: MockSection[];
};

/** Deterministic RNG so a seed always builds the same paper. */
function rng(seedText: string) {
  let h = 2166136261;
  for (const ch of seedText) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const norm = (v: string) => v.toLowerCase().trim().replace(/\s+/g, " ");
function shuffled<T>(arr: T[], rand: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** Pick n items with distinct keys (no duplicate answers/options). */
function pickDistinct<T>(pool: T[], n: number, key: (t: T) => string, rand: () => number): T[] {
  const seen = new Set<string>(); const out: T[] = [];
  for (const item of shuffled(pool, rand)) {
    const k = norm(key(item));
    if (!k || seen.has(k)) continue;
    seen.add(k); out.push(item);
    if (out.length >= n) break;
  }
  return out;
}
function optionsFor(answer: string, distractors: string[], rand: () => number): string[] {
  const opts = pickDistinct(distractors.filter((d) => norm(d) !== norm(answer)), 2, (d) => d, rand);
  return shuffled([answer, ...opts], rand);
}

export function buildMock(lang: LangCode, level: MockLevel, seed = 1): MockPaper {
  const rand = rng(`mock:${lang}:${level}:${seed}`);
  const langName = lang === "de" ? "German" : "French";
  const ALL = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const levels = ALL.slice(0, ALL.indexOf(level) + 1);
  const cards = cardsFor(lang).filter((c) => levels.includes(c.level));
  const words = cards.filter((c) => c.kind === "word" && c.english && c.word.length <= 26 && !c.word.includes("/"));
  const chunks = cards.filter((c) => c.kind === "chunk" && c.english && c.word.length <= 60);
  const units = (curriculumFor(lang).units ?? []).filter((u: any) => u.level === level);
  const lines: any[] = units.flatMap((u: any) =>
    (u.dialogue ?? []).map((d: any) => ({ ...d, unitTitle: u.title })));
  const grammarExamples: any[] = units.flatMap((u: any) => u.grammar?.examples ?? []);
  const exercises: any[] = units.flatMap((u: any) => u.exercises ?? []);
  const choiceEx = exercises.filter((e) => Array.isArray(e.options) && e.options.length > 1 && e.answer && e.type !== "order" && e.options.includes(e.answer));
  const typeEx = exercises.filter((e) => (!e.options || e.type === "fill" || e.type === "order") && e.answer);
  const P = 5; // points per question; 5 questions × 4 sections × 5 = 100
  let n = 0;
  const q = (section: MockSectionId, rest: Omit<MockQuestion, "id" | "section" | "points">): MockQuestion =>
    ({ id: `${section}-${++n}`, section, points: P, ...rest });
  const meaningOpts = (answer: string, pool: { english: string }[]) =>
    optionsFor(answer, pool.map((x) => x.english), rand);

  // ---- Listening: announcements/dialogues heard via TTS, text hidden ----
  const listenLines = pickDistinct(lines, 3, (l) => l.target, rand);
  const listenChunk = pickDistinct(chunks, 1, (c) => c.word, rand)[0];
  const listenWord = pickDistinct(words, 1, (c) => c.word, rand)[0];
  const listening: MockQuestion[] = [
    ...listenLines.slice(0, 2).map((l) => q("listening", {
      kind: "choice", taskType: "Dialogue — what does the person say?",
      prompt: `Listen. What does ${l.speaker ?? "the person"} say?`,
      audioText: l.target, options: meaningOpts(l.english, lines),
      answer: l.english, explanation: `You heard: “${l.target}” = “${l.english}”`,
    })),
    q("listening", {
      kind: "choice", taskType: "Short message — what does it mean?",
      prompt: "Listen to the short message. What does it mean?",
      audioText: listenChunk.word, options: meaningOpts(listenChunk.english, chunks),
      answer: listenChunk.english,
      explanation: `You heard: “${listenChunk.word}” = “${listenChunk.english}”`,
    }),
    q("listening", {
      kind: "choice", taskType: "Dialogue — the second person",
      prompt: "Listen to two people. What does the SECOND person say?",
      audioText: listenLines.slice(1, 3).map((l) => l.target).join(" "),
      options: meaningOpts(listenLines[2].english, lines),
      answer: listenLines[2].english,
      explanation: `The second person said: “${listenLines[2].target}” = “${listenLines[2].english}”`,
    }),
    q("listening", {
      kind: "choice", taskType: "One word — what does it mean?",
      prompt: "Listen to the word. What does it mean?",
      audioText: listenWord.word, options: meaningOpts(listenWord.english, words),
      answer: listenWord.english,
      explanation: `You heard: “${listenWord.word}” = “${listenWord.english}”`,
    }),
  ];

  // ---- Reading: short text, sign/message, word in context, form choice ----
  const readUnit = units[Math.floor(rand() * units.length)];
  const excerpt = (readUnit.dialogue ?? []).slice(0, 3);
  const trueLine = excerpt[excerpt.length - 1];
  const readChunk = pickDistinct(chunks, 2, (c) => c.word, rand);
  const readWord = pickDistinct(words.filter((c: Card) => c.example), 1, (c) => c.word, rand)[0]
    ?? pickDistinct(words, 1, (c) => c.word, rand)[0];
  const readEx = pickDistinct(choiceEx, 1, (e) => e.prompt, rand)[0];
  const readExample = pickDistinct(grammarExamples, 1, (e) => e.target, rand)[0];
  const reading: MockQuestion[] = [
    q("reading", {
      kind: "choice", taskType: "Short text — what is true?",
      prompt: "Read the talk. Which sentence is true?",
      stimulus: excerpt.map((l: any) => `${l.speaker}: ${l.target}`).join("\n"),
      options: meaningOpts(trueLine.english, lines), answer: trueLine.english,
      explanation: `In the text: “${trueLine.target}” = “${trueLine.english}”`,
    }),
    q("reading", {
      kind: "choice", taskType: "Sign / message — what does it mean?",
      prompt: "Read the message. What does it mean?",
      stimulus: readChunk[0].word, options: meaningOpts(readChunk[0].english, chunks),
      answer: readChunk[0].english,
      explanation: `“${readChunk[0].word}” = “${readChunk[0].english}”`,
    }),
    q("reading", {
      kind: "choice", taskType: "Word in a sentence",
      prompt: `Read the sentence. Which word means “${readWord.english}”?`,
      stimulus: readWord.example || readWord.word,
      options: optionsFor(readWord.word, words.map((c) => c.word), rand),
      answer: readWord.word,
      explanation: `“${readWord.word}” means “${readWord.english}”.`,
    }),
    q("reading", {
      kind: "choice", taskType: "Read and choose the right sentence",
      prompt: readEx.prompt, options: shuffled(uniqueOptions(readEx.options, String(readEx.answer)), rand),
      answer: String(readEx.answer), explanation: readEx.explanation,
    }),
    q("reading", {
      kind: "choice", taskType: "Short text — what does it mean?",
      prompt: "Read the sentence. What does it mean?",
      stimulus: readExample.target,
      options: meaningOpts(readExample.english, grammarExamples),
      answer: readExample.english,
      explanation: `“${readExample.target}” = “${readExample.english}”`,
    }),
  ];

  // ---- Writing: correct-sentence choice + type the phrase/word/form ----
  const writeEx = pickDistinct(choiceEx, 2, (e) => e.prompt, rand);
  const writeChunk = pickDistinct(chunks, 1, (c) => c.word, rand)[0];
  const writeWord = pickDistinct(words, 1, (c) => c.word, rand)[0];
  const writeTypeEx = pickDistinct(typeEx, 1, (e) => e.prompt, rand)[0];
  const noArticle = writeWord.word.replace(/^(der|die|das|den|dem|le|la|les|l'|un|une)\s+/i, "");  const writing: MockQuestion[] = [
    ...writeEx.map((e) => q("writing", {
      kind: "choice" as const, taskType: "Form / message — choose the correct sentence",
      prompt: e.prompt, options: shuffled(uniqueOptions(e.options, String(e.answer)), rand),
      answer: String(e.answer), explanation: e.explanation,
    })),
    q("writing", {
      kind: "type", taskType: "Write the phrase",
      prompt: `Write this in ${langName}: “${writeChunk.english}”`,
      answer: writeChunk.word,
      accept: writeChunk.spoken && writeChunk.spoken !== writeChunk.word ? [writeChunk.spoken] : [],
      explanation: `“${writeChunk.english}” = “${writeChunk.word}”`,
    }),
    q("writing", {
      kind: "type", taskType: "Write the word",
      prompt: `Write the ${langName} word for: “${writeWord.english}”`,
      answer: writeWord.word, accept: noArticle !== writeWord.word ? [noArticle] : [],
      explanation: `“${writeWord.english}” = “${writeWord.word}”`,
    }),
    q("writing", {
      kind: "type", taskType: "Complete the sentence",
      prompt: writeTypeEx.prompt, answer: String(writeTypeEx.answer),
      explanation: writeTypeEx.explanation,
    }),
  ];

  // ---- Speaking: talk prompts + honest self-check (no examiner here) ----
  const speakUnits = pickDistinct(units, 5, (u: any) => u.title, rand);
  const speakWords = pickDistinct(words, 5, (c) => c.word, rand);
  const speaking: MockQuestion[] = speakUnits.map((u: any, i: number) => q("speaking", {
    kind: "speaking", taskType: i === 0 ? "Introduce / talk about yourself" : "Talk about the topic",
    prompt: `${u.canDo} Talk for about 30–60 seconds. Try to use the word “${speakWords[i]?.word ?? ""}” (${speakWords[i]?.english ?? ""}).`,
    stimulus: u.mission, targetWord: speakWords[i]?.word,
    model: u.dialogue?.[i % Math.max(1, (u.dialogue ?? []).length)]?.target,
    checklist: [
      "I spoke out loud for 30 seconds or more",
      `I used the word “${speakWords[i]?.word ?? "from the topic"}”`,
      "I said 3 or more sentences",
    ],
    explanation: "Self-check: tick only what you really did. A real examiner would also listen to pronunciation — practise with a partner or teacher too.",
  }));

  const examLabel = lang === "de"
    ? `Goethe-style ${level} practice paper`
    : `${level.startsWith("C") ? "DALF" : "DELF"}-style ${level} practice paper`;
  return {
    id: `mock-${lang}-${level}-${seed}`, lang, level, seed,
    title: `${langName} ${level} mock exam`, examLabel, official: false,
    disclaimer: `Practice only — this is NOT an official ${lang === "de" ? "Goethe" : level.startsWith("C") ? "DALF" : "DELF"} paper and gives no certificate. It uses the same 4 parts and pass marks so you can feel the real exam.`,
    durationMinutes: ({ A1: 65, A2: 90, B1: 120, B2: 150, C1: 180, C2: 210 } as any)[level] + (lang === "fr" ? 15 : 0),
    totalPoints: 100,
    passRule: lang === "de" && ["B1", "B2", "C1", "C2"].includes(level)
      ? { minTotal: 60, minPerSection: 15, text: `Pass: 60 / 100 in EACH module (Goethe ${level} is modular) — here at least 15 / 25 in every part and 60 / 100 overall.` }
      : lang === "de"
      ? { minTotal: 60, minPerSection: null, text: "Pass: 60 / 100 points or more (Goethe rule)." }
      : { minTotal: 50, minPerSection: 5, text: `Pass: 50 / 100 points or more AND at least 5 / 25 in every part (${level.startsWith("C") ? "DALF" : "DELF"} rule).` },
    sections: [
      { id: "listening", title: lang === "de" ? "Listening · Hören" : "Listening · Compréhension orale",
        icon: "headphones", points: 25, questions: listening,
        instructions: "Press play and listen. You can listen again. The words stay hidden until your result." },
      { id: "reading", title: lang === "de" ? "Reading · Lesen" : "Reading · Compréhension écrite",
        icon: "book", points: 25, questions: reading,
        instructions: "Read each short text, sign or message. Choose the right answer." },
      { id: "writing", title: lang === "de" ? "Writing · Schreiben" : "Writing · Production écrite",
        icon: "pen", points: 25, questions: writing,
        instructions: "Choose the correct sentence, then type your own answers. Small accent mistakes are okay." },
      { id: "speaking", title: lang === "de" ? "Speaking · Sprechen" : "Speaking · Production orale",
        icon: "chat", points: 25, questions: speaking,
        instructions: "Say your answer OUT LOUD, then tick honestly what you did. You can also type what you said. No examiner here — this part is self-checked." },
    ],
  };
}

/** Loose typed-answer compare: accents/case/punctuation don't block you. */
export function normalizeMockAnswer(v: string): string {
  return v.toLowerCase().replace(/ß/g, "ss").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ").trim();
}
