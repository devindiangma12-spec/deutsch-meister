"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import LangToggle from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import { LANG_LABEL } from "@/lib/choice";
import { CEFR_LEVELS, SPEAKING_FOCI, speechLocale, type CefrLevel, type SpeakingFocus } from "@/lib/speaking";
import tutorData from "@/data/tutor.json";
import Mascot, { Confetti, type MascotMood } from "@/components/Mascot";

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
    .replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim();
}
const TTS_RATE: Record<CefrLevel, number> = { A1: 0.8, A2: 0.88, B1: 0.95, B2: 1.0, C1: 1.05, C2: 1.1 };

function SpeakingInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang, setLang, single } = useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const tutor: any = (tutorData as any)[lang];
  const T = lang === "de" ? {
    title: "Sprechen mit Pip", freeTalk: "🦊 Freies Gespräch", courseTutor: "Kurs-Tutor",
    level: "Niveau", heard: "Gehört", understood: "Verstanden als",
    hold: "🎤 Halten & sprechen", holdHint: "Knopf gedrückt halten, sprechen, loslassen. Nach oben wischen = freihändig 🔒",
    listening: "Ich höre zu… sprich weiter", locked: "🔒 Freihändig — tippen zum Senden",
    thinking: "Pip denkt nach…", speaking: "Pip spricht…", tapPip: "Tippe Pip an 👋",
    suggestions: "Du kannst sagen — tippen, Pip spricht es vor",
    endSession: "🏁 Fertig — Zusammenfassung (+15 XP)", again: "Nochmal üben",
    summary: "🎉 Zusammenfassung · +15 XP", canNow: "Du kannst jetzt:", fix: "Besser so:",
    newChunks: "Neue Sätze:", next: "Weiter:", shadow: "🪞 Sprich mir nach:",
    focus: { fluency: "🗣️ Flüssig", accuracy: "🎯 Genau", shadowing: "🪞 Nachsprechen" } as Record<SpeakingFocus, string>,
    aiLive: "KI-Tutor ist da — freies Gespräch A1–C2.",
    aiOff: "Kurs-Tutor aktiv. Der KI-Tutor startet, sobald sein Schlüssel auf dem Server ist.",
    errAi: "⚠️ KI-Tutor gerade nicht erreichbar. Der Kurs-Tutor geht weiter.",
    errNet: "⚠️ Netzproblem — versuch es nochmal.",
    trySuggest: "💡 Fast! Nimm einen Vorschlag unten — oder sag es auf deine Art.",
    localNext: "Übe dasselbe Gespräch noch einmal laut, ein bisschen schneller.",
    scriptedNext: "Versuch dasselbe Gespräch nur mit Sprechen — ohne Tippen.",
    typeInstead: "⌨️ Schreiben statt sprechen", hideType: "⌨️ Schreiben ausblenden",
    history: "Gespräch ansehen", send: "Senden",
    micDenied: "🎤 Mikrofon blockiert. Erlaube das Mikrofon im Browser (Schloss-Symbol oben), dann halte den Knopf nochmal. Oder schreib unten.",
    micNone: "🎤 Kein Mikrofon gefunden. Schließ eines an — oder schreib unten.",
    micUnsupported: "🎤 Spracherkennung geht in diesem Browser nicht (Chrome geht am besten). Schreib unten weiter.",
    micNoSpeech: "🎤 Nichts gehört — halte den Knopf und sprich ein bisschen lauter.",
    youSaid: "Du:",
  } : {
    title: "Parler avec Pip", freeTalk: "🦊 Discussion libre", courseTutor: "Tuteur du cours",
    level: "Niveau", heard: "Entendu", understood: "Compris comme",
    hold: "🎤 Maintiens & parle", holdHint: "Maintiens le bouton, parle, relâche. Glisse vers le haut = mains libres 🔒",
    listening: "J'écoute… continue de parler", locked: "🔒 Mains libres — touche pour envoyer",
    thinking: "Pip réfléchit…", speaking: "Pip parle…", tapPip: "Touche Pip 👋",
    suggestions: "Tu peux dire — touche, Pip le dit à voix haute",
    endSession: "🏁 Terminer — résumé (+15 XP)", again: "Pratiquer encore",
    summary: "🎉 Résumé · +15 XP", canNow: "Tu peux maintenant :", fix: "Mieux comme ça :",
    newChunks: "Nouvelles phrases :", next: "Ensuite :", shadow: "🪞 Répète après moi :",
    focus: { fluency: "🗣️ Libre", accuracy: "🎯 Juste", shadowing: "🪞 Répéter" } as Record<SpeakingFocus, string>,
    aiLive: "Tuteur IA actif — discussion libre A1–C2.",
    aiOff: "Tuteur du cours actif. Le tuteur IA démarre dès que sa clé est sur le serveur.",
    errAi: "⚠️ Tuteur IA injoignable pour le moment. Le tuteur du cours continue.",
    errNet: "⚠️ Problème de réseau — réessaie.",
    trySuggest: "💡 Presque ! Prends une suggestion ci-dessous — ou dis-le à ta façon.",
    localNext: "Refais la même conversation à voix haute, un peu plus vite.",
    scriptedNext: "Essaie la même conversation en parlant seulement — sans écrire.",
    typeInstead: "⌨️ Écrire au lieu de parler", hideType: "⌨️ Masquer l'écriture",
    history: "Voir la conversation", send: "Envoyer",
    micDenied: "🎤 Micro bloqué. Autorise le micro dans le navigateur (icône cadenas en haut), puis maintiens encore. Ou écris ci-dessous.",
    micNone: "🎤 Aucun micro trouvé. Branche-en un — ou écris ci-dessous.",
    micUnsupported: "🎤 La reconnaissance vocale ne marche pas dans ce navigateur (Chrome marche le mieux). Écris ci-dessous.",
    micNoSpeech: "🎤 Rien entendu — maintiens le bouton et parle un peu plus fort.",
    youSaid: "Toi :",
  };

  const [level, setLevel] = useState<CefrLevel>("A1");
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

  const recRef = useRef<any>(null);
  const finalRef = useRef("");
  const interimRef = useRef("");
  const wantListenRef = useRef(false);   // user intent: hold or lock active
  const lockedRef = useRef(false);
  const holdStartY = useRef<number | null>(null);
  const callRef = useRef<CallState>("idle");
  const replyRef = useRef<(text: string, viaVoice: boolean) => void>(() => {});
  callRef.current = call;
  lockedRef.current = locked;

  const scenario = useMemo(
    () => tutor.scenarios.find((s: any) => s.id === scenarioId) ?? tutor.scenarios[0],
    [tutor, scenarioId],
  );
  const current = scenario.steps[Math.min(step, scenario.steps.length - 1)];

  /* ---------- Pip speaks (TTS, German/French voice, mouth animated) ---------- */
  function speak(text: string, after?: () => void) {
    if (!text || typeof window === "undefined" || !("speechSynthesis" in window)) { after?.(); return; }
    const clean = text.replace(/[🎉✅👍💡✏️🔊💬🪞🦊🤖🎤🔒🏁👋]/gu, "").trim();
    if (!clean) { after?.(); return; }
    const u = new SpeechSynthesisUtterance(clean);
    const locale = speechLocale(lang);
    u.lang = locale;
    u.rate = TTS_RATE[level];
    const voice = speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith(locale.slice(0, 2)));
    if (voice) u.voice = voice;
    u.onstart = () => setCall("speaking");
    u.onend = () => { setCall((c) => (c === "speaking" ? "idle" : c)); after?.(); };
    u.onerror = () => { setCall((c) => (c === "speaking" ? "idle" : c)); after?.(); };
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }
  function pipSays(text: string, after?: () => void) {
    setSubtitle(text);
    speak(text, after);
  }

  function start(id: string, greet = true) {
    const sc = tutor.scenarios.find((s: any) => s.id === id) ?? tutor.scenarios[0];
    setScenarioId(id); setStep(0); setMisses(0); setDone(false); setInput("");
    setSummary(null); setCorrections([]); setChunksSeen([]); setShadow(""); setCorrection("");
    setMsgs([{ from: "bot", text: sc.steps[0].bot }]);
    setSubtitle(sc.steps[0].bot);
    if (greet) speak(sc.steps[0].bot);
  }
  function startAi(mode: string) {
    setAiMode(true); setScenarioId(mode); setDone(false); setAiTurns(0); setInput("");
    setSummary(null); setCorrections([]); setChunksSeen([]); setShadow(""); setCorrection("");
    const opener = mode === "free"
      ? (lang === "de" ? "Hallo! Ich bin Pip. Worüber möchtest du heute sprechen?" : "Salut ! Je suis Pip. De quoi veux-tu parler aujourd'hui ?")
      : (tutor.scenarios.find((s: any) => s.id === mode)?.steps[0].bot ?? "");
    setMsgs([{ from: "bot", text: opener }]);
    setAiSuggest([]);
    pipSays(opener);
  }

  useEffect(() => {
    stopListening(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
    setCall("idle"); setLocked(false); setLiveText(""); setMicError("");
    start("intro", false);
    setAiMode(false); setAiTurns(0); setAiSuggest([]);
    fetch("/api/speaking/chat").then((r) => r.json()).then((d) => setAiLive(!!d.ai)).catch(() => setAiLive(false));
    fetch("/api/dashboard").then((r) => r.json()).then((d) => {
      const cefr = String(d?.[lang]?.cefr ?? "");
      setLevel(cefr.includes("A2 complete") ? "B1" : cefr.includes("A1 complete") ? "A2" : "A1");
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
      body: JSON.stringify({ lang, scenario: aiMode ? `ai-${scenarioId}` : scenario.id, level, focus, turns, summary: sum ?? undefined }),
    }).catch(() => null);
    if (r?.status === 401) router.push("/login");
  }

  async function replyAi(raw: string, viaVoice: boolean) {
    const text = raw.trim();
    if (!text || callRef.current === "thinking") return;
    setInput(""); setCall("thinking"); setCorrection("");
    const history = msgs.filter((m) => m.from !== "tip").map((m) => ({ role: m.from, text: m.interpreted ?? m.text }));
    setMsgs((m) => [...m, { from: "you", text, heard: viaVoice ? text : undefined }]);
    try {
      const r = await fetch("/api/speaking/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, level, mode: scenarioId, focus, inputSource: viaVoice ? "voice" : "text", history, message: text }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.reply) {
        setCall("idle"); setSubtitle(T.errAi);
        setMsgs((m) => [...m, { from: "tip", text: T.errAi }]);
        return;
      }
      if (d.interpreted && norm(d.interpreted) !== norm(text)) {
        setMsgs((m) => m.map((x, i) => (i === m.length - 1 && x.from === "you" ? { ...x, interpreted: d.interpreted } : x)));
      }
      if (d.correction) { setCorrections((c) => [...c, d.correction]); setCorrection(d.correction); }
      if (d.chunk) setChunksSeen((c) => [...c, d.chunk]);
      setShadow(focus === "shadowing" ? (d.shadow || "") : "");
      setMsgs((m) => [
        ...m,
        ...(d.correction ? [{ from: "tip" as const, text: `✏️ ${d.correction}` }] : []),
        ...(d.pronunciation ? [{ from: "tip" as const, text: `🔊 ${d.pronunciation}` }] : []),
        ...(d.chunk ? [{ from: "tip" as const, text: `💬 ${d.chunk}` }] : []),
        { from: "bot" as const, text: d.reply },
      ]);
      setAiSuggest(d.suggestions ?? []);
      setAiTurns((t) => t + 1);
      // Correction spoken gently first (target language), then the reply.
      const spoken = [d.correction, focus === "shadowing" && d.shadow ? d.shadow : d.reply].filter(Boolean).join(" ");
      setSubtitle(d.reply);
      speak(spoken);
    } catch {
      setCall("idle"); setSubtitle(T.errNet);
      setMsgs((m) => [...m, { from: "tip", text: T.errNet }]);
    }
  }

  async function endSession() {
    if (call === "thinking") return;
    stopListening(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
    setCall("thinking");
    let sum: Summary | null = null;
    if (aiMode && aiLive) {
      try {
        const history = msgs.filter((m) => m.from !== "tip").map((m) => ({ role: m.from, text: m.interpreted ?? m.text }));
        const r = await fetch("/api/speaking/chat", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang, level, mode: "summary", history }),
        });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.summary) sum = d.summary;
      } catch { /* local summary below */ }
    }
    if (!sum) {
      sum = {
        mistakes: corrections.slice(0, 5), chunks: chunksSeen.slice(0, 5),
        canDo: lang === "de" ? `Gespräch auf Niveau ${level} führen` : `Tenir une conversation au niveau ${level}`,
        nextStep: T.localNext,
      };
    }
    setSummary(sum); setDone(true); setCall("idle");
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
    const nextMsgs: Msg[] = [...msgs, { from: "you", text, heard: viaVoice ? text : undefined }];
    if (hit || misses >= 1) {
      nextMsgs.push({ from: "tip", text: hit ? (lang === "de" ? "✅ Gut gemacht!" : "✅ Très bien !") : (lang === "de" ? "👍 Weiter geht's!" : "👍 On continue !") });
      const nextStep = step + 1;
      if (nextStep >= scenario.steps.length) {
        const endLine = lang === "de" ? "Fertig! Du hast das Gespräch geschafft." : "Terminé ! Tu as réussi la conversation.";
        nextMsgs.push({ from: "bot", text: `🎉 ${endLine} +15 XP` });
        setMsgs(nextMsgs); setMisses(0);
        const sum: Summary = { mistakes: [], chunks: [], canDo: `${scenario.title} (${scenario.level})`, nextStep: T.scriptedNext };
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
    if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
    setMicError("");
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
        setMicError(T.micNoSpeech);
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
      else setMicError(T.micNoSpeech);
    }
  }
  function onMicDown(e: React.PointerEvent) {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    if (locked) { setLocked(false); stopListening(true); return; } // tap while locked = send
    if (call === "thinking" || done) return;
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
    if (call === "thinking" || done) return;
    if (startListening()) setLocked(true);
  }
  /** Suggestion chip: Pip speaks it aloud, then it counts as your answer. */
  function tapChip(s: string) {
    if (call === "thinking" || call === "listening") return;
    setSubtitle(s);
    speak(s, () => replyRef.current(s, true));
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
    : done ? "🎉 +15 XP" : T.holdHint;
  const suggestions: string[] = aiMode ? aiSuggest : (current.suggest ?? []);

  return (
    <div className="mx-auto max-w-2xl py-6 sm:py-10">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">{T.title} {LANG_LABEL[lang].flag}</h1>
        {!single && <LangToggle lang={lang} setLang={setLang} />}
      </div>
      <p className="mb-4 text-sm text-ink/50">{aiLive ? T.aiLive : T.aiOff}</p>

      {/* Small controls: level A1–C2 + focus + scenario */}
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-bold uppercase tracking-wide text-ink/40">{T.level}</span>
        {CEFR_LEVELS.map((l) => (
          <button key={l} onClick={() => setLevel(l)}
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${level === l ? "bg-brand text-white" : "bg-ink/5"}`}>{l}</button>
        ))}
        <span className="mx-1 text-ink/20">|</span>
        {SPEAKING_FOCI.map((f) => (
          <button key={f.id} onClick={() => setFocus(f.id)}
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${focus === f.id ? "bg-bleu text-white" : "bg-ink/5"}`}>{T.focus[f.id]}</button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {aiLive && (
          <button onClick={() => startAi("free")}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${aiMode && scenarioId === "free" ? "bg-brand text-white" : "bg-ink/5"}`}>
            {T.freeTalk}
          </button>
        )}
        {tutor.scenarios.map((s: any) => (
          <button key={s.id} onClick={() => (aiLive ? startAi(s.id) : start(s.id))}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${scenarioId === s.id && (!aiLive || aiMode) ? "bg-brand text-white" : "bg-ink/5"}`}>
            {({ intro: lang === "de" ? "👋 Sich vorstellen" : "👋 Se présenter", cafe: lang === "de" ? "☕ Im Café" : "☕ Au café", shopping: lang === "de" ? "🛒 Einkaufen" : "🛒 Faire des achats", directions: lang === "de" ? "🧭 Weg fragen" : "🧭 Demander le chemin", doctor: lang === "de" ? "🩺 Beim Arzt" : "🩺 Chez le médecin" } as Record<string, string>)[s.id] ?? s.title} · {s.level}
          </button>
        ))}
        {aiLive && aiMode && (
          <button onClick={() => { setAiMode(false); start(scenarioId === "free" ? "intro" : scenarioId); }}
            className="rounded-full bg-ink/5 px-3 py-1.5 text-sm font-semibold">{T.courseTutor}</button>
        )}
      </div>

      {/* ===== Voice-call stage: Pip large in the centre ===== */}
      <div className="card relative overflow-hidden !px-4 !py-6 text-center sm:!px-8">
        {done && <Confetti />}
        <div className="flex justify-center">
          <Mascot size={210} lang={lang} mood={mood} talking={call === "speaking"}
            message={call === "idle" && !done ? T.tapPip : undefined} />
        </div>

        {/* Waveform while listening / speaking */}
        <div className="wave mx-auto mt-1 w-fit" data-live={call === "listening" || call === "speaking"} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <span key={i} style={{ animationDelay: `${i * 0.09}s`, background: call === "speaking" ? "#2456a6" : undefined }} />
          ))}
        </div>
        <p className="mt-1 text-sm font-bold text-ink/60" role="status">{status}</p>

        {/* Subtitle: what Pip just said */}
        {subtitle && (
          <p className="mx-auto mt-3 max-w-md rounded-2xl bg-paper px-4 py-3 text-lg font-bold leading-snug">
            {subtitle}
            <button aria-label="Listen again" className="ml-2 text-brand" onClick={() => speak(subtitle)}>🔊</button>
          </p>
        )}
        {/* Live transcript while you speak */}
        {call === "listening" && (
          <p className="mx-auto mt-3 max-w-md rounded-2xl bg-brand/10 px-4 py-2.5 font-semibold text-brand">
            {T.youSaid} {liveText || "…"}
          </p>
        )}
        {correction && call !== "listening" && (
          <p className="mx-auto mt-3 max-w-md rounded-2xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900">
            ✏️ {correction}
          </p>
        )}
        {shadow && (
          <p className="mx-auto mt-3 max-w-md rounded-2xl bg-ink/5 px-4 py-2.5 text-sm">
            {T.shadow} <strong>{shadow}</strong>
            <button aria-label="Listen again" className="ml-2 text-brand" onClick={() => speak(shadow)}>🔊</button>
          </p>
        )}
        {micError && (
          <p className="mx-auto mt-3 max-w-md rounded-2xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">{micError}</p>
        )}

        {summary && (
          <div className="mx-auto mt-4 max-w-md rounded-2xl bg-emerald-50 px-4 py-3 text-left text-sm text-emerald-900">
            <p className="font-bold">{T.summary}</p>
            <p className="mt-1"><strong>{T.canNow}</strong> {summary.canDo}</p>
            {summary.mistakes.length > 0 && <><p className="mt-2 font-semibold">{T.fix}</p><ul className="list-disc pl-5">{summary.mistakes.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
            {summary.chunks.length > 0 && <><p className="mt-2 font-semibold">{T.newChunks}</p><ul className="list-disc pl-5">{summary.chunks.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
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
                  className="rounded-full bg-ink/5 px-3.5 py-2 text-sm font-semibold hover:bg-ink/10">
                  🔊 {s}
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
                className="mic-btn"
                data-live={call === "listening" && !locked}
                data-locked={locked}
                aria-label={T.hold}
                onPointerDown={onMicDown}
                onPointerMove={onMicMove}
                onPointerUp={onMicUp}
                onPointerCancel={onMicUp}
                onContextMenu={(e) => e.preventDefault()}
              >
                {locked ? "🔒" : "🎤"}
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
                {locked ? "🔓" : "🔒"}
              </button>
            </div>
            <p className="text-sm font-extrabold">{locked ? T.locked : T.hold}</p>
            {(aiTurns > 0 || step > 0) && (
              <button onClick={endSession} disabled={call === "thinking"} className="mt-1 text-sm font-semibold text-brand">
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
                <input className="input flex-1" value={input} onChange={(e) => setInput(e.target.value)}
                  placeholder={lang === "de" ? "Antworte auf Deutsch…" : "Réponds en français…"} />
                <button className="btn-primary" type="submit">{T.send}</button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Transcript history: small + collapsible */}
      <details className="mt-4 rounded-3xl border border-ink/10 bg-white px-5 py-3">
        <summary className="cursor-pointer text-sm font-bold text-ink/60">{T.history} ({msgs.length})</summary>
        <div className="mt-3 space-y-2">
          {msgs.map((m, i) => (
            <div key={i} className={m.from === "you" ? "text-right" : ""}>
              <div className={`inline-block max-w-[85%] rounded-2xl px-3.5 py-2 text-left text-sm ${
                m.from === "you" ? "bg-brand text-white"
                : m.from === "tip" ? "bg-amber-50 text-amber-900"
                : "bg-paper"}`}>
                <p>{m.text}
                  {m.from === "bot" && (
                    <button aria-label="Listen" className="ml-2 text-brand" onClick={() => speak(m.text)}>🔊</button>
                  )}
                </p>
                {m.heard && <p className="mt-1 text-xs opacity-70">🎤 {T.heard}: “{m.heard}”</p>}
                {m.interpreted && <p className="mt-1 text-xs opacity-90">💡 {T.understood}: {m.interpreted}</p>}
              </div>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
export default function Page() { return <Suspense><SpeakingInner /></Suspense>; }
