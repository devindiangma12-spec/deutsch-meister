"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Skeleton from "@/components/Skeleton";
import Icon from "@/components/Icon";
import { useRouter, useSearchParams } from "next/navigation";
import { MainLanguagePicker, GuestLanguageChip } from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import { LANG_LABEL } from "@/lib/choice";
import { SPEAKING_FOCI, speechLocale, type CefrLevel, type SpeakingFocus } from "@/lib/speaking";
import tutorData from "@/data/tutor.json";
import Mascot, { Confetti, type MascotMood } from "@/components/Mascot";
import { speakText } from "@/lib/tts";
import TtsSpeedToggle from "@/components/TtsSpeedToggle";

/**
 * Speaking = a VOICE CALL with Pip (Dev, 2026-12-25), not a chat.
 * Pip the fox sits large in the centre; below, ONE big mic button.
 * Press-and-HOLD to talk, release to send. Slide up while holding (or tap
 * the lock) for HOLD+LOCK hands-free listening until tapped again.
 * Pip listens (ears + waveform), thinks, then SPEAKS the reply aloud in
 * German/French with an animated mouth and a subtitle line. Corrections
 * are spoken gently in the target language + a small card. Suggested
 * replies are tappable chips that speak. Transcript history is small and
 * collapsible; typing is only a fallback toggle.
 * Fixed language rule: same language in, understood and answered in that
 * same language — NO English translation layer. Recognition is always
 * locked to de-DE / fr-FR; garbled transcripts are read as the intended
 * sentence, never mocked, never a forced repeat.
 */
type Msg = { from: "bot" | "you" | "tip"; text: string; heard?: string; interpreted?: string };
type Summary = { mistakes: string[]; chunks: string[]; canDo: string; nextStep: string };
type CallState = "idle" | "listening" | "thinking" | "speaking";

function norm(s: string) {
  return s.toLowerCase()
    .replace(/ß/g, "ss").replace(/[äàâ]/g, "a").replace(/[öô]/g, "o")
    .replace(/[üûù]/g, "u").replace(/[éèêë]/g, "e").replace(/[îï]/g, "i").replace(/ç/g, "c")
    .replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim();}
const TTS_RATE: Record<CefrLevel, number> = { A1: 0.8, A2: 0.88, B1: 0.95, B2: 1.0, C1: 1.05, C2: 1.1 };

/** Shadowing must start with a sentence to repeat — never an empty card
 *  waiting for the first AI reply (live-test bug, 2026-12-28). Simple,
 *  level-appropriate, taught-style sentences; rotated each round. */
const SHADOW_OPENERS: Record<string, Record<CefrLevel, string[]>> = {
  de: {
    A1: ["Ich lerne Deutsch und spreche jeden Tag ein bisschen.", "Heute übe ich laut und langsam.", "Heute ist ein guter Tag."],
    A2: ["Gestern habe ich mit meinen Freunden Fußball gespielt.", "Am Wochenende möchte ich meine Familie anrufen.", "Ich fahre jeden Tag mit dem Bus zur Uni."],
    B1: ["Ich lerne Deutsch, weil ich später gut sprechen möchte.", "Obwohl es regnet, gehen wir heute spazieren.", "Kannst du mir bitte sagen, wo der Bahnhof ist?"],
    B2: ["Meiner Meinung nach ist regelmäßiges Üben wichtiger als Talent.", "Wenn ich mehr Zeit hätte, würde ich jeden Tag sprechen üben.", "Das hängt ganz davon ab, wie viel man täglich übt."],
    C1: ["Je genauer man hinhört, desto mehr Nuancen fallen einem auf.", "Es kommt nicht nur darauf an, was man sagt, sondern wie man es sagt.", "Ehrlich gesagt hätte ich damit überhaupt nicht gerechnet."],
    C2: ["Zwischen den Zeilen schwingt da noch eine ganze Menge unausgesprochener Ironie mit.", "Das ist so eine Sache, über die man trefflich streiten kann.", "Man muss schon genau hinhören, um die feinen Unterschiede zu bemerken."],
  },
  fr: {
    A1: ["J'apprends le français et je parle un peu tous les jours.", "Aujourd'hui, je pratique à voix haute.", "Aujourd'hui, c'est une belle journée."],
    A2: ["Hier, j'ai joué au foot avec mes amis.", "Ce week-end, je voudrais appeler ma famille.", "Je vais à l'université en bus tous les jours."],
    B1: ["J'apprends le français parce que je veux bien parler plus tard.", "Bien qu'il pleuve, on va se promener aujourd'hui.", "Tu peux me dire où se trouve la gare, s'il te plaît ?"],
    B2: ["À mon avis, pratiquer régulièrement compte plus que le talent.", "Si j'avais plus de temps, je parlerais français tous les jours.", "Ça dépend vraiment de la pratique quotidienne."],
    C1: ["Plus on écoute attentivement, plus on remarque les nuances.", "Ce n'est pas seulement ce qu'on dit, c'est la manière de le dire.", "Franchement, je ne m'y attendais pas du tout."],
    C2: ["Entre les lignes, il y a toute une ironie qui ne dit pas son nom.", "C'est le genre de sujet sur lequel on peut débattre longuement.", "Il faut tendre l'oreille pour saisir les différences les plus fines."],
  },
};
function shadowOpener(lang: string, level: CefrLevel, idx: number) {
  const list = SHADOW_OPENERS[lang]?.[level] ?? SHADOW_OPENERS.de.A1;
  return list[idx % list.length];
}
/** Local summary fallback — target language only (no-English rule). */
function cleanSummaryList(items: string[]): string[] {
  const seen = new Set<string>();
  return items.filter((x) => {
    const sides = x.split(/\s*(?:→|->|–|—|-)\s*/).map((y) => norm(y)).filter(Boolean);
    if (sides.length >= 2 && sides[0] === sides[1]) return false;
    const n = norm(x);
    if (!n || seen.has(n)) return false;
    seen.add(n); return true;
  }).slice(0, 5);
}
function localSummary(lang: string, level: CefrLevel, corrections: string[], chunks: string[]): Summary {
  return lang === "de"
    ? { mistakes: cleanSummaryList(corrections), chunks: cleanSummaryList(chunks),
        canDo: `Du kannst auf ${level}-Niveau ein Gespräch führen.`,
        nextStep: "Noch einmal, ein bisschen schneller." }
    : { mistakes: cleanSummaryList(corrections), chunks: cleanSummaryList(chunks),
        canDo: `Tu peux tenir une conversation au niveau ${level}.`,
        nextStep: "Encore une fois, un peu plus vite." };
}

