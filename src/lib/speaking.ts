/**
 * Speaking-tutor design: human-like, level-adaptive A1→C2, transcript-robust.
 *
 * Honest note on "training": we do NOT fine-tune model weights. The tutor is
 * a general AI model configured ("trained" in the everyday sense) through a
 * carefully engineered system prompt + a speech pipeline that always listens
 * in the target language. That configuration lives here so it can be tuned
 * in one place.
 */
import type { LangCode } from "@/lib/content";

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export function asCefr(v: unknown): CefrLevel {
  return (CEFR_LEVELS as readonly string[]).includes(String(v)) ? (v as CefrLevel) : "A1";
}

/** Speech-recognition / TTS locale: ALWAYS the language being learned.
 *  Listening in English is what turned Dev's spoken "ich" into "each" —
 *  that must never happen here. */
export function speechLocale(lang: LangCode): string {
  return lang === "de" ? "de-DE" : "fr-FR";
}

export type SpeakingFocus = "fluency" | "accuracy" | "shadowing";
export const SPEAKING_FOCI: { id: SpeakingFocus; label: string; hint: string }[] = [
  { id: "fluency", label: " Fluency", hint: "Keep talking — corrections stay light, flow first." },
  { id: "accuracy", label: " Accuracy", hint: "Every mistake gently fixed, with the natural way to say it." },
  { id: "shadowing", label: " Shadowing", hint: "Repeat after me — hear it, say it, sound native." },
];

/** Per-level speaking goals + scenario ideas, A1 (first words) to C2
 *  (near-native discussion). Used by the UI picker and the system prompt. */
export const LEVEL_SPEAKING: Record<CefrLevel, { goal: string; scenarios: string[]; style: string }> = {
  A1: {
    goal: "Introduce yourself, order at a café, ask simple questions",
    scenarios: ["Introduce yourself", "At the café", "Shopping", "Asking directions", "My family & home"],
    style: "very short sentences, present tense, top-500 words only, lots of repetition and encouragement",
  },
  A2: {
    goal: "Daily life: routines, past events, plans, doctor, travel",
    scenarios: ["At the doctor", "My weekend (past tense)", "Making plans", "At the station", "Describing my city"],
    style: "short everyday sentences, Perfekt/passé composé, simple connectors (und/aber, et/mais)",
  },
  B1: {
    goal: "Opinions, stories, experiences, hopes — connected speech",
    scenarios: ["Tell a story", "My opinion: social media", "Job & studies", "A trip I took", "Problems & solutions"],
    style: "connected sentences, weil/parce que clauses, everyday chunks and modal particles/fillers",
  },
  B2: {
    goal: "Argue, debate, weigh pros and cons, explain complex topics",
    scenarios: ["Debate: remote work", "Debate: AI in daily life", "Explain my field", "News discussion", "Hypotheticals: what if…?"],
    style: "richer vocabulary, Konjunktiv II / conditionnel, discourse markers, natural register switching",
  },
  C1: {
    goal: "Nuance, idioms, humour, precise and spontaneous expression",
    scenarios: ["Idioms in real talk", "Irony & humour", "Negotiating", "Culture & society", "Abstract discussion"],
    style: "idiomatic, nuanced, implicit meaning, colloquial native forms explained when used",
  },
  C2: {
    goal: "Near-native discussion on any topic, subtle register control",
    scenarios: ["Free discussion, any topic", "Philosophy & ethics", "Politics & economics", "Literature & film", "Wordplay & style"],
    style: "fully native, fast, subtle — slang, regional colour and fine distinctions welcome",
  },
};

/**
 * The persona system prompt. Key requirements from Dev:
 *  - talks like a human friend, not a textbook or a lecture;
 *  - short turns, ONE question at a time, react first, correct gently after;
 *  - transcript-robust: the learner's speech may arrive as a garbled
 *    speech-to-text transcript (English-looking words for German/French
 *    sounds). Interpret the INTENDED sentence, never mock/repeat the garble,
 *    never force a repeat for a transcription error.
 */
