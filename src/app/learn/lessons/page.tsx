"use client";
import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import LangToggle, { type Lang } from "@/components/LangToggle";
import Mascot, { Confetti } from "@/components/Mascot";
import ActivityGame from "@/components/ActivityGame";

/** Unit colour worlds — DeuFra palette, cycling per unit. */
const UNIT_COLORS = [
  ["#dc2626", "#ef4444"], ["#0284c7", "#38bdf8"], ["#b91c1c", "#f87171"],
  ["#0369a1", "#0ea5e9"], ["#e11d48", "#fb7185"], ["#0c4a6e", "#0284c7"],
  ["#991b1b", "#dc2626"], ["#075985", "#38bdf8"],
];
/** S-curve offsets (px) — serial winding path, our own dotted route. */
const OFFSETS = [0, 58, 88, 58, 0, -58, -88, -58];
function roleIcon(role: string, completed: boolean, locked: boolean) {
  if (completed) return "✅";
  if (locked) return "🔒";
  const r = role.toLowerCase();
  if (r.includes("dialogue") || r.includes("vocab a")) return "💬";
  if (r.includes("grammar")) return "🧩";
  if (r.includes("listening") || r.includes("reading")) return "🎧";
  if (r.includes("speaking") || r.includes("writing")) return "🗣️";
  if (r.includes("review") || r.includes("quiz") || r.includes("mock")) return "🏆";
  if (r.includes("sound") || r.includes("alphabet")) return "🔤";
  return "⭐";
}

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
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const [openActivity, setOpenActivity] = useState<string | null>(null);
  const [lessonActs, setLessonActs] = useState<Record<string, any>>({});
  // Every lesson circle contains its own 24-question activity (Dev).
  useEffect(() => {
    if (!open || lessonActs[open]) return;
    fetch(`/api/activities?lang=${lang}&lesson=${encodeURIComponent(open)}`)
      .then((r) => r.json()).then((d) => { if (d.activity) setLessonActs((m) => ({ ...m, [open]: d.activity })); })
      .catch(() => {});
  }, [open, lang, lessonActs]);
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
    const a = await (await fetch(`/api/activities?lang=${lang}`)).json().catch(() => ({}));
    setActivities(a.activities ?? []);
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
    setCelebrate(slug);
    setTimeout(() => setCelebrate(null), 3200);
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
      <p className="eyebrow">🗺️ Lessons · one step at a time</p>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-3xl font-extrabold sm:text-4xl">Your serial path</h1>
        {choice !== "de" && choice !== "fr" && <LangToggle lang={lang} setLang={setLang} />}
      </div>
      <div className="mb-4 flex items-center gap-4">
        <Mascot size={92} lang={lang}
          mood={celebrate ? "celebrate" : doneCount === 0 ? "happy" : "idle"}
          message={celebrate
            ? "Great job! +20 XP 🎉"
            : doneCount === 0
              ? "Hi! Let's start!"
              : "Keep going — you're growing!"} />
        <div className="min-w-0 flex-1">
          <p className="mb-2 text-sm text-ink/50">{doneCount} of {lessons.length} lessons completed · {activities.filter((a) => a.completed).length}/{activities.length} fun activities done · Pre-A1 on-ramp first, then A1 units 1–8 and A2 units 9–16 in order — nothing is tested before it is taught. B1–B2 units are in preparation and will slot into this same path.</p>
          <div className="progress"><div style={{ width: `${lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0}%` }} /></div>
        </div>
      </div>
      {celebrate && <Confetti />}
      <div className="path-wrap">
        <div className="path-route" aria-hidden="true" />
        {lessons.map((l, idx) => {
          const unitIdx = lessons.slice(0, idx + 1).filter((x, i, a) => i === 0 || a[i - 1].unit !== x.unit).length - 1;
          const [c1, c2] = UNIT_COLORS[unitIdx % UNIT_COLORS.length];
          const isCurrent = l.slug === nextLesson;
          const nextIdx = lessons.findIndex((x) => x.slug === nextLesson);
          const locked = !l.completed && nextIdx >= 0 && idx > nextIdx;
          const unitLessons = lessons.filter((x) => x.unit === l.unit);
          const unitDone = unitLessons.filter((x) => x.completed).length;
          return (
          <div key={l.slug}>
            {(idx === 0 || lessons[idx - 1].unit !== l.unit) && (
              <div className="unit-banner mb-2 mt-10" style={{ background: `linear-gradient(120deg, ${c1}, ${c2})` }}>
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-white/80">{l.level} · Unit {unitIdx + 1}</p>
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <p className="text-lg font-extrabold leading-tight">{l.unit}</p>
                  <p className="text-sm font-bold text-white/90">{unitDone}/{unitLessons.length} done</p>
                </div>
                <p className="mt-1 text-sm text-white/85">🎯 Can-do: {l.canDo}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/25">
                  <div className="h-full rounded-full bg-white transition-all duration-700" style={{ width: `${unitLessons.length ? (unitDone / unitLessons.length) * 100 : 0}%` }} />
                </div>
              </div>)}
            <div className="node-row py-3" style={{ transform: `translateX(${OFFSETS[idx % OFFSETS.length]}px)` }}>
              <button
                id={`lesson-${l.slug}`}
                aria-label={`${l.role}: ${l.title}${l.completed ? " (completed)" : locked ? " (locked — finish the previous lesson first)" : isCurrent ? " (continue here)" : ""}`}
                className={`node scroll-mt-40 ${isCurrent ? "node-current" : ""} ${locked ? "node-locked" : ""}`}
                style={{
                  background: l.completed
                    ? "linear-gradient(180deg,#7dd3fc,#0ea5e9)"
                    : locked ? "linear-gradient(180deg,#d6d3d1,#a8a29e)"
                    : `linear-gradient(180deg, ${c2}, ${c1})`,
                  boxShadow: isCurrent ? undefined : "0 6px 0 rgba(20,22,31,0.25)",
                  outline: open === l.slug ? "4px solid rgba(220,38,38,0.35)" : undefined,
                }}
                onClick={() => setOpen(open === l.slug ? null : l.slug)}>
                {isCurrent && <span className="start-bubble">▶ START</span>}
                <span aria-hidden="true">{roleIcon(l.role, !!l.completed, locked)}</span>
                {/* progress ring: completed = full gold ring */}
                <svg className="pointer-events-none absolute inset-0" viewBox="0 0 76 76" aria-hidden="true">
                  <circle cx="38" cy="38" r="35" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="4" />
                  <circle cx="38" cy="38" r="35" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round"
                    strokeDasharray="220" strokeDashoffset={l.completed ? 0 : isCurrent ? 150 : 220}
                    transform="rotate(-90 38 38)" style={{ transition: "stroke-dashoffset 0.7s" }} />
                </svg>
              </button>
              <p className="mt-2 max-w-[190px] text-center text-xs font-bold leading-tight text-ink/70">
                {l.role}
                <span className="block font-medium text-ink/45">{l.title}</span>
              </p>
            </div>
            <div className="card relative z-10 scroll-mt-24 !p-0 overflow-hidden" style={{ display: open === l.slug ? undefined : "none" }}>
              <div className="flex w-full items-center justify-between px-6 py-4 text-left">
                <span><span className="chip mr-2 bg-ink/5 px-2.5 py-1 text-xs font-bold">{l.level}</span>
                {isCurrent && <span className="chip mr-2 bg-brand px-2.5 py-1 text-xs font-bold text-white">▶ Continue here · +20 XP</span>}
                {locked && <span className="chip mr-2 bg-ink/10 px-2.5 py-1 text-xs font-bold">🔒 Finish the previous lesson first — peek allowed</span>}
                <span className="font-bold">{l.role}</span>
                <span className="block text-sm text-ink/50">{l.title}</span></span>
                <button aria-label="Close lesson" onClick={() => setOpen(null)} className="text-lg text-ink/40 hover:text-ink">✕</button>
              </div>
              {open === l.slug && (
                <div className="border-t border-ink/10 px-6 py-5">
                  <ol className="mb-5 grid gap-1 text-xs text-ink/50 sm:grid-cols-2">
                    {STEPS.map((s, i) => <li key={s}>{i + 1}. {s}</li>)}
                  </ol>
                  {l.vocabThemes?.length > 0 && (
                    <div className="mb-4">
                      <p className="mb-2 text-xs font-black uppercase tracking-widest text-ink/40">Words in this unit</p>
                      <div className="flex flex-wrap gap-2">
                        {l.vocabThemes.map((t: string) => <span key={t} className="chip !py-1 text-xs">{t}</span>)}
                      </div>
                    </div>)}
                  {l.story && <p className="mb-4 rounded-2xl bg-paper px-4 py-3 text-sm font-semibold">📖 {l.story}</p>}
                  {l.body && <p className="mb-4 text-ink/80">{l.body}</p>}
                  {l.examples?.length > 0 && <div className="mb-5 space-y-2">{l.examples.map((ex: any, i: number) => (
                    <p key={i} className="rounded-xl bg-paper px-4 py-2 text-sm">
                      <span className="target font-semibold">{ex.target || ex.german || ex.french}</span>
                      <Speak text={ex.target || ex.german || ex.french} lang={lang} />
                      <span className="gloss"> — {ex.english}{ex.note ? ` · ${ex.note}` : ""}</span></p>))}</div>}
                  {l.practice?.length > 0 && <div className="mb-5 space-y-2">{l.practice.map((p: any, i: number) => (
                    <details key={i} className="rounded-xl bg-paper px-4 py-2 text-sm">
                      <summary className="cursor-pointer font-semibold">{p.prompt}</summary>
                      <p className="target mt-1 text-ink/70">{p.answer}</p></details>))}</div>}
                  {l.dialogue?.length > 0 && <div className="mb-5 space-y-2">
                    <h3 className="section-title">Dialogue — book form + how natives really say it</h3>
                    {l.dialogue.map((d: any, i: number) => (
                      <div key={i} className="rounded-xl bg-paper px-4 py-2 text-sm">
                        <span className="font-bold">{d.speaker}:</span> <span className="target font-semibold">{d.target}</span>
                        <Speak text={d.target} lang={lang} />
                        {d.spoken && d.spoken !== d.target && <span className="block text-ink/70">🗣 Native spoken: <span className="target">{d.spoken}</span><Speak text={d.spoken} lang={lang} /></span>}
                        <span className="gloss block">{d.english}</span>
                      </div>))}</div>}
                  {l.grammar && <div className="mb-5 rounded-xl bg-paper px-4 py-3 text-sm">
                    <h3 className="section-title mb-1">Grammar: {l.grammar.title}</h3>
                    <p className="text-ink/80">{l.grammar.plainEnglish}</p>
                    {(l.grammar.examples ?? []).map((ex: any, i: number) => (
                      <p key={i} className="mt-1"><span className="target font-semibold">{ex.target}</span>
                      <Speak text={ex.target} lang={lang} /><span className="gloss"> — {ex.english}</span></p>))}
                  </div>}
                  {l.mission && <p className="mb-5 text-sm">🎯 Real-life mission: {l.mission}</p>}
                  {l.exercises?.length > 0 && <div className="mb-5 space-y-3"><h3 className="section-title">Practice</h3>
                    {l.exercises.map((e: any, i: number) => { const key = `${l.slug}:${i}`; return (
                      <div key={key} className="rounded-xl bg-paper px-4 py-3 text-sm">
                        <p className="font-semibold">{e.prompt}</p>
                        {e.options ? <div className="mt-2 flex flex-wrap gap-2">{e.options.map((o: string) => (
                          <button key={o} onClick={() => setAnswers({ ...answers, [key]: o })}
                            className={`target rounded-2xl px-4 py-2.5 font-bold transition ${answers[key] === o ? (o === e.answer ? "bg-green-500 text-white" : "bg-red-500 text-white") : "bg-ink/5 hover:bg-ink/10"}`}>{o}</button>))}
                        </div> : <input className="input mt-2" placeholder="Type your answer"
                          value={answers[key] ?? ""} onChange={(ev) => setAnswers({ ...answers, [key]: ev.target.value })} />}
                        {answers[key] && <p className="mt-2 text-ink/70">
                          {String(answers[key]).trim().toLowerCase() === String(e.answer).trim().toLowerCase() ? "✅ Correct. " : `Answer: ${e.answer}. `}{e.explanation}</p>}
                      </div>); })}
                  </div>}
                  <div className="mt-6 rounded-3xl border-2 border-dashed border-brand/30 bg-paper p-4">
                    <p className="eyebrow">🎮 Activity in this circle · 24 questions</p>
                    <p className="mt-2 text-sm font-semibold text-ink/60">
                      Speaking, listening, word arranging, matching, choosing and typing —
                      only from what this lesson taught. Finish it to complete the lesson.
                    </p>
                    <div className="mt-4">
                      {lessonActs[l.slug] ? (
                        <ActivityGame activity={lessonActs[l.slug]} lang={lang}
                          onDone={() => { if (!l.completed) complete(l.slug); }} />
                      ) : (
                        <p className="font-display font-bold text-ink/50">Loading your activity… 🦊</p>
                      )}
                    </div>
                  </div>
                  <button className={l.completed ? "btn-ghost mt-4" : "btn-primary mt-4"} onClick={() => complete(l.slug)} disabled={!!l.completed}>
                    {l.completed ? "Completed ✓" : "Mark complete (+20 XP)"}</button>
                </div>)}
            </div>
            {activities
              .filter((a) => {
                // 2 fun activities per unit, woven into the ramp after
                // lesson 3 and lesson 6 (Pre-A1: after on-ramp 3 and 6).
                const m = String(l.slug).match(/:u(\d+):l(\d+)$/);
                if (a.unitIndex === -1) return l.kind === "pre" && (l.order === 2 || l.order === 5) && a.id.endsWith(l.order === 2 ? ":0" : ":1");
                return !!m && Number(m[1]) === a.unitIndex + 1 && ((Number(m[2]) === 3 && a.id.endsWith(":0")) || (Number(m[2]) === 6 && a.id.endsWith(":1")));
              })
              .map((a) => (
                <div key={a.id}>
                  <div className="node-row py-3" style={{ transform: `translateX(${OFFSETS[(idx + 3) % OFFSETS.length]}px)` }}>
                    <button
                      aria-label={`Fun activity: ${a.title}${a.completed ? " (completed)" : ""}`}
                      className="node"
                      style={{
                        width: 64, height: 64, fontSize: 26,
                        background: a.completed
                          ? "linear-gradient(180deg,#7dd3fc,#0ea5e9)"
                          : `linear-gradient(180deg, ${c2}, ${c1})`,
                        boxShadow: "0 6px 0 rgba(20,22,31,0.25)",
                        outline: openActivity === a.id ? "4px dashed rgba(220,38,38,0.5)" : "3px dashed rgba(255,255,255,0.65)",
                        outlineOffset: -7,
                      }}
                      onClick={() => setOpenActivity(openActivity === a.id ? null : a.id)}>
                      <span aria-hidden="true">{a.completed ? "✅" : a.icon}</span>
                    </button>
                    <p className="mt-2 max-w-[190px] text-center text-xs font-bold leading-tight text-ink/70">
                      🎮 Fun activity · +10 XP
                      <span className="block font-medium text-ink/45">{a.title}</span>
                    </p>
                  </div>
                  {openActivity === a.id && (
                    <div className="card relative z-10">
                      <ActivityGame activity={a} lang={lang}
                        onDone={(id) => setActivities((xs) => xs.map((x) => x.id === id ? { ...x, completed: true } : x))} />
                    </div>
                  )}
                </div>
              ))}
          </div>); })}
      </div>
      <div className="mt-12 flex justify-center">
        <Mascot size={110} lang={lang} mood={nextLesson ? "encourage" : "celebrate"}
          message={nextLesson
            ? "Step by step 🐾"
            : "All done — great job! 🏆"} />
      </div>
    </div>
  );
}
export default function Page() { return <Suspense><LessonsInner /></Suspense>; }
