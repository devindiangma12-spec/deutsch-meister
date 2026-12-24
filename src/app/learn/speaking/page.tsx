"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import LangToggle from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import { LANG_LABEL } from "@/lib/choice";
import tutorData from "@/data/tutor.json";

/**
 * Speaking practice chatbot. Two modes:
 *  - AI tutor (advanced): free conversation + role-play with a real AI
 *    model via /api/speaking/chat, when AI_API_KEY is configured server-side.
 *  - Course tutor: rule-based/scripted tutor from course content, always
 *    available as fallback. The page honestly labels which one is active.
 * Voice in/out uses browser speech recognition + TTS, text fallback everywhere.
 */
type Msg = { from: "bot" | "you" | "tip"; text: string; english?: string };

function norm(s: string) {
  return s.toLowerCase()
    .replace(/ß/g, "ss").replace(/[äàâ]/g, "a").replace(/[öô]/g, "o")
    .replace(/[üûù]/g, "u").replace(/[éèêë]/g, "e").replace(/[îï]/g, "i").replace(/ç/g, "c")
    .replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim();
}
function speak(text: string, lang: string) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "de" ? "de-DE" : "fr-FR";
  u.rate = 0.9;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

function SpeakingInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang, setLang, single } = useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const tutor: any = (tutorData as any)[lang];
  const [scenarioId, setScenarioId] = useState<string>("intro");
  const [step, setStep] = useState(0);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [misses, setMisses] = useState(0);
  const [done, setDone] = useState(false);
  const [listening, setListening] = useState(false);
  const [showEnglish, setShowEnglish] = useState(true);
  const [aiLive, setAiLive] = useState<boolean | null>(null);
  const [aiMode, setAiMode] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiSuggest, setAiSuggest] = useState<string[]>([]);
  const [aiTurns, setAiTurns] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  const scenario = useMemo(
    () => tutor.scenarios.find((s: any) => s.id === scenarioId) ?? tutor.scenarios[0],
    [tutor, scenarioId],
  );
  const current = scenario.steps[Math.min(step, scenario.steps.length - 1)];

  function start(id: string) {
    const sc = tutor.scenarios.find((s: any) => s.id === id) ?? tutor.scenarios[0];
    setScenarioId(id); setStep(0); setMisses(0); setDone(false); setInput("");
    setMsgs([{ from: "bot", text: sc.steps[0].bot, english: sc.steps[0].english }]);
  }
  // Restart cleanly whenever the language switches (progress stays separate).
  useEffect(() => { start("intro"); setAiMode(false); setAiTurns(0); setAiSuggest([]);
    fetch("/api/speaking/chat").then((r) => r.json()).then((d) => setAiLive(!!d.ai)).catch(() => setAiLive(false));
    /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [lang]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  async function finish() {
    setDone(true);
    const r = await fetch("/api/speaking/complete", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang, scenario: scenario.id }),
    });
    if (r.status === 401) router.push("/login");
  }

  function startAi(mode: string) {
    setAiMode(true); setScenarioId(mode); setDone(false); setAiTurns(0); setInput("");
    const opener = mode === "free"
      ? (lang === "de" ? "Hallo! Ich bin Lena. Worüber möchtest du heute sprechen?" : "Salut ! Je suis Camille. De quoi veux-tu parler aujourd'hui ?")
      : (tutor.scenarios.find((s: any) => s.id === mode)?.steps[0].bot ?? "");
    const openerEn = mode === "free"
      ? (lang === "de" ? "Hello! I'm Lena. What would you like to talk about today?" : "Hi! I'm Camille. What would you like to talk about today?")
      : (tutor.scenarios.find((s: any) => s.id === mode)?.steps[0].english ?? "");
    setMsgs([{ from: "bot", text: opener, english: openerEn }]);
    setAiSuggest([]);
    speak(opener, lang);
  }

  async function replyAi(raw: string) {
    const text = raw.trim();
    if (!text || aiBusy) return;
    setInput(""); setAiBusy(true);
    const history = msgs.filter((m) => m.from !== "tip").map((m) => ({ role: m.from, text: m.text }));
    setMsgs([...msgs, { from: "you", text }]);
    try {
      const r = await fetch("/api/speaking/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, level: "A1", mode: scenarioId, history, message: text }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.reply) {
        setMsgs((m) => [...m, { from: "tip", text: `⚠️ ${d.error || "AI tutor unavailable right now."} You can switch to the course tutor below.` }]);
        return;
      }
      setMsgs((m) => [
        ...m,
        ...(d.correction ? [{ from: "tip" as const, text: `✏️ ${d.correction}` }] : []),
        { from: "bot" as const, text: d.reply, english: d.english },
      ]);
      setAiSuggest(d.suggestions ?? []);
      speak(d.reply, lang);
      const turns = aiTurns + 1; setAiTurns(turns);
      if (turns === 6) { // reward a real conversation: +15 XP, this language only
        fetch("/api/speaking/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, scenario: `ai-${scenarioId}` }) }).catch(() => {});
        setMsgs((m) => [...m, { from: "tip", text: "🎉 Great conversation! +15 XP" }]);
      }
    } catch {
      setMsgs((m) => [...m, { from: "tip", text: "⚠️ Network problem — try again, or use the course tutor." }]);
    } finally { setAiBusy(false); }
  }

  function reply(raw: string) {
    if (aiMode) { replyAi(raw); return; }
    const text = raw.trim();
    if (!text || done) return;
    setInput("");
    const said = norm(text);
    const groups: string[][] = current.expect ?? [];
    const hit = groups.some((g) => g.some((k) => said.includes(norm(k))));
    const nextMsgs: Msg[] = [...msgs, { from: "you", text }];
    if (hit || misses >= 1) {
      nextMsgs.push({ from: "tip", text: `${hit ? "✅ Gut gemacht!" : "👍 Weiter geht's!"} ${current.tip}` });
      const nextStep = step + 1;
      if (nextStep >= scenario.steps.length) {
        nextMsgs.push({ from: "bot", text: lang === "de" ? "🎉 Fertig! Du hast das Gespräch geschafft. +15 XP" : "🎉 Terminé ! Tu as réussi la conversation. +15 XP" });
        setMsgs(nextMsgs); setMisses(0); finish();
      } else {
        nextMsgs.push({ from: "bot", text: scenario.steps[nextStep].bot, english: scenario.steps[nextStep].english });
        setMsgs(nextMsgs); setStep(nextStep); setMisses(0);
        speak(scenario.steps[nextStep].bot, lang);
      }
    } else {
      // Free-chat patterns can still answer inside a scenario.
      const free = (tutor.free ?? []).find((f: any) => f.match.some((k: string) => said.includes(norm(k))));
      nextMsgs.push({ from: "tip", text: `💡 Fast! Try one of the suggested replies below, or say it your way. ${current.tip}` });
      if (free) nextMsgs.push({ from: "bot", text: free.bot, english: free.english });
      nextMsgs.push({ from: "bot", text: current.bot, english: current.english });
      setMsgs(nextMsgs); setMisses(misses + 1);
    }
  }

  function listen() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { alert("Speech recognition is not available in this browser — type your reply instead."); return; }
    const rec = new SR();
    rec.lang = lang === "de" ? "de-DE" : "fr-FR";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (e: any) => { setListening(false); reply(e.results[0][0].transcript); };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  return (
    <div className="mx-auto max-w-3xl py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Speaking practice {LANG_LABEL[lang].flag}</h1>
        {!single && <LangToggle lang={lang} setLang={setLang} />}
      </div>
      <p className="mb-6 text-sm text-ink/50">
        Chat with {tutor.name}, your {LANG_LABEL[lang].name} conversation tutor — corrections,
        suggested replies and English help after every answer. Speak with 🎤 or type.
        {aiLive
          ? " 🤖 Advanced AI tutor is live — free conversation, native replies."
          : " Course tutor active. The advanced AI tutor switches on as soon as its API key is added on the server."}
      </p>
      <div className="mb-4 flex flex-wrap gap-2">
        {aiLive && (
          <button onClick={() => startAi("free")}
            className={`rounded-full px-4 py-2 font-semibold ${aiMode && scenarioId === "free" ? "bg-brand text-white" : "bg-ink/5"}`}>
            🤖 AI free talk
          </button>
        )}
        {tutor.scenarios.map((s: any) => (
          <button key={s.id} onClick={() => (aiLive ? startAi(s.id) : start(s.id))}
            className={`rounded-full px-4 py-2 font-semibold ${scenarioId === s.id && (!aiLive || aiMode) ? "bg-brand text-white" : "bg-ink/5"}`}>
            {aiLive ? "🤖 " : ""}{s.title} · {s.level}
          </button>
        ))}
        {aiLive && aiMode && (
          <button onClick={() => { setAiMode(false); start(scenarioId === "free" ? "intro" : scenarioId); }}
            className="rounded-full bg-ink/5 px-4 py-2 font-semibold">
            Course tutor instead
          </button>
        )}
        <label className="ml-auto flex items-center gap-2 text-sm text-ink/60">
          <input type="checkbox" checked={showEnglish} onChange={(e) => setShowEnglish(e.target.checked)} />
          English help
        </label>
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
                    <button aria-label="Listen" className="ml-2 text-brand" onClick={() => speak(m.text, lang)}>🔊</button>
                  )}
                </p>
                {showEnglish && m.english && <p className="mt-1 text-xs text-ink/50">{m.english}</p>}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
        {(!done || aiMode) && (
          <div className="border-t border-ink/10 px-5 py-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink/40">Suggested replies — tap or say your own{aiBusy ? " · 🤖 thinking…" : ""}</p>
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
                {listening ? "🔴 Listening…" : "🎤 Speak"}
              </button>
              <input className="input flex-1" value={input} onChange={(e) => setInput(e.target.value)}
                placeholder={lang === "de" ? "Antworte auf Deutsch…" : "Réponds en français…"} />
              <button className="btn-primary" type="submit">Send</button>
            </form>
          </div>
        )}
        {done && !aiMode && (
          <div className="border-t border-ink/10 px-5 py-4 text-center">
            <button className="btn-primary" onClick={() => start(scenarioId)}>Practise again</button>
          </div>
        )}
      </div>
    </div>
  );
}
export default function Page() { return <Suspense><SpeakingInner /></Suspense>; }
