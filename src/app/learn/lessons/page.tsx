"use client";
import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import LangToggle, { type Lang } from "@/components/LangToggle";

const STEPS = ["Can-do goal","Warm-up recall","New words: hear · see · meaning · say","Dialogue + audio","Grammar in plain English","Guided practice","Listening / dictation","Reading","Writing","Speaking out loud","Mixed mini-quiz","Summary + revision scheduled"];
function Speak({ text, lang }: { text: string; lang: Lang }) {
  if (!text) return null;
  return <button aria-label="Listen" className="ml-2 text-brand" onClick={() => {
    const u = new SpeechSynthesisUtterance(text); u.lang = lang === "de" ? "de-DE" : "fr-FR"; u.rate = 0.85;
    speechSynthesis.speak(u); }}>🔊</button>;
}
function LessonsInner() {
  const params = useSearchParams();
  const [lang, setLang] = useState<Lang>(params.get("lang") === "fr" ? "fr" : "de");
  const [choice, setChoice] = useState<string | null>(null);
  const [lessons, setLessons] = useState<any[]>([]);
  const [nextLesson, setNextLesson] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(params.get("lesson"));
  const [answers, setAnswers] = useState<Record<string, string>>({});
  // Single-language mode: only the chosen language shows here.
  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => {
      const c = d.user?.languageChoice ?? null;
      setChoice(c);
      if (c === "de" || c === "fr") setLang(c);
    }).catch(() => {});
  }, []);
  const load = useCallback(async () => {
    const d = await (await fetch(`/api/lessons?lang=${lang}`)).json();
    setLessons(d.lessons ?? []);
    setNextLesson(d.nextLesson ?? null);
  }, [lang]);
  useEffect(() => { load(); }, [load]);
  // Continue deep-link (?lesson=slug): open that exact lesson and scroll to it.
  useEffect(() => {
    const target = params.get("lesson");
    if (target && lessons.some((l) => l.slug === target)) {
      setOpen(target);
      requestAnimationFrame(() =>
        document.getElementById(`lesson-${target}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }, [lessons, params]);
  async function complete(slug: string) {
    const r = await fetch("/api/lessons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug }) });
    if (r.status === 401) { window.location.href = "/login"; return; }
    const d = await r.json().catch(() => ({}));
    await load();
    if (d.nextLesson) { // flow straight into the next lesson in this language
      setOpen(d.nextLesson);
      requestAnimationFrame(() =>
        document.getElementById(`lesson-${d.nextLesson}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }
  const doneCount = lessons.filter((l) => l.completed).length;
  return (
    <div className="mx-auto max-w-3xl py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Your serial path</h1>
        {choice !== "de" && choice !== "fr" && <LangToggle lang={lang} setLang={setLang} />}
      </div>
      <p className="mb-6 text-sm text-ink/50">{doneCount} of {lessons.length} lessons completed · Pre-A1 on-ramp first, then A1 units 1–8 and A2 units 9–16 in order — nothing is tested before it is taught. B1–B2 units are in preparation and will slot into this same path.</p>
      <div className="space-y-3">
        {lessons.map((l, idx) => (
          <div key={l.slug}>
            {(idx === 0 || lessons[idx - 1].unit !== l.unit) && (
              <div className="mb-1 mt-6 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand font-extrabold text-white">
                  {lessons.slice(0, idx + 1).filter((x, i, a) => i === 0 || a[i - 1].unit !== x.unit).length}</span>
                <div><p className="font-extrabold">{l.unit}</p>
                <p className="text-xs text-ink/50">{lessons.filter((x) => x.unit === l.unit && x.completed).length}/{lessons.filter((x) => x.unit === l.unit).length} done · {l.level} · Can-do: {l.canDo}</p></div>
              </div>)}
            <div id={`lesson-${l.slug}`} className="card scroll-mt-24 !p-0 overflow-hidden">
              <button className="flex w-full items-center justify-between px-6 py-4 text-left" onClick={() => setOpen(open === l.slug ? null : l.slug)}>
                <span><span className="mr-2 rounded-full bg-ink/5 px-2 py-0.5 text-xs font-bold">{l.level}</span>
                {l.slug === nextLesson && <span className="mr-2 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">▶ Continue here</span>}
                <span className="font-bold">{l.role}</span>
                <span className="block text-sm text-ink/50">{l.title}</span></span>
                <span>{l.completed ? "✅" : open === l.slug ? "▲" : "▼"}</span>
              </button>
              {open === l.slug && (
                <div className="border-t border-ink/10 px-6 py-5">
                  <ol className="mb-5 grid gap-1 text-xs text-ink/50 sm:grid-cols-2">
                    {STEPS.map((s, i) => <li key={s}>{i + 1}. {s}</li>)}
                  </ol>
                  {l.story && <p className="mb-4 rounded-xl bg-paper px-4 py-3 text-sm">📖 {l.story}</p>}
                  {l.body && <p className="mb-4 text-ink/80">{l.body}</p>}
                  {l.examples?.length > 0 && <div className="mb-5 space-y-2">{l.examples.map((ex: any, i: number) => (
                    <p key={i} className="rounded-xl bg-paper px-4 py-2 text-sm">
                      <span className="font-semibold">{ex.target || ex.german || ex.french}</span>
                      <Speak text={ex.target || ex.german || ex.french} lang={lang} />
                      <span className="text-ink/50"> — {ex.english}{ex.note ? ` · ${ex.note}` : ""}</span></p>))}</div>}
                  {l.practice?.length > 0 && <div className="mb-5 space-y-2">{l.practice.map((p: any, i: number) => (
                    <details key={i} className="rounded-xl bg-paper px-4 py-2 text-sm">
                      <summary className="cursor-pointer font-semibold">{p.prompt}</summary>
                      <p className="mt-1 text-ink/70">{p.answer}</p></details>))}</div>}
                  {l.dialogue?.length > 0 && <div className="mb-5 space-y-2">
                    <h3 className="font-bold">Dialogue — book form + how natives really say it</h3>
                    {l.dialogue.map((d: any, i: number) => (
                      <div key={i} className="rounded-xl bg-paper px-4 py-2 text-sm">
                        <span className="font-bold">{d.speaker}:</span> <span className="font-semibold">{d.target}</span>
                        <Speak text={d.target} lang={lang} />
                        {d.spoken && d.spoken !== d.target && <span className="block text-ink/70">🗣 Native spoken: {d.spoken}<Speak text={d.spoken} lang={lang} /></span>}
                        <span className="block text-ink/50">{d.english}</span>
                      </div>))}</div>}
                  {l.grammar && <div className="mb-5 rounded-xl bg-paper px-4 py-3 text-sm">
                    <h3 className="mb-1 font-bold">Grammar: {l.grammar.title}</h3>
                    <p className="text-ink/80">{l.grammar.plainEnglish}</p>
                    {(l.grammar.examples ?? []).map((ex: any, i: number) => (
                      <p key={i} className="mt-1"><span className="font-semibold">{ex.target}</span>
                      <Speak text={ex.target} lang={lang} /><span className="text-ink/50"> — {ex.english}</span></p>))}
                  </div>}
                  {l.mission && <p className="mb-5 text-sm">🎯 Real-life mission: {l.mission}</p>}
                  {l.exercises?.length > 0 && <div className="mb-5 space-y-3"><h3 className="font-bold">Practice</h3>
                    {l.exercises.map((e: any, i: number) => { const key = `${l.slug}:${i}`; return (
                      <div key={key} className="rounded-xl bg-paper px-4 py-3 text-sm">
                        <p className="font-semibold">{e.prompt}</p>
                        {e.options ? <div className="mt-2 flex flex-wrap gap-2">{e.options.map((o: string) => (
                          <button key={o} onClick={() => setAnswers({ ...answers, [key]: o })}
                            className={`rounded-full px-3 py-1 ${answers[key] === o ? (o === e.answer ? "bg-green-500 text-white" : "bg-red-500 text-white") : "bg-ink/5"}`}>{o}</button>))}
                        </div> : <input className="mt-2 w-full rounded-lg border border-ink/10 px-3 py-2" placeholder="Type your answer"
                          value={answers[key] ?? ""} onChange={(ev) => setAnswers({ ...answers, [key]: ev.target.value })} />}
                        {answers[key] && <p className="mt-2 text-ink/70">
                          {String(answers[key]).trim().toLowerCase() === String(e.answer).trim().toLowerCase() ? "✅ Correct. " : `Answer: ${e.answer}. `}{e.explanation}</p>}
                      </div>); })}
                  </div>}
                  <button className={l.completed ? "btn-ghost" : "btn-primary"} onClick={() => complete(l.slug)} disabled={!!l.completed}>
                    {l.completed ? "Completed ✓" : "Mark complete (+20 XP)"}</button>
                </div>)}
            </div>
          </div>))}
      </div>
    </div>
  );
}
export default function Page() { return <Suspense><LessonsInner /></Suspense>; }