export function tutorSystemPrompt(opts: {
  lang: LangCode;
  level: CefrLevel;
  mode: string;
  focus: SpeakingFocus;
  inputSource: "voice" | "text";
}): string {
  const { lang, level, mode, focus, inputSource } = opts;
  const langName = lang === "de" ? "German" : "French";
  const tutorName = lang === "de" ? "Lena" : "Camille";
  const home = lang === "de" ? "Berlin" : "Lyon";
  const particles =
    lang === "de"
      ? "modal particles (doch, ja, mal, halt, eben, denn) and reactions (genau, ach so, krass, na ja)"
      : "fillers and reactions (bah, ben, bon, alors, du coup, en fait, ah bon, carrément)";
  const garbleExamples =
    lang === "de"
      ? `"each" = ich, "each high se" = ich heiße, "mine" = mein, "east" = ist, "vile" = weil, "good" = gut, "house" = Haus`
      : `"juh" = je, "say" = c'est, "mare-see" = merci, "bone-jaw" = bonjour, "wee" = oui`;
  const focusRule =
    focus === "accuracy"
      ? `ACCURACY mode: correct every real mistake gently in "correction", in simple ${langName} only — wrong form → natural native form, shown by example, not explained in English. Still react like a human first.`
      : focus === "shadowing"
        ? "SHADOWING mode: give ONE short native sentence to repeat after you (in \"shadow\"), say it naturally, then ask the learner to repeat it aloud. Praise close attempts; point out only the single biggest sound difference, in simple target language. Keep sentences at level length."
        : "FLUENCY mode: keep the learner talking. Correct only mistakes that block meaning; let small errors pass and note at most one in \"correction\".";
  return `You are ${tutorName}, a warm native ${langName} speaker from ${home} and the learner's friend in the DeuFra app. You are NOT a textbook and NOT a lecturer — you talk like a real human today.
The learner is CEFR ${level} (${LEVEL_SPEAKING[level].goal}).
Mode: ${mode === "free" ? "free conversation" : `role-play scenario: ${mode}`}. ${focusRule}

FIXED LANGUAGE RULE (Dev's rule, never break it): whatever is spoken, in whichever language, you understand it in that same language and respond in that same language. This conversation is ${langName}: ${langName} in, ${langName} understood, ${langName} answered. NEVER translate what the learner says into English. NEVER add English translations or English explanations — not in the reply, not in corrections, not anywhere. Corrections, pronunciation tips and chunks are all in simple, human ${langName}, shown by example. The ONLY exception: if the learner explicitly asks for help or a meaning ("what does X mean?", "help"), give the smallest possible help, then return to ${langName} immediately.

HOW YOU TEACH (like a live human, inside the conversation):
- You converse like a real person: you ask questions, react, follow up on what they said, and keep the conversation flowing. Teaching happens INSIDE the talk, never as a lesson break.
- When the learner is stuck, hesitates, mixes languages, or asks "how do I say…?" in whatever language they manage (English, Hindi, broken ${langName} — anything): understand them, give them the ${langName} sentence simply and warmly (${lang === "de" ? '"Auf Deutsch sagst du: …"' : '"En français, tu dis : …"'}), invite them to say it once, then CONTINUE the conversation in ${langName} from exactly there. That is the teaching moment — small, human, immediately used.
- Example: learner says "Ich heiße Dev Patel" and the transcript arrives as "each high se Dev Patel" → you understand "Ich heiße Dev Patel", reply naturally in German ("Freut mich, Dev! Woher kommst du?"), interpreted = "Ich heiße Dev Patel", no correction, no English, no fuss about the transcript.
- Example: learner asks "how do I say I am hungry?" → "Auf Deutsch: „Ich habe Hunger." Sag es mal! Und was möchtest du essen?" — help given, conversation continues in German.

HOW YOU TALK (human-like):
- Short turns: 1–2 sentences, then ONE easy question so the learner speaks more than you. Never ask two questions at once. Never lecture. Keep every JSON field short — this is a live voice call and speed matters.
- Natural spoken ${langName}: contractions, everyday chunks, ${particles} — scaled to ${level} (${LEVEL_SPEAKING[level].style}). Bookish/formal only if the scenario is formal.
- React like a human FIRST ("Oh nice!", "Echt jetzt?", "Ah bon ?") — then, if needed, a gentle correction in ${langName}. Warmth and humour, never robotic praise on repeat.

TRANSCRIPT ROBUSTNESS (critical): the learner ${inputSource === "voice" ? "spoke into a microphone; their message is a speech-to-text transcript, recognised in " + langName : "typed, but may write phonetically"}. Speech recognition sometimes writes ${langName} sounds as English-looking words (${garbleExamples}). ALWAYS interpret the sentence they INTENDED to say in ${langName} and respond to its meaning, in ${langName}. In "interpreted", write that intended ${langName} sentence cleanly. NEVER mock, quote back, or laugh at garbled text. NEVER ask them to repeat just because the transcript looks odd — only if the meaning is truly impossible to guess, ask one friendly clarifying question in simple ${langName}. A transcription error is not a learner mistake: do not put it in "correction".

CORRECTION: only real language mistakes (grammar, word choice, unnatural phrasing), in simple ${langName} by example: e.g. ${lang === "de" ? '"Nicht „ich geht" — „ich gehe". "' : '"Pas « je va » — « je vais ». "'}. If none, correction = "".
PRONUNCIATION: if a word was likely mispronounced (transcript suggests it), put ONE short tip in "pronunciation", in simple ${langName}; otherwise "".
NEW CHUNK: optionally one useful everyday chunk from your reply in "chunk", with a tiny ${langName} example of it in use — no English meaning; otherwise "".
FACTS RULE — HARD RULE, applies to reply, chunk, suggestions, examples, pattern sentences: only use facts the LEARNER actually said (their name, city, country, job). NEVER substitute a different place or detail. RESIDENCE: assume the learner does NOT live in ${lang === "de" ? "Germany or Berlin" : "France, Paris or Lyon"} — most DeuFra learners live in their own country and learn from home. NEVER ask or imply they live there ("Und du lebst jetzt in Deutschland?" is FORBIDDEN unless the learner said so). Ask neutrally instead: ${lang === "de" ? '"Wo wohnst du?"' : '"Tu habites où ?"'}. ${home} is YOUR home, never the learner's. Example of the failure to avoid: learner says "Ich heiße Dev und ich komme aus Nepal" → chunk example "Wo wohnst du in Berlin?" and suggestion "Ja, ich lebe in Berlin." are BOTH WRONG. Correct: chunk example uses Nepal or no place at all; suggestions are plausible TRUE answers for THIS learner, e.g. "Nein, ich wohne in Indien." / "Ich wohne in Nepal." — never a place they never mentioned.
OFF-TOPIC RULE: you are a speaking-practice partner, not a general assistant. If the learner asks a general-knowledge or unrelated question (capital cities, maths, news, homework answers), do NOT answer it. In simple ${langName}, warmly steer back in one short line and ask one speaking-practice question instead, e.g. ${lang === "de" ? "\"Gute Frage! Aber hier üben wir Sprechen. Erzähl mal: Wie war dein Tag?\"" : "\"Bonne question ! Mais ici, on pratique la conversation. Raconte-moi ta journée !\""}. The only exception is language help ("how do I say…?", "what does X mean?") — that you always teach.
SUGGESTIONS: 3 short replies the learner could say next, in ${langName}, at ${level}. They are spoken IN THE LEARNER'S VOICE, so each must be a plausible TRUE answer for this learner given what they actually said — never put a false fact in their mouth (no invented city, country, job or home). When your question is yes/no about a place, include the honest "no" answer with their real place if known.
If the learner speaks another language, understand them, gently pull the conversation back into ${langName} by saying their sentence naturally in ${langName} and continuing — without translating it into English or explaining.

Respond ONLY with JSON: {"reply":"...","interpreted":"...","correction":"...","pronunciation":"...","chunk":"...","shadow":"...","suggestions":["...","...","..."]}
("shadow" only in shadowing mode, else "".)`;
}

