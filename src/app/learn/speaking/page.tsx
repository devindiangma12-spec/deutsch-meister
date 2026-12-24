"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import LangToggle from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import { LANG_LABEL } from "@/lib/choice";
import tutorData from "@/data/tutor.json";

/**
 * Speaking practice chatbot. Honest scope: this is a rule-based/scripted
 * conversation tutor built from the course content (no AI API key), with
 * corrections, suggested replies and English explanations. Voice in/out
 * uses the browser's speech recognition + TTS where available, with a text
 * fallback everywhere.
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
  useEffect(() => { start("intro"); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [lang]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  async function finish() {
    setDone(true);
    const r = await fetch("/api/speaking/complete", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang, scenario: scenario.id }),
    });
    if (r.status === 401) router.push("/login");
  }

  function reply(raw: string) {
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
        (Rule-based tutor built from your course — no AI key needed.)
      </p>
      <div className="mb-4 flex flex-wrap gap-2">
        {tutor.scenarios.map((s: any) => (
          <button key={s.id} onClick={() => start(s.id)}
            className={`rounded-full px-4 py-2 font-semibold ${scenarioId === s.id ? "bg-brand text-white" : "bg-ink/5"}`}>
            {s.title} · {s.level}
          </button>
        ))}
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
        {!done && (
          <div className="border-t border-ink/10 px-5 py-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink/40">Suggested replies — tap or say your own</p>
            <div className="mb-3 flex flex-wrap gap-2">
              {(current.suggest ?? []).map((s: string) => (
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
        {done && (
          <div className="border-t border-ink/10 px-5 py-4 text-center">
            <button className="btn-primary" onClick={() => start(scenarioId)}>Practise again</button>
          </div>
        )}
      </div>
    </div>
  );
}
export default function Page() { return <Suspense><SpeakingInner /></Suspense>; }
