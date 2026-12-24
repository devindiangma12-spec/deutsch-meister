"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import LangToggle from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import { LANG_LABEL } from "@/lib/choice";
import { CEFR_LEVELS, SPEAKING_FOCI, speechLocale, type CefrLevel, type SpeakingFocus } from "@/lib/speaking";
import tutorData from "@/data/tutor.json";
import Mascot from "@/components/Mascot";

/**
 * Speaking practice, A1→C2, human-like.
 *  - AI tutor (advanced): Lena/Camille, a warm native friend configured by
 *    prompt (src/lib/speaking.ts) — short turns, one question at a time,
 *    react first, correct gently, level-adaptive vocabulary/speed/complexity.
 *  - Transcript-robust: speech recognition ALWAYS listens in the target
 *    language (de-DE / fr-FR), the learner sees what was heard and what the
 *    tutor understood ("interpreted"), and garbled transcripts are read as
 *    the intended German/French — never mocked, never a forced repeat.
 *  - Course tutor: rule-based/scripted fallback, honestly labelled.
 *  - Fluency / accuracy / shadowing focus; end-of-session summary (mistakes,
 *    new chunks, can-do) saved to that language's progress.
 *  - Fixed language rule (Dev): same language in, understood and answered
 *    in that same language — NO English translation/explanation layer here.
 *    Stuck or "how do I say…?" → tutor helps say it in de/fr and the
 *    conversation continues in de/fr, teaching inside the talk.
 */
type Msg = { from: "bot" | "you" | "tip"; text: string; heard?: string; interpreted?: string };
type Summary = { mistakes: string[]; chunks: string[]; canDo: string; nextStep: string };

function norm(s: string) {
  return s.toLowerCase()
    .replace(/ß/g, "ss").replace(/[äàâ]/g, "a").replace(/[öô]/g, "o")
    .replace(/[üûù]/g, "u").replace(/[éèêë]/g, "e").replace(/[îï]/g, "i").replace(/ç/g, "c")
    .replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim();
}
/** TTS speed grows with level: slow and clear at A1, natural by B2+. */
const TTS_RATE: Record<CefrLevel, number> = { A1: 0.8, A2: 0.88, B1: 0.95, B2: 1.0, C1: 1.05, C2: 1.1 };
function speak(text: string, lang: string, level: CefrLevel) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = speechLocale(lang === "fr" ? "fr" : "de");
  u.rate = TTS_RATE[level];
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

function SpeakingInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang, setLang, single } = useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const tutor: any = (tutorData as any)[lang];
  // Fixed rule (Dev): speaking practice stays in the target language —
  // no English translation/explanation layer. UI words here are de/fr too.
  const T = lang === "de" ? {
    title: "Sprechen üben", freeTalk: "🤖 Freies Gespräch", courseTutor: "Kurs-Tutor",
    level: "Niveau", heard: "Gehört", understood: "Verstanden als",
    suggestions: "Du kannst sagen — tippen oder selbst sprechen",
    thinking: "🤖 denkt nach…", listening: "🔴 Ich höre zu…", speak: "🎤 Sprechen", send: "Senden",
    endSession: "🏁 Fertig — Zusammenfassung (+15 XP)", again: "Nochmal üben",
    summary: "🎉 Zusammenfassung · +15 XP", canNow: "Du kannst jetzt:", fix: "Besser so:",
    newChunks: "Neue Sätze:", next: "Weiter:", shadow: "🪞 Sprich mir nach:",
    focus: { fluency: "🗣️ Flüssig sprechen", accuracy: "🎯 Genau sprechen", shadowing: "🪞 Nachsprechen" } as Record<SpeakingFocus, string>,
    aiLive: "🤖 KI-Tutor ist da — freies Gespräch A1–C2.",
    aiOff: "Kurs-Tutor aktiv. Der KI-Tutor startet, sobald sein Schlüssel auf dem Server ist.",
    intro: `Sprich mit ${tutor.name} — wie mit einem echten Menschen. Kurz, eine Frage nach der anderen. 🎤 hört nur auf Deutsch.`,
    errAi: "⚠️ KI-Tutor gerade nicht erreichbar. Der Kurs-Tutor geht unten weiter.",
    errNet: "⚠️ Netzproblem — versuch es nochmal, oder nimm den Kurs-Tutor.",
    trySuggest: "💡 Fast! Nimm einen Vorschlag unten — oder sag es auf deine Art.",
    localNext: "Übe dasselbe Gespräch noch einmal laut, ein bisschen schneller.",
    scriptedNext: "Versuch dasselbe Gespräch nur mit Sprechen — ohne Tippen.",
  } : {
    title: "Pratiquer l'oral", freeTalk: "🤖 Discussion libre", courseTutor: "Tuteur du cours",
    level: "Niveau", heard: "Entendu", understood: "Compris comme",
    suggestions: "Tu peux dire — touche ou parle toi-même",
    thinking: "🤖 réfléchit…", listening: "🔴 J'écoute…", speak: "🎤 Parler", send: "Envoyer",
    endSession: "🏁 Terminer — résumé (+15 XP)", again: "Pratiquer encore",
    summary: "🎉 Résumé · +15 XP", canNow: "Tu peux maintenant :", fix: "Mieux comme ça :",
    newChunks: "Nouvelles phrases :", next: "Ensuite :", shadow: "🪞 Répète après moi :",
    focus: { fluency: "🗣️ Parler librement", accuracy: "🎯 Parler juste", shadowing: "🪞 Répéter" } as Record<SpeakingFocus, string>,
    aiLive: "🤖 Tuteur IA actif — discussion libre A1–C2.",
    aiOff: "Tuteur du cours actif. Le tuteur IA démarre dès que sa clé est sur le serveur.",
    intro: `Parle avec ${tutor.name} — comme avec une vraie personne. Court, une question à la fois. 🎤 écoute seulement en français.`,
    errAi: "⚠️ Tuteur IA injoignable pour le moment. Le tuteur du cours continue ci-dessous.",
    errNet: "⚠️ Problème de réseau — réessaie, ou prends le tuteur du cours.",
    trySuggest: "💡 Presque ! Prends une suggestion ci-dessous — ou dis-le à ta façon.",
    localNext: "Refais la même conversation à voix haute, un peu plus vite.",
    scriptedNext: "Essaie la même conversation en parlant seulement — sans écrire.",
  };
  const [level, setLevel] = useState<CefrLevel>("A1");
  const [focus, setFocus] = useState<SpeakingFocus>("fluency");
  const [scenarioId, setScenarioId] = useState<string>("intro");
  const [step, setStep] = useState(0);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [misses, setMisses] = useState(0);
  const [done, setDone] = useState(false);
  const [listening, setListening] = useState(false);
  const [aiLive, setAiLive] = useState<boolean | null>(null);
  const [aiMode, setAiMode] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiSuggest, setAiSuggest] = useState<string[]>([]);
  const [aiTurns, setAiTurns] = useState(0);
  const [shadow, setShadow] = useState("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [corrections, setCorrections] = useState<string[]>([]);
  const [chunksSeen, setChunksSeen] = useState<string[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  const scenario = useMemo(
    () => tutor.scenarios.find((s: any) => s.id === scenarioId) ?? tutor.scenarios[0],
    [tutor, scenarioId],
  );
  const current = scenario.steps[Math.min(step, scenario.steps.length - 1)];

  function start(id: string) {
    const sc = tutor.scenarios.find((s: any) => s.id === id) ?? tutor.scenarios[0];
    setScenarioId(id); setStep(0); setMisses(0); setDone(false); setInput("");
    setSummary(null); setCorrections([]); setChunksSeen([]); setShadow("");
    setMsgs([{ from: "bot", text: sc.steps[0].bot }]);
  }
  // Restart cleanly whenever the language switches (progress stays separate).
  // Default speaking level comes from that language's own course progress.
  useEffect(() => { start("intro"); setAiMode(false); setAiTurns(0); setAiSuggest([]);
    fetch("/api/speaking/chat").then((r) => r.json()).then((d) => setAiLive(!!d.ai)).catch(() => setAiLive(false));
    fetch("/api/dashboard").then((r) => r.json()).then((d) => {
      const cefr = String(d?.[lang]?.cefr ?? "");
      setLevel(cefr.includes("A2 complete") ? "B1" : cefr.includes("A1 complete") ? "A2" : "A1");
    }).catch(() => {});
    /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [lang]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, summary]);

  async function saveCompletion(sum: Summary | null, turns: number) {
    const r = await fetch("/api/speaking/complete", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang, scenario: aiMode ? `ai-${scenarioId}` : scenario.id, level, focus, turns, summary: sum ?? undefined }),
    }).catch(() => null);
    if (r?.status === 401) router.push("/login");
  }

  function startAi(mode: string) {
    setAiMode(true); setScenarioId(mode); setDone(false); setAiTurns(0); setInput("");
    setSummary(null); setCorrections([]); setChunksSeen([]); setShadow("");
    const opener = mode === "free"
      ? (lang === "de" ? "Hallo! Ich bin Lena. Worüber möchtest du heute sprechen?" : "Salut ! Je suis Camille. De quoi veux-tu parler aujourd'hui ?")
      : (tutor.scenarios.find((s: any) => s.id === mode)?.steps[0].bot ?? "");
    setMsgs([{ from: "bot", text: opener }]);
    setAiSuggest([]);
    speak(opener, lang, level);
  }

  async function replyAi(raw: string, viaVoice: boolean) {
    const text = raw.trim();
    if (!text || aiBusy) return;
    setInput(""); setAiBusy(true);
    const history = msgs.filter((m) => m.from !== "tip").map((m) => ({ role: m.from, text: m.interpreted ?? m.text }));
    setMsgs((m) => [...m, { from: "you", text, heard: viaVoice ? text : undefined }]);
    try {
      const r = await fetch("/api/speaking/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, level, mode: scenarioId, focus, inputSource: viaVoice ? "voice" : "text", history, message: text }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.reply) {
        setMsgs((m) => [...m, { from: "tip", text: T.errAi }]);
        return;
      }
      // Show what the tutor understood, so a garbled transcript never
      // confuses or embarrasses the learner.
      if (d.interpreted && norm(d.interpreted) !== norm(text)) {
        setMsgs((m) => m.map((x, i) => (i === m.length - 1 && x.from === "you" ? { ...x, interpreted: d.interpreted } : x)));
      }
      if (d.correction) setCorrections((c) => [...c, d.correction]);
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
      speak(focus === "shadowing" && d.shadow ? d.shadow : d.reply, lang, level);
      setAiTurns((t) => t + 1);
    } catch {
      setMsgs((m) => [...m, { from: "tip", text: T.errNet }]);
    } finally { setAiBusy(false); }
  }

  /** End session: AI summary when live, honest local summary otherwise.
   *  Saved to this language's progress with +15 XP. */
  async function endSession() {
    if (aiBusy) return;
    setAiBusy(true);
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
      } catch { /* fall through to local summary */ }
    }
    if (!sum) {
      sum = {
        mistakes: corrections.slice(0, 5), chunks: chunksSeen.slice(0, 5),
        canDo: lang === "de" ? `Gespräch auf Niveau ${level} führen` : `Tenir une conversation au niveau ${level}`,
        nextStep: T.localNext,
      };
    }
    setSummary(sum); setDone(true); setAiBusy(false);
    await saveCompletion(sum, aiMode ? aiTurns : step + 1);
  }

  function reply(raw: string, viaVoice = false) {
    if (aiMode) { replyAi(raw, viaVoice); return; }
    const text = raw.trim();
    if (!text || done) return;
    setInput("");
    const said = norm(text);
    const groups: string[][] = current.expect ?? [];
    const hit = groups.some((g) => g.some((k) => said.includes(norm(k))));
    const nextMsgs: Msg[] = [...msgs, { from: "you", text, heard: viaVoice ? text : undefined }];
    if (hit || misses >= 1) {
      nextMsgs.push({ from: "tip", text: hit ? (lang === "de" ? "✅ Gut gemacht!" : "✅ Très bien !") : (lang === "de" ? "👍 Weiter geht's!" : "👍 On continue !") });
      const nextStep = step + 1;
      if (nextStep >= scenario.steps.length) {
        nextMsgs.push({ from: "bot", text: lang === "de" ? "🎉 Fertig! Du hast das Gespräch geschafft. +15 XP" : "🎉 Terminé ! Tu as réussi la conversation. +15 XP" });
        setMsgs(nextMsgs); setMisses(0);
        const sum: Summary = { mistakes: [], chunks: [], canDo: `${scenario.title} (${scenario.level})`, nextStep: T.scriptedNext };
        setSummary(sum);
        setDone(true); saveCompletion(sum, nextStep);
      } else {
        nextMsgs.push({ from: "bot", text: scenario.steps[nextStep].bot });
        setMsgs(nextMsgs); setStep(nextStep); setMisses(0);
        speak(scenario.steps[nextStep].bot, lang, level);
      }
    } else {
      const free = (tutor.free ?? []).find((f: any) => f.match.some((k: string) => said.includes(norm(k))));
      nextMsgs.push({ from: "tip", text: T.trySuggest });
      if (free) nextMsgs.push({ from: "bot", text: free.bot });
      nextMsgs.push({ from: "bot", text: current.bot });
      setMsgs(nextMsgs); setMisses(misses + 1);
    }
  }

  function listen() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { alert(lang === "de" ? "Spracherkennung geht in diesem Browser nicht — schreib deine Antwort." : "La reconnaissance vocale ne marche pas dans ce navigateur — écris ta réponse."); return; }
    const rec = new SR();
    // CRITICAL: listen in the language being learned, never English —
    // English listening is what turned spoken "ich" into "each".
    rec.lang = speechLocale(lang);
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    setListening(true);
    rec.onresult = (e: any) => {
      const res = e.results[e.results.length - 1];
      const transcript = res[0].transcript;
      if (!res.isFinal) { setInput(transcript); return; } // live preview while speaking
      setListening(false); setInput("");
      reply(transcript, true);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  return (
    <div className="mx-auto max-w-3xl py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Mascot size={72} lang={lang} mood="happy"
            message={lang === "fr" ? "Parle, je t'écoute !" : "Sprich, ich höre zu!"} />
          <h1 className="text-3xl font-extrabold">{T.title} {LANG_LABEL[lang].flag}</h1>
        </div>
        {!single && <LangToggle lang={lang} setLang={setLang} />}
      </div>
      <p className="mb-4 text-sm text-ink/50">
        {T.intro} {aiLive ? T.aiLive : T.aiOff}
      </p>

      {/* Level A1–C2 + focus: vocabulary, speed and complexity adapt. */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-ink/40">{T.level}</span>
        {CEFR_LEVELS.map((l) => (
          <button key={l} onClick={() => setLevel(l)}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${level === l ? "bg-brand text-white" : "bg-ink/5"}`}>{l}</button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {SPEAKING_FOCI.map((f) => (
          <button key={f.id} onClick={() => setFocus(f.id)}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${focus === f.id ? "bg-brand text-white" : "bg-ink/5"}`}>{T.focus[f.id]}</button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {aiLive && (
          <button onClick={() => startAi("free")}
            className={`rounded-full px-4 py-2 font-semibold ${aiMode && scenarioId === "free" ? "bg-brand text-white" : "bg-ink/5"}`}>
            {T.freeTalk}
          </button>
        )}
        {tutor.scenarios.map((s: any) => (
          <button key={s.id} onClick={() => (aiLive ? startAi(s.id) : start(s.id))}
            className={`rounded-full px-4 py-2 font-semibold ${scenarioId === s.id && (!aiLive || aiMode) ? "bg-brand text-white" : "bg-ink/5"}`}>
            {aiLive ? "🤖 " : ""}{({ intro: lang === "de" ? "👋 Sich vorstellen" : "👋 Se présenter", cafe: lang === "de" ? "☕ Im Café" : "☕ Au café", shopping: lang === "de" ? "🛒 Einkaufen" : "🛒 Faire des achats", directions: lang === "de" ? "🧭 Nach dem Weg fragen" : "🧭 Demander le chemin", doctor: lang === "de" ? "🩺 Beim Arzt" : "🩺 Chez le médecin" } as Record<string, string>)[s.id] ?? s.title} · {s.level}
          </button>
        ))}
        {aiLive && aiMode && (
          <button onClick={() => { setAiMode(false); start(scenarioId === "free" ? "intro" : scenarioId); }}
            className="rounded-full bg-ink/5 px-4 py-2 font-semibold">
            {T.courseTutor}
          </button>
        )}
      </div>

      <div className="card !p-0 overflow-hidden">
        <div className="max-h-[55vh] space-y-3 overflow-y-auto px-5 py-5">
          {msgs.map((m, i) => (
            <div key={i} className={m.from === "you" ? "text-right" : ""}>
              <div className={`inline-block max-w-[85%] rounded-2xl px-4 py-2.5 text-left ${
                m.from === "you" ? "bg-brand text-white"
                : m.from === "tip" ? "bg-amber-50 text-amber-900 text-sm"
                : "bg-paper"}`}>
                <p>{m.text}
                  {m.from === "bot" && (
                    <button aria-label="Listen" className="ml-2 text-brand" onClick={() => speak(m.text, lang, level)}>🔊</button>
                  )}
                </p>
                {m.heard && <p className="mt-1 text-xs opacity-70">🎤 {T.heard}: “{m.heard}”</p>}
                {m.interpreted && <p className="mt-1 text-xs opacity-90">💡 {T.understood}: {m.interpreted}</p>}
              </div>
            </div>
          ))}
          {summary && (
            <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <p className="font-bold">{T.summary}</p>
              <p className="mt-1"><strong>{T.canNow}</strong> {summary.canDo}</p>
              {summary.mistakes.length > 0 && <><p className="mt-2 font-semibold">{T.fix}</p><ul className="list-disc pl-5">{summary.mistakes.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
              {summary.chunks.length > 0 && <><p className="mt-2 font-semibold">{T.newChunks}</p><ul className="list-disc pl-5">{summary.chunks.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
              {summary.nextStep && <p className="mt-2"><strong>{T.next}</strong> {summary.nextStep}</p>}
            </div>
          )}
          <div ref={bottomRef} />
        </div>
        {!done && (
          <div className="border-t border-ink/10 px-5 py-4">
            {shadow && (
              <p className="mb-3 rounded-xl bg-ink/5 px-4 py-2.5 text-sm">
                {T.shadow} <strong>{shadow}</strong>
                <button aria-label="Listen again" className="ml-2 text-brand" onClick={() => speak(shadow, lang, level)}>🔊</button>
              </p>
            )}
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink/40">{T.suggestions}{aiBusy ? ` · ${T.thinking}` : ""}</p>
            <div className="mb-3 flex flex-wrap gap-2">
              {(aiMode ? aiSuggest : current.suggest ?? []).map((s: string) => (
                <button key={s} onClick={() => reply(s)} className="rounded-full bg-ink/5 px-3 py-1.5 text-sm font-medium hover:bg-ink/10">
                  {s}
                </button>
              ))}
            </div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); reply(input); }}>
              <button type="button" onClick={listen} aria-label="Speak"
                className={`btn-ghost !px-4 ${listening ? "!border-red-400 text-red-600" : ""}`}>
                {listening ? T.listening : T.speak}
              </button>
              <input className="input flex-1" value={input} onChange={(e) => setInput(e.target.value)}
                placeholder={lang === "de" ? "Antworte auf Deutsch…" : "Réponds en français…"} />
              <button className="btn-primary" type="submit">{T.send}</button>
            </form>
            {(aiTurns > 0 || step > 0) && (
              <button onClick={endSession} disabled={aiBusy} className="mt-3 text-sm font-semibold text-brand">
                {T.endSession}
              </button>
            )}
          </div>
        )}
        {done && (
          <div className="border-t border-ink/10 px-5 py-4 text-center">
            <button className="btn-primary" onClick={() => (aiLive ? startAi(scenarioId) : start(scenarioId))}>{T.again}</button>
          </div>
        )}
      </div>
    </div>
  );
}
export default function Page() { return <Suspense><SpeakingInner /></Suspense>; }