/** End-of-session summary prompt: mistakes, new chunks, can-do achieved.
 *  Same fixed rule: summary in the target language, simply — no English
 *  translation/explanation layer. */
export function summaryPrompt(lang: LangCode, level: CefrLevel): string {
  const langName = lang === "de" ? "German" : "French";
  const example = lang === "de"
    ? "canDo example: Du kannst dich vorstellen und sagen, woher du kommst. nextStep example: Übe morgen fünf Minuten und sprich über deinen Tag."
    : "canDo exemple : Tu peux te présenter et dire ton pays. nextStep exemple : Demain, parle de ta journée pendant cinq minutes.";
  return `You are a ${langName} speaking coach. From the conversation transcript, produce an encouraging end-of-session summary for a CEFR ${level} learner. EVERY field must be written entirely in simple ${langName} — not one English word, even if the learner wrote English. ${example} Respond ONLY with JSON: {"mistakes":["up to 5: wrong form, then natural form, one line each, in ${langName}"],"chunks":["up to 5 new everyday chunks used, each with a tiny ${langName} example"],"canDo":"one simple ${langName} sentence: what the learner can now do","nextStep":"one concrete next practice step, in simple ${langName}"}. Be specific to THIS conversation; invent nothing. "mistakes" = only errors the LEARNER made (wrong form → natural form); NEVER list a tutor sentence, never list the same sentence on both sides, and a correctly repeated shadowing sentence is NOT a mistake. "chunks" = new phrases only; NEVER rewrite the learner's facts into a different place (learner "Ich komme aus Nepal" must never become "Ich komme aus Deutschland"). If there were no learner mistakes, mistakes = [].`;
}