/**
 * Pronunciation stars after a speaking turn (child-simple, English labels).
 * Shadowing: word-by-word overlap between what was heard and the target
 * sentence. Free talk: a gentle accuracy guess (Pip understood you, minus
 * a star for a correction / pronunciation tip). It is a friendly estimate
 * from the transcript — the UI says so; it is NOT an exam mark.
 */
type Score = { stars: number; percent: number | null; label: string; detail: string; practise: string[] };
const STAR_LABEL = ["", "Good start! Listen once more ", "Nice try! Listen and try again ",
  "Good speaking! Keep going ", "Great speaking! ", "Amazing! You sound like Pip! "];
function wordsOf(s: string) { return norm(s).split(" ").filter(Boolean); }
/** Multiset overlap: how many target words were heard, and which were missed. */
function overlap(heard: string, target: string) {
  const heardWords = wordsOf(heard);
  const targetWords = wordsOf(target);
  const pool = [...heardWords];
  const missed: string[] = [];
  let hit = 0;
  for (const w of targetWords) {
    const i = pool.indexOf(w);
    if (i >= 0) { pool.splice(i, 1); hit++; } else missed.push(w);
  }
  const recall = targetWords.length ? hit / targetWords.length : 0;
  const precision = heardWords.length ? hit / heardWords.length : 0;
  const f1 = recall + precision ? (2 * recall * precision) / (recall + precision) : 0;
  return { hit, total: targetWords.length, missed, f1 };
}
function shadowScore(heard: string, target: string): Score {
  const o = overlap(heard, target);
  const stars = o.f1 >= 0.9 ? 5 : o.f1 >= 0.75 ? 4 : o.f1 >= 0.55 ? 3 : o.f1 >= 0.35 ? 2 : 1;
  return { stars, percent: Math.round(o.f1 * 100), label: STAR_LABEL[stars],
    detail: `You said ${o.hit} of ${o.total} words right.`,
    practise: [...new Set(o.missed)].slice(0, 5) };
}
function freeTalkScore(heard: string, interpreted: string, correction: string, pronunciation: string): Score {
  let stars = 5;
  if (correction) stars -= 1;
  if (pronunciation) stars -= 1;
  // Pip had to guess a lot of what was meant -> one star less, gently.
  if (interpreted && overlap(heard, interpreted).f1 < 0.5) stars -= 1;
  if (wordsOf(heard).length <= 2) stars = Math.min(stars, 4); // short answer, still good
  stars = Math.max(2, stars); // free talk is brave — never below 2 stars
  return { stars, percent: null, label: STAR_LABEL[stars],
    detail: correction || pronunciation ? "Pip understood you! One small thing to polish below." : "Pip understood you clearly!",
    practise: [] };
}

function SpeakingInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang, ready, needsPick, isGuest, pick, reopenPicker } = useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const tutor: any = (tutorData as any)[lang];
  // UI chrome is ALWAYS English (Dev's rule); only Pip's spoken
  // conversation + suggestion chips stay in the target language.
  const T = {
    title: "Speaking with Pip", freeTalk: " Free talk", courseTutor: "Course tutor",
    level: "Your level", heard: "Heard", understood: "Understood as",
    hold: " Hold & speak", holdHint: "Hold & speak · slide up = hands-free",
    listening: "I'm listening… keep talking", locked: " Hands-free",
    thinking: "Pip is thinking…", speaking: "Pip is speaking…", tapPip: "Tap Pip ",
    suggestions: "You can say:",
    endSession: " Finish — summary (+15 XP)", again: "Practice again",
    // Summary card headings in the TARGET language (no-English speaking rule).
    summary: lang === "de" ? "Zusammenfassung" : "Résumé",
    canNow: lang === "de" ? "Du kannst jetzt:" : "Tu peux maintenant :",
    fix: lang === "de" ? "Sag es besser:" : "Dis-le mieux :",
    newChunks: lang === "de" ? "Neue Sätze:" : "Nouvelles phrases :",
    next: lang === "de" ? "Nächster Schritt:" : "Prochaine étape :",
    lastSession: lang === "de" ? "Letzte Sitzung" : "Dernière session",
    shadow: lang === "de" ? " Sprich mir nach:" : " Répète après moi :",
    focus: { fluency: " Fluency", accuracy: " Accuracy", shadowing: " Shadowing" } as Record<SpeakingFocus, string>,
    aiLive: "AI tutor live.",
    aiOff: "Course tutor active.",
    errAi: " AI tutor unreachable right now. The course tutor carries on.",
    errNet: " Network problem — try again.",
    trySuggest: " Almost!",
    typeInstead: "Type instead of speaking", hideType: "Hide typing",
    history: "View conversation", send: "Send",
    micDenied: " Microphone blocked.",
    micNone: " No microphone found.",
    micUnsupported: " Speech recognition doesn't work in this browser.",
    micNoSpeech: "Heard nothing — hold the mic and speak again.",
    youSaid: "You:",
  };

  // NO manual level picker (Dev, 2026-12-25): speaking level auto-follows
  // course progress — A1 lessons = A1 speaking; finishing into A2 shifts
  // speaking to A2 automatically, and so on to C2. Guests start Pre-A1/A1.
  const [level, setLevel] = useState<CefrLevel>("A1");
  const [courseLevel, setCourseLevel] = useState<string>("Pre-A1");
  const [focus, setFocus] = useState<SpeakingFocus>("fluency");
  const [scenarioId, setScenarioId] = useState<string>("intro");
  const [step, setStep] = useState(0);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [misses, setMisses] = useState(0);
  const [done, setDone] = useState(false);
  const [call, setCall] = useState<CallState>("idle");
  const [locked, setLocked] = useState(false);
  const [liveText, setLiveText] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [correction, setCorrection] = useState("");
  const [micError, setMicError] = useState("");
  const [showType, setShowType] = useState(false);
  const [aiLive, setAiLive] = useState<boolean | null>(null);
  const [aiMode, setAiMode] = useState(false);
  const [aiSuggest, setAiSuggest] = useState<string[]>([]);
  const [aiTurns, setAiTurns] = useState(0);
  const [shadow, setShadow] = useState("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [corrections, setCorrections] = useState<string[]>([]);
  const [chunksSeen, setChunksSeen] = useState<string[]>([]);
  const [score, setScore] = useState<Score | null>(null);
  const [lastSession, setLastSession] = useState<any>(null);
  const [xpEarned, setXpEarned] = useState<number | null>(null);

  const recRef = useRef<any>(null);
  const finalRef = useRef("");
  const interimRef = useRef("");
  const wantListenRef = useRef(false);   // user intent: hold or lock active
  const lockedRef = useRef(false);
  const holdStartY = useRef<number | null>(null);
  const callRef = useRef<CallState>("idle");
  const replyRef = useRef<(text: string, viaVoice: boolean) => void>(() => {});
  const speakSeqRef = useRef(0);
  const speakTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionKeyRef = useRef("");
  const endingRef = useRef(false);
  const shadowIdxRef = useRef(0);
  const chatAbortRef = useRef<AbortController | null>(null);
  const newSessionKey = () => {
    sessionKeyRef.current = Math.random().toString(36).slice(2) + Date.now().toString(36);
    endingRef.current = false; setXpEarned(null);
  };
  callRef.current = call;
  lockedRef.current = locked;

  const scenario = useMemo(
    () => tutor.scenarios.find((s: any) => s.id === scenarioId) ?? tutor.scenarios[0],
    [tutor, scenarioId],
  );
  const current = scenario.steps[Math.min(step, scenario.steps.length - 1)];

  /* ---------- Pip speaks (TTS, German/French voice, mouth animated) ---------- */
  /** Stop any Pip speech and unblock the UI immediately. */
  function cancelSpeech() {
    speakSeqRef.current++;
    if (speakTimerRef.current) { clearTimeout(speakTimerRef.current); speakTimerRef.current = null; }
    if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
  }
  function speak(text: string, after?: () => void) {
    const clean = (text || "").replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/\s+/g, " ").trim();
    if (!clean) { setCall((c) => (c === "thinking" || c === "speaking" ? "idle" : c)); after?.(); return; }
    // CRITICAL (live-test blocker 2026-12-28): never wait on TTS events to
    // unblock the conversation. Some browsers never fire onstart/onend, so
    // "Pip is thinking…" stuck forever and input/chips/Finish died. We set
    // speaking at once and a watchdog force-clears it after the estimated
    // speech time; input, chips and Finish never depend on TTS state.
    const seq = ++speakSeqRef.current;
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    setCall((c) => (c === "listening" ? c : "speaking"));
    let finished = false;
    const finish = () => {
      if (finished || seq !== speakSeqRef.current) return;
      finished = true;
      if (speakTimerRef.current) { clearTimeout(speakTimerRef.current); speakTimerRef.current = null; }
      setCall((c) => (c === "speaking" || c === "thinking" ? "idle" : c));
      after?.();
    };
    const estMs = Math.min(20000, Math.max(3500, (clean.length * 105) / TTS_RATE[level] + 2500));
    speakTimerRef.current = setTimeout(() => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
      finish();
    }, estMs);
    // Shared helper: most natural de-DE/fr-FR voice + saved Slow/Normal speed.
    speakText(clean, speechLocale(lang), {
      rate: TTS_RATE[level],
      onStart: () => { if (seq === speakSeqRef.current) setCall((c) => (c === "listening" ? c : "speaking")); },
      onEnd: finish,
      onError: finish,
    });
  }
  function pipSays(text: string, after?: () => void) {
    setSubtitle(text);
    speak(text, after);
  }

  function start(id: string, greet = true) {
    const sc = tutor.scenarios.find((s: any) => s.id === id) ?? tutor.scenarios[0];
    cancelSpeech(); newSessionKey(); setMicError("");
    setScenarioId(id); setStep(0); setMisses(0); setDone(false); setInput("");
    setSummary(null); setCorrections([]); setChunksSeen([]); setCorrection(""); setScore(null);
    const opener = focus === "shadowing" ? shadowOpener(lang, level, shadowIdxRef.current) : "";
    setShadow(opener);
    setMsgs([{ from: "bot", text: sc.steps[0].bot }]);
    setSubtitle(sc.steps[0].bot);
    if (greet) speak(opener || sc.steps[0].bot);
    else setCall("idle");
  }
  function startAi(mode: string) {
    cancelSpeech(); newSessionKey(); setMicError("");
    setAiMode(true); setScenarioId(mode); setDone(false); setAiTurns(0); setInput("");
    setSummary(null); setCorrections([]); setChunksSeen([]); setCorrection(""); setScore(null);
    const opener = mode === "free"
      ? (lang === "de" ? "Hallo! Ich bin Pip. Worüber möchtest du heute sprechen?" : "Salut ! Je suis Pip. De quoi veux-tu parler aujourd'hui ?")
      : (tutor.scenarios.find((s: any) => s.id === mode)?.steps[0].bot ?? "");
    const shadowLine = focus === "shadowing" ? shadowOpener(lang, level, shadowIdxRef.current) : "";
    setShadow(shadowLine);
    setMsgs([{ from: "bot", text: opener }]);
    setAiSuggest([]);
    pipSays(shadowLine || opener);
    if (shadowLine) setSubtitle(opener);
  }
  /** Focus switch: shadowing gets a repeat sentence immediately. */
  function changeFocus(f: SpeakingFocus) {
    setFocus(f); setScore(null);
    if (f === "shadowing" && !done) {
      const line = shadowOpener(lang, level, shadowIdxRef.current);
      setShadow(line); speak(line);
    } else if (f !== "shadowing") setShadow("");
  }

  useEffect(() => {
    stopListening(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
    setCall("idle"); setLocked(false); setLiveText(""); setMicError("");
    start("intro", false);
    setAiMode(false); setAiTurns(0); setAiSuggest([]);
    // AI Free talk is the DEFAULT for logged-in users (live-test verdict:
    // scripted-first made the model look weak). Guests get the scripted
    // course tutor (AI route is login-only) with topics still working.
    fetch("/api/speaking/chat").then(async (r) => {
      const d = await r.json().catch(() => ({}));
      const live = r.ok && !!d.ai;
      setAiLive(live);
      if (live) startAi("free");
    }).catch(() => setAiLive(false));
    fetch(`/api/speaking/complete?lang=${lang}`).then((r) => r.json())
      .then((d) => setLastSession(d.sessions?.[0] ?? null)).catch(() => {});
    // Auto level = level of the next unfinished lesson in THIS language.
    fetch(`/api/lessons?lang=${lang}&view=next`).then((r) => r.json()).then((d) => {
      const lvl = String(d?.nextLevel ?? "C2"); // all done -> C2
      setCourseLevel(lvl);
      setLevel((["A1","A2","B1","B2","C1","C2"].includes(lvl) ? lvl : "A1") as CefrLevel);
    }).catch(() => {});
    /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [lang]);
  useEffect(() => () => {
    wantListenRef.current = false;
    try { recRef.current?.stop(); } catch { /* noop */ }
    if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
  }, []);

  async function saveCompletion(sum: Summary | null, turns: number) {
    const r = await fetch("/api/speaking/complete", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang, scenario: aiMode ? `ai-${scenarioId}` : scenario.id, level, focus, turns, sessionKey: sessionKeyRef.current, summary: sum ?? undefined }),
    }).catch(() => null);
    if (r?.status === 401) router.push("/login");
    if (r?.ok) {
      const d = await r.json().catch(() => ({}));
      if (typeof d.xpAwarded === "number") setXpEarned(d.xpAwarded);
      fetch(`/api/speaking/complete?lang=${lang}`).then((x) => x.json())
        .then((x) => setLastSession(x.sessions?.[0] ?? null)).catch(() => {});
    }
  }

  async function replyAi(raw: string, viaVoice: boolean) {
    const text = raw.trim();
    if (!text) return;
    chatAbortRef.current?.abort(); // a new turn always wins over a stuck one
    const myAbort = new AbortController(); chatAbortRef.current = myAbort;
    setTimeout(() => myAbort.abort(), 45000);
    const shadowTarget = focus === "shadowing" ? shadow : ""; // sentence to repeat, before it is replaced
    setInput(""); setCall("thinking"); setCorrection("");
    const history = msgs.filter((m) => m.from !== "tip").map((m) => ({ role: m.from, text: m.interpreted ?? m.text }));
    setMsgs((m) => [...m, { from: "you", text, heard: viaVoice ? text : undefined }]);
    try {
      const r = await fetch("/api/speaking/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, level, mode: scenarioId, focus, inputSource: viaVoice ? "voice" : "text", history, message: text }),
        signal: myAbort.signal,
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.reply) {
        setCall("idle"); setSubtitle(T.errAi);
        setMsgs((m) => [...m, { from: "tip", text: T.errAi }]);
        return;
      }
      // Shadowing: "understood as" is the learner's own repeat, never the
      // tutor's next shadow sentence (live-test misattribution).
      if (shadowTarget) {
        if (norm(text) !== norm(shadowTarget)) {
          setMsgs((m) => m.map((x, i) => (i === m.length - 1 && x.from === "you" ? { ...x, interpreted: text } : x)));
        }
      } else if (d.interpreted && norm(d.interpreted) !== norm(text)) {
        setMsgs((m) => m.map((x, i) => (i === m.length - 1 && x.from === "you" ? { ...x, interpreted: d.interpreted } : x)));
      }
      if (d.correction) { setCorrections((c) => [...c, d.correction]); setCorrection(d.correction); }
      if (d.chunk) setChunksSeen((c) => [...c, d.chunk]);
      if (focus === "shadowing") {
        shadowIdxRef.current += 1;
        setShadow(d.shadow || shadowOpener(lang, level, shadowIdxRef.current));
      } else setShadow("");
      setMsgs((m) => [
        ...m,
        ...(d.correction ? [{ from: "tip" as const, text: ` ${d.correction}` }] : []),
        ...(d.pronunciation ? [{ from: "tip" as const, text: ` ${d.pronunciation}` }] : []),
        ...(d.chunk ? [{ from: "tip" as const, text: ` ${d.chunk}` }] : []),
        { from: "bot" as const, text: d.reply },
      ]);
      setAiSuggest(d.suggestions ?? []);
      setAiTurns((t) => t + 1);
      if (shadowTarget) setScore(shadowScore(text, shadowTarget)); // typed repeat scores too
      else if (viaVoice) setScore(freeTalkScore(text, d.interpreted || "", d.correction || "", d.pronunciation || ""));
      // Correction spoken gently first (target language), then the reply.
      const spoken = [d.correction, focus === "shadowing" && d.shadow ? d.shadow : d.reply].filter(Boolean).join(" ");
      setSubtitle(d.reply);
      setCall("idle"); // reply received: thinking is over, TTS or not
      speak(spoken);
    } catch (e: any) {
      if (e?.name === "AbortError" && chatAbortRef.current !== myAbort) return; // superseded turn
      setCall("idle"); setSubtitle(T.errNet);
      setMsgs((m) => [...m, { from: "tip", text: T.errNet }]);
    }
  }

  async function endSession() {
    if (endingRef.current || done) return; // Finish is never blocked by TTS/thinking state
    endingRef.current = true;
    stopListening(false); cancelSpeech(); setMicError("");
    setCall("thinking");
    let sum: Summary | null = null;
    if (aiMode && aiLive) {
      try {
        const history = msgs.filter((m) => m.from !== "tip").map((m) => ({ role: m.from, text: m.interpreted ?? m.text }));
        const r = await fetch("/api/speaking/chat", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang, level, mode: "summary", history }),
          signal: AbortSignal.timeout(30000),
        });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.summary) sum = d.summary;
      } catch { /* local summary below */ }
    }
    if (!sum || !sum.canDo) sum = localSummary(lang, level, corrections, chunksSeen);
    setSummary(sum); setDone(true); setCall("idle"); setMicError("");
    pipSays(lang === "de" ? "Stark! Das war ein gutes Gespräch. Bis gleich!" : "Super ! C'était une belle conversation. À bientôt !");
    await saveCompletion(sum, aiMode ? aiTurns : step + 1);
  }

  function reply(raw: string, viaVoice = false) {
    if (aiMode) { replyAi(raw, viaVoice); return; }
    const text = raw.trim();
    if (!text || done) return;
    setInput(""); setCorrection("");
    const said = norm(text);
    const groups: string[][] = current.expect ?? [];
    const hit = groups.some((g) => g.some((k) => said.includes(norm(k))));
    if (focus === "shadowing" && shadow) setScore(shadowScore(text, shadow));
    else if (viaVoice) {
      const matched = groups.filter((g) => g.some((k) => said.includes(norm(k)))).length;
      const stars = hit ? (matched >= groups.length ? 5 : 4) : misses >= 1 ? 3 : 2;
      setScore({ stars, percent: null, label: STAR_LABEL[stars],
        detail: hit ? "Pip understood you clearly!" : "Almost!",
        practise: [] });
    }
    const nextMsgs: Msg[] = [...msgs, { from: "you", text, heard: viaVoice ? text : undefined }];
    if (hit || misses >= 1) {
      nextMsgs.push({ from: "tip", text: hit ? " Great job!" : " Let's keep going!" });
      const nextStep = step + 1;
      if (nextStep >= scenario.steps.length) {
        const endLine = lang === "de" ? "Fertig! Du hast das Gespräch geschafft." : "Terminé ! Tu as réussi la conversation.";
        nextMsgs.push({ from: "bot", text: ` ${endLine} +15 XP` });
        setMsgs(nextMsgs); setMisses(0);
        const sum: Summary = localSummary(lang, level, [], []);
        setSummary(sum); setDone(true); saveCompletion(sum, nextStep);
        pipSays(endLine);
      } else {
        nextMsgs.push({ from: "bot", text: scenario.steps[nextStep].bot });
        setMsgs(nextMsgs); setStep(nextStep); setMisses(0);
        pipSays(scenario.steps[nextStep].bot);
      }
    } else {
      const free = (tutor.free ?? []).find((f: any) => f.match.some((k: string) => said.includes(norm(k))));
      nextMsgs.push({ from: "tip", text: T.trySuggest });
      if (free) nextMsgs.push({ from: "bot", text: free.bot });
      nextMsgs.push({ from: "bot", text: current.bot });
      setMsgs(nextMsgs); setMisses(misses + 1);
      setCorrection(T.trySuggest);
      pipSays(free ? `${free.bot} ${current.bot}` : current.bot);
    }
  }
  replyRef.current = reply;

  /* ---------- Mic: hold to talk, slide-up / lock for hands-free ---------- */
  function startListening() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setMicError(T.micUnsupported); setShowType(true); return false; }
    cancelSpeech(); // interrupting Pip is always allowed
    setMicError(""); setScore(null); // new attempt: never show last turn stars
    finalRef.current = ""; interimRef.current = ""; setLiveText("");
    wantListenRef.current = true;
    const rec = new SR();
    // CRITICAL: listen in the language being learned, never English.
    rec.lang = speechLocale(lang);
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalRef.current += res[0].transcript + " ";
        else interim += res[0].transcript;
      }
      interimRef.current = interim;
      setLiveText((finalRef.current + interim).trim());
    };
    rec.onerror = (e: any) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        wantListenRef.current = false; setLocked(false); setCall("idle");
        setMicError(T.micDenied); setShowType(true);
      } else if (e.error === "audio-capture") {
        wantListenRef.current = false; setLocked(false); setCall("idle");
        setMicError(T.micNone); setShowType(true);
      } else if (e.error === "no-speech" && !lockedRef.current) {
        setScore(null); setMicError(T.micNoSpeech);
      }
      // network/aborted: onend decides (restart if still wanted)
    };
    rec.onend = () => {
      // Chrome stops after silence — restart while hold/lock is still on.
      if (wantListenRef.current) {
        try { rec.start(); return; } catch { /* fall through */ }
      }
      if (callRef.current === "listening") setCall("idle");
    };
    recRef.current = rec;
    try { rec.start(); } catch { /* already running */ }
    setCall("listening");
    return true;
  }
  function stopListening(send: boolean) {
    wantListenRef.current = false;
    try { recRef.current?.stop(); } catch { /* noop */ }
    const text = (finalRef.current + " " + interimRef.current).trim();
    finalRef.current = ""; interimRef.current = "";
    if (callRef.current === "listening") setCall("idle");
    if (send) {
      setLiveText("");
      if (text) replyRef.current(text, true);
      else { setScore(null); setMicError(T.micNoSpeech); }
    }
  }
  function onMicDown(e: React.PointerEvent) {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (locked) { setLocked(false); stopListening(true); return; } // tap while locked = send
    if (done) return; // even while Pip speaks/thinks, holding the mic interrupts
    holdStartY.current = e.clientY;
    startListening();
  }
  function onMicMove(e: React.PointerEvent) {
    if (holdStartY.current == null || locked || callRef.current !== "listening") return;
    if (holdStartY.current - e.clientY > 70) { // slide up = lock hands-free
      setLocked(true);
      holdStartY.current = null;
    }
  }
  function onMicUp() {
    holdStartY.current = null;
    if (lockedRef.current) return; // locked: keep listening until tapped
    if (callRef.current === "listening") stopListening(true);
  }
  function toggleLock() {
    if (locked) { setLocked(false); stopListening(true); return; }
    if (done) return;
    if (startListening()) setLocked(true);
  }
  /** Suggestion chip: Pip speaks it aloud, then it counts as your answer.
   *  viaVoice=false: tapping a chip is not speaking, so no stars for it. */
  function tapChip(s: string) {
    if (call === "listening" || done) return; // speaking/thinking never blocks chips
    setSubtitle(s);
    speak(s, () => replyRef.current(s, false));
  }

  const mood: MascotMood =
    done ? "celebrate"
    : call === "listening" ? "listening"
    : call === "speaking" ? "speaking"
    : call === "thinking" ? "think"
    : correction ? "encourage" : "happy";
  const status =
    call === "listening" ? (locked ? T.locked : T.listening)
    : call === "thinking" ? T.thinking
    : call === "speaking" ? T.speaking
    : done ? ` +${xpEarned ?? 15} XP` : T.holdHint;
  const suggestions: string[] = aiMode ? aiSuggest : (current.suggest ?? []);

  if (!ready) return <Skeleton variant="speaking" label="Loading speaking practice" />;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;
  return (
    <div className="mx-auto max-w-2xl select-none py-6 [-webkit-touch-callout:none] sm:py-10">
      <p className="eyebrow"> Voice call · {LANG_LABEL[lang].name}</p>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-3xl font-extrabold leading-tight sm:text-4xl">{T.title} <Icon name={LANG_LABEL[lang].flag} /></h1>
        {isGuest && <GuestLanguageChip lang={lang} onChange={reopenPicker} />}
      </div>

      {/* Small controls: auto level label (no picker) + focus + scenario */}
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span className="chip bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand"
          title="Pip's level follows your lessons automatically">
          <Icon name="target" /> {T.level}: {courseLevel}{courseLevel !== level ? ` · speaking ${level}` : ""} · auto
        </span>
        <span className="mx-1 text-ink/20">|</span>
        {SPEAKING_FOCI.map((f) => (
          <button key={f.id} onClick={() => changeFocus(f.id)}
            className={`chip px-3 py-1.5 text-xs font-bold ${focus === f.id ? "chip-on-blue" : "bg-ink/5"}`}>{T.focus[f.id]}</button>
        ))}
        <span className="ml-auto"><TtsSpeedToggle /></span>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {aiLive && (
          <button onClick={() => startAi("free")}
            className={`chip px-4 py-2 text-sm font-semibold ${aiMode && scenarioId === "free" ? "chip-on" : "bg-ink/5"}`}>
            {T.freeTalk}
          </button>
        )}
        {tutor.scenarios.map((s: any) => (
          <button key={s.id} onClick={() => (aiLive ? startAi(s.id) : start(s.id))}
            className={`chip px-4 py-2 text-sm font-semibold ${scenarioId === s.id && (!aiLive || aiMode) ? "chip-on" : "bg-ink/5"}`}>
            {({ intro: " Introduce yourself", cafe: " At the café", shopping: " Shopping", directions: " Asking directions", doctor: " At the doctor" } as Record<string, string>)[s.id] ?? s.title}
          </button>
        ))}
        {aiLive && (
          <button onClick={() => { setAiMode(false); start(scenarioId === "free" ? "intro" : scenarioId); }}
            className={`chip px-4 py-2 text-sm font-semibold ${!aiMode ? "chip-on" : "bg-ink/5"}`}>{T.courseTutor}</button>
        )}
      </div>

      {/* ===== Voice-call stage: Pip large in the centre ===== */}
      <div className="card relative select-none overflow-hidden !px-4 !py-6 text-center [-webkit-touch-callout:none] sm:!px-8"
        onContextMenu={(e) => e.preventDefault()}>
        {done && <Confetti />}
        <div className="flex justify-center">
          <Mascot size={210} lang={lang} mood={mood} talking={call === "speaking"}
            message={undefined} />
        </div>

        {/* Waveform while listening / speaking */}
        <div className="wave mx-auto mt-1 w-fit" data-live={call === "listening" || call === "speaking"} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <span key={i} style={{ animationDelay: `${i * 0.09}s`, background: call === "speaking" ? "#0284c7" : undefined }} />
          ))}
        </div>
        <p className="mt-1 text-sm font-bold text-ink/60" role="status">{status}</p>

        {/* Subtitle: what Pip just said */}
        {subtitle && (
          <p className="target mx-auto mt-3 max-w-md rounded-2xl bg-paper px-4 py-3 text-lg font-bold leading-snug">
            {subtitle}
            <button aria-label="Listen again" className="ml-2 text-brand" onClick={() => speak(subtitle)}><Icon name="volume" /> </button>
          </p>
        )}
        {/* Live transcript while you speak */}
        {call === "listening" && (
          <p className="mx-auto mt-3 max-w-md rounded-2xl bg-brand/10 px-4 py-2.5 font-semibold text-brand">
            {T.youSaid} {liveText || "…"}
          </p>
        )}
        {score && !micError && call !== "listening" && (
          <div className="mx-auto mt-3 max-w-md rounded-2xl bg-sky-50 px-4 py-3 ring-2 ring-bleu/15"
            role="status" aria-label={`Speaking score: ${score.stars} of 5 stars`}>
            <p className="text-xs font-extrabold uppercase tracking-wide text-bleu">Your speaking stars</p>
            <p className="mt-0.5 text-3xl leading-none" aria-hidden="true">
              {Array.from({length: score.stars}).map((_,i)=><Icon key={i} name="star" />)}<span className="opacity-25">{Array.from({length: 5-score.stars}).map((_,i)=><Icon key={i} name="star" />)}</span>
              {score.percent !== null && <span className="ml-2 align-middle text-base font-extrabold text-ink/70">{score.percent}%</span>}
            </p>
            <p className="mt-1.5 font-bold">{score.label}</p>
            <p className="text-sm text-ink/60">{score.detail}</p>
            {score.practise.length > 0 && (
              <p className="mt-1 text-sm text-ink/60">Words to practise:{" "}
                <strong className="target">{score.practise.join(" · ")}</strong></p>
            )}
            <p className="mt-1 text-xs text-ink/40">Stars are a friendly guess from what Pip heard — not an exam mark.</p>
          </div>
        )}
        {correction && call !== "listening" && (
          <p className="mx-auto mt-3 max-w-md rounded-2xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900">
            <Icon name="pen" /> <span className="target">{correction}</span>
          </p>
        )}
        {shadow && (
          <p className="mx-auto mt-3 max-w-md rounded-2xl bg-ink/5 px-4 py-2.5 text-sm">
            {T.shadow} <strong className="target">{shadow}</strong>
            <button aria-label="Listen again" className="ml-2 text-brand" onClick={() => speak(shadow)}><Icon name="volume" /> </button>
          </p>
        )}
        {micError && !done && (
          <p className="mx-auto mt-3 max-w-md rounded-2xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">{micError}</p>
        )}

        {summary && (
          <div className="mx-auto mt-4 max-w-md rounded-2xl bg-emerald-50 px-4 py-3 text-left text-sm text-emerald-900">
            <p className="font-bold">{T.summary} · +{xpEarned ?? 15} XP</p>
            <p className="mt-1"><strong>{T.canNow}</strong> <span className="gloss">{summary.canDo}</span></p>
            {summary.mistakes.length > 0 && <><p className="mt-2 font-semibold">{T.fix}</p><ul className="list-disc pl-5">{summary.mistakes.map((x, i) => <li key={i} className="target">{x}</li>)}</ul></>}
            {summary.chunks.length > 0 && <><p className="mt-2 font-semibold">{T.newChunks}</p><ul className="list-disc pl-5">{summary.chunks.map((x, i) => <li key={i} className="target">{x}</li>)}</ul></>}
            {summary.nextStep && <p className="mt-2"><strong>{T.next}</strong> {summary.nextStep}</p>}
          </div>
        )}

        {/* Suggestion chips that speak */}
        {!done && suggestions.length > 0 && call !== "listening" && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink/40">{T.suggestions}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {suggestions.map((s) => (
                <button key={s} onClick={() => tapChip(s)}
                  className="chip target bg-ink/5 px-4 py-2.5 text-sm font-semibold hover:bg-ink/10">
                  <Icon name="volume" /> {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ONE big mic button: hold to talk, slide up / lock hands-free */}
        {!done ? (
          <div className="mt-6 flex flex-col items-center gap-2">
            <div className="flex items-end gap-4">
              <span className="w-12" aria-hidden="true" />
              <button
                type="button"
                className="mic-btn touch-none select-none [-webkit-touch-callout:none]"
                data-live={call === "listening" && !locked}
                data-locked={locked}
                aria-label={T.hold}
                onPointerDown={onMicDown}
                onPointerMove={onMicMove}
                onPointerUp={onMicUp}
                onPointerCancel={onMicUp}
                onContextMenu={(e) => e.preventDefault()}
              >
                <Icon name={locked ? "lock" : "mic"} className="h-9 w-9" />
              </button>
              <button
                type="button"
                onClick={toggleLock}
                aria-label={locked ? T.locked : "Lock hands-free"}
                aria-pressed={locked}
                className={`flex h-12 w-12 items-center justify-center rounded-full border-2 text-xl transition ${
                  locked ? "border-bleu bg-bleu text-white" : "border-ink/10 bg-white hover:border-bleu/50"
                }`}
              >
                {locked ? "" : <Icon name="lock" />}
              </button>
            </div>
            <p className="text-sm font-extrabold">{locked ? T.locked : T.hold}</p>
            {(aiTurns > 0 || step > 0) && (
              <button onClick={endSession} className="mt-1 text-sm font-semibold text-brand">
                {T.endSession}
              </button>
            )}
          </div>
        ) : (
          <div className="mt-6">
            <button className="btn-primary" onClick={() => (aiLive ? startAi(scenarioId) : start(scenarioId))}>{T.again}</button>
          </div>
        )}

        {/* Typing: fallback toggle only */}
        {!done && (
          <div className="mt-4">
            <button onClick={() => setShowType((v) => !v)} className="text-xs font-semibold text-ink/45 underline">
              {showType ? T.hideType : T.typeInstead}
            </button>
            {showType && (
              <form className="mx-auto mt-2 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); reply(input); }}>
                <input className="input flex-1 select-text" value={input} onChange={(e) => setInput(e.target.value)}
                  placeholder={`Reply in ${LANG_LABEL[lang].name}…`} />
                <button className="btn-primary" type="submit">{T.send}</button>
              </form>
            )}
          </div>
        )}
      </div>

      {lastSession && (lastSession.canDo || lastSession.nextStep) && (
        <div className="mt-4 rounded-3xl border border-ink/10 bg-white px-5 py-3 text-sm">
          <p className="section-title text-sm text-ink/60">{T.lastSession}{lastSession.createdAt ? ` · ${new Date(lastSession.createdAt).toLocaleDateString()}` : ""}</p>
          {lastSession.canDo && <p className="target mt-1">{lastSession.canDo}</p>}
          {lastSession.nextStep && <p className="target mt-0.5 text-ink/60">{lastSession.nextStep}</p>}
        </div>
      )}

      {/* Transcript history: small + collapsible */}
      <details className="mt-4 rounded-3xl border border-ink/10 bg-white px-5 py-3">
        <summary className="section-title cursor-pointer text-sm text-ink/60">{T.history} ({msgs.length})</summary>
        <div className="mt-3 space-y-2">
          {msgs.map((m, i) => (
            <div key={i} className={m.from === "you" ? "text-right" : ""}>
              <div className={`inline-block max-w-[85%] rounded-2xl px-3.5 py-2 text-left text-sm ${
                m.from === "you" ? "bg-brand text-white"
                : m.from === "tip" ? "bg-amber-50 text-amber-900"
                : "bg-paper"}`}>
                <p>{m.text}
                  {m.from === "bot" && (
                    <button aria-label="Listen" className="ml-2 text-brand" onClick={() => speak(m.text)}><Icon name="volume" /> </button>
                  )}
                </p>
                {m.heard && <p className="mt-1 text-xs opacity-70"><Icon name="mic" /> {T.heard}: “{m.heard}”</p>}
                {m.interpreted && <p className="mt-1 text-xs opacity-90"><Icon name="bulb" /> {T.understood}: {m.interpreted}</p>}
              </div>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Skeleton variant="speaking" />}><SpeakingInner /></Suspense>; }