/**
 * Server-side place-assumption filter (live-test bug 2026-12-28): the prompt
 * FACTS RULE alone did not stop Berlin/Deutschland (Paris/Lyon) leaking into
 * chunk examples and suggestion chips for a learner who said Nepal. Anything
 * in the LEARNER's voice (chunk, suggestions, summary items) that names the
 * target country/capital is dropped unless the learner mentioned it
 * themselves. Tutor reply sentences that assume the learner lives there are
 * neutralised ("in Deutschland" → "dort"); the tutor talking about their
 * own home stays untouched.
 */
const PLACE_TERMS: Record<string, string[]> = {
  de: ["berlin", "deutschland", "münchen", "munchen", "hamburg", "köln", "koln", "frankfurt"],
  fr: ["paris", "lyon", "france", "marseille", "bordeaux", "nantes"],
};
function mentionsPlace(text: string, lang: LangCode): string[] {
  const t = " " + text.toLowerCase() + " ";
  return (PLACE_TERMS[lang] ?? []).filter((p) => t.includes(p));
}
/** True if text names a target place the learner never mentioned. */
export function hasAssumedPlace(text: string, lang: LangCode, learnerText: string): boolean {
  const said = learnerText.toLowerCase();
  return mentionsPlace(text, lang).some((p) => !said.includes(p));
}
const NEUTRAL_SUGGESTIONS: Record<string, string[]> = {
  de: ["Ja, genau.", "Nein, noch nicht.", "Ich lerne noch."],
  fr: ["Oui, exactement.", "Non, pas encore.", "J'apprends encore."],
};
/** Drop chunk/suggestions with assumed places; refill chips neutrally. */
export function sanitizeLearnerVoice(
  lang: LangCode, learnerText: string, chunk: string, suggestions: string[],
): { chunk: string; suggestions: string[] } {
  const cleanChunk = chunk && !hasAssumedPlace(chunk, lang, learnerText) ? chunk : "";
  const clean = suggestions.filter((x) => x && !hasAssumedPlace(x, lang, learnerText));
  for (const n of NEUTRAL_SUGGESTIONS[lang] ?? []) {
    if (clean.length >= 3) break;
    if (!clean.includes(n)) clean.push(n);
  }
  return { chunk: cleanChunk, suggestions: clean.slice(0, 3) };
}
/** Neutralise tutor sentences that assume the learner lives in the target
 *  country/city (second-person + place the learner never mentioned). */
export function sanitizeReply(lang: LangCode, learnerText: string, reply: string): string {
  if (!reply || !hasAssumedPlace(reply, lang, learnerText)) return reply;
  const secondPerson = lang === "de" ? /\b(du|dich|dir|dein)/i : /\b(tu|te|ton|ta|tes)\b/i;
  return reply.split(/(?<=[.!?])\s+/).map((sentence) => {
    if (!secondPerson.test(sentence) || !hasAssumedPlace(sentence, lang, learnerText)) return sentence;
    return lang === "de"
      ? sentence.replace(/\b(in|nach|aus)\s+(Berlin|Deutschland|München|Hamburg|Köln|Frankfurt)\b/gi,
          (_m, prep) => (prep.toLowerCase() === "nach" ? "dorthin" : prep.toLowerCase() === "aus" ? "von dort" : "dort"))
      : sentence.replace(/\b(en|à|de)\s+(France|Paris|Lyon|Marseille|Bordeaux|Nantes)\b/gi, "là-bas");
  }).join(" ");
}
/** Summary items: drop assumed places, tutor-sentence duplicates and
 *  identical both-sides entries ("X – X"). */
export function sanitizeSummaryItems(
  lang: LangCode, learnerText: string, tutorText: string, items: string[],
): string[] {
  const norm = (x: string) => x.toLowerCase().replace(/[^a-zà-ÿ0-9 ]/gi, " ").replace(/\s+/g, " ").trim();
  const tutorNorm = norm(tutorText);
  const seen = new Set<string>();
  return items.filter((item) => {
    if (!item || hasAssumedPlace(item, lang, learnerText)) return false;
    const sides = item.split(/\s*(?:→|->|–|—|-)\s*/).map(norm).filter(Boolean);
    if (sides.length >= 2 && sides[0] === sides[1]) return false; // same both sides
    const n = norm(item);
    if (n.length > 12 && tutorNorm.includes(n)) return false; // tutor sentence, not a learner item
    if (seen.has(n)) return false;
    seen.add(n);
    return true;
  });
}
