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

/** Child-simple lesson journey (Dev, 2026-12-25): line by line, one
 *  small step at a time — Look, Listen, Say it, Play. */
const JOURNEY = ["1 👀 Look", "2 👂 Listen", "3 🗣️ Say it", "4 🎮 Play"];
function StepHead({ n, icon, title }: { n: number; icon: string; title: string }) {
  return (
    <h3 className="mb-3 mt-7 flex items-center gap-2.5 font-display text-2xl font-extrabold">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-lg text-white shadow">{n}</span>
      {icon} {title}
    </h3>
  );
}
function LineCard({ target, english, lang, note }: { target: string; english?: string; lang: Lang; note?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-white px-5 py-4 shadow ring-2 ring-ink/5">
      <div className="min-w-0 flex-1">
        <p className="target text-2xl leading-snug">{target}</p>
        {english && <p className="gloss mt-0.5 text-lg">“{english}”</p>}
        {note && <p className="mt-0.5 text-sm font-semibold text-ink/50">{note}</p>}
      </div>
      <button aria-label={`Listen: ${target}`} onClick={() => {
        const u = new SpeechSynthesisUtterance(target);
        u.lang = lang === "de" ? "de-DE" : "fr-FR"; u.rate = 0.8;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      }} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-bleu/15 text-2xl transition hover:bg-bleu/25 active:scale-95">
        🔊
      </button>
    </div>
  );
}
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
          <p className="mb-2 text-base font-bold text-ink/60">{doneCount} of {lessons.length} lessons done ⭐ Tap the ▶ START circle. One lesson at a time!</p>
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
                <div className="border-t border-ink/10 px-5 py-5 sm:px-6">
                  {/* The journey: 4 easy steps, always the same */}
                  <div className="flex flex-wrap gap-2">
                    {JOURNEY.map((j) => (
                      <span key={j} className="rounded-full bg-bleu/10 px-4 py-2 font-display text-base font-extrabold">{j}</span>
                    ))}
                  </div>
                  <p className="mt-4 rounded-3xl bg-emerald-50 px-5 py-3.5 text-lg font-bold text-emerald-900">
                    🎯 After this lesson, you can: {l.canDo}
                  </p>
                  {l.story && (
                    <p className="mt-3 rounded-3xl bg-paper px-5 py-3.5 text-lg font-semibold">📖 {l.story}</p>
                  )}

                  {/* STEP 1 — Look: new words, one line each */}
                  {(l.examples?.length > 0 || l.body) && <StepHead n={1} icon="👀" title="Look at the new words" />}
                  {l.body && (
                    <div className="space-y-2">
                      {String(l.body).split(/(?<=[.!?])\s+/).filter(Boolean).map((line: string, i: number) => (
                        <p key={i} className="rounded-3xl bg-paper px-5 py-3.5 text-lg font-semibold leading-relaxed">{line}</p>
                      ))}
                    </div>
                  )}
                  {l.examples?.length > 0 && (
                    <div className="mt-3 space-y-2.5">
                      {l.examples.map((ex: any, i: number) => (
                        <LineCard key={i} lang={lang}
                          target={ex.target || ex.german || ex.french}
                          english={ex.english} note={ex.note} />
                      ))}
                      <p className="pt-1 text-center font-bold text-ink/50">👆 Tap 🔊. Listen. Say it out loud too!</p>
                    </div>
                  )}
                  {l.vocabThemes?.length > 0 && (
                    <p className="mt-3 text-center text-sm font-bold text-ink/45">
                      Words about: {l.vocabThemes.join(" · ")}
                    </p>
                  )}

                  {/* STEP 2 — Listen: the talk, line by line */}
                  {l.dialogue?.length > 0 && <StepHead n={2} icon="👂" title="Listen to the talk" />}
                  {l.dialogue?.length > 0 && (
                    <div className="space-y-2.5">
                      {l.dialogue.map((d: any, i: number) => (
                        <div key={i} className={`max-w-[92%] rounded-3xl px-5 py-3.5 shadow ring-2 ring-ink/5 ${i % 2 ? "ml-auto bg-bleu/10" : "bg-white"}`}>
                          <p className="text-sm font-extrabold uppercase tracking-wide text-ink/45">{d.speaker}</p>
                          <p className="target mt-0.5 text-2xl leading-snug">{d.target}
                            <Speak text={d.target} lang={lang} /></p>
                          <p className="gloss text-lg">“{d.english}”</p>
                          {d.spoken && d.spoken !== d.target && (
                            <p className="mt-1.5 text-base font-semibold text-ink/60">
                              🗣️ Real people say: <span className="target">{d.spoken}</span>
                              <Speak text={d.spoken} lang={lang} />
                            </p>
                          )}
                        </div>
                      ))}
                      <p className="pt-1 text-center font-bold text-ink/50">Read one line. Listen. Say it. Then the next line!</p>
                    </div>
                  )}

                  {/* Easy rule */}
                  {l.grammar && (
                    <>
                      <StepHead n={3} icon="💡" title="The easy rule" />
                      <div className="rounded-3xl bg-amber-50 px-5 py-4 ring-2 ring-amber-200">
                        <p className="font-display text-xl font-extrabold">{l.grammar.title}</p>
                        <div className="mt-2 space-y-1.5">
                          {String(l.grammar.plainEnglish).split(/(?<=[.!?])\s+/).filter(Boolean).map((line: string, i: number) => (
                            <p key={i} className="text-lg font-semibold leading-relaxed">{line}</p>
                          ))}
                        </div>
                      </div>
                      {(l.grammar.examples ?? []).length > 0 && (
                        <div className="mt-3 space-y-2.5">
                          {(l.grammar.examples ?? []).map((ex: any, i: number) => (
                            <LineCard key={i} lang={lang} target={ex.target} english={ex.english} />
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {/* STEP 3/4 — Your turn: say it + practice with clear feedback */}
                  {(l.practice?.length > 0 || l.exercises?.length > 0) && (
                    <StepHead n={l.grammar ? 4 : 3} icon="🗣️" title="Your turn — try it!" />
                  )}
                  {l.practice?.length > 0 && (
                    <div className="space-y-2.5">
                      {l.practice.map((p: any, i: number) => (
                        <details key={i} className="rounded-3xl bg-white px-5 py-4 shadow ring-2 ring-ink/5">
                          <summary className="cursor-pointer text-lg font-bold">{p.prompt}
                            <span className="block text-sm font-extrabold text-bleu">Say your answer out loud, then tap to see 👇</span>
                          </summary>
                          <p className="target mt-2 text-2xl">{p.answer}<Speak text={p.answer} lang={lang} /></p>
                        </details>
                      ))}
                    </div>
                  )}
                  {l.exercises?.length > 0 && (
                    <div className="mt-3 space-y-3">
                      {l.exercises.map((e: any, i: number) => {
                        const key = `${l.slug}:${i}`;
                        const given = answers[key];
                        const isRight = given !== undefined &&
                          String(given).trim().toLowerCase() === String(e.answer).trim().toLowerCase();
                        return (
                          <div key={key} className="rounded-3xl bg-paper px-5 py-4">
                            <p className="text-lg font-bold">👉 {e.prompt}</p>
                            {e.options ? (
                              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                                {e.options.map((o: string) => (
                                  <button key={o} onClick={() => setAnswers({ ...answers, [key]: o })}
                                    className={`target min-h-[60px] rounded-3xl px-4 py-3 text-xl font-bold transition ${
                                      given === o ? (o === e.answer ? "bg-green-500 text-white" : "bg-red-500 text-white")
                                      : given && o === e.answer ? "bg-green-200 text-green-900 ring-4 ring-green-400"
                                      : "bg-white shadow ring-2 ring-ink/10 hover:ring-bleu/50"}`}>
                                    {o}{given && o === e.answer ? " ✅" : given === o ? " ❌" : ""}
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <input className="input mt-3 min-h-[60px] text-xl font-bold" placeholder="Type your answer here…"
                                value={given ?? ""} onChange={(ev) => setAnswers({ ...answers, [key]: ev.target.value })} />
                            )}
                            {given && (
                              <div role="status" className={`mt-3 rounded-2xl px-4 py-3 ${isRight ? "bg-emerald-100" : "bg-red-100"}`}>
                                <p className="font-display text-xl font-extrabold">
                                  {isRight ? "✅ Correct! Great job!" : "❌ Not quite. Good try!"}
                                </p>
                                {!isRight && (
                                  <p className="mt-1 text-lg">Right answer: <span className="target text-xl">{e.answer}</span>
                                    <Speak text={String(e.answer)} lang={lang} /></p>
                                )}
                                {e.explanation && <p className="mt-1 font-semibold text-ink/70">💡 {e.explanation}</p>}
                                {!isRight && (
                                  <button className="btn-ghost mt-3 min-h-[52px] px-5 text-base"
                                    onClick={() => { const n = { ...answers }; delete n[key]; setAnswers(n); }}>
                                    ↩️ Try again
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {l.mission && (
                    <p className="mt-5 rounded-3xl bg-bleu/10 px-5 py-4 text-lg font-bold">
                      🎯 Real-life mission: {l.mission}
                    </p>
                  )}

                  {/* Final step — Play the game */}
                  <div className="mt-7 rounded-3xl border-4 border-dashed border-brand/30 bg-paper p-4 sm:p-5">
                    <p className="font-display text-2xl font-extrabold">🎮 Now play the game!</p>
                    <p className="mt-1.5 text-base font-semibold text-ink/60">
                      24 easy questions. Speaking, listening, word games.
                      One question at a time. Pip helps you! 🦊
                    </p>
                    <div className="mt-4">
                      {lessonActs[l.slug] ? (
                        <ActivityGame activity={lessonActs[l.slug]} lang={lang}
                          onDone={() => { if (!l.completed) complete(l.slug); }} />
                      ) : (
                        <p className="font-display text-lg font-bold text-ink/50">Loading your game… 🦊</p>
                      )}
                    </div>
                  </div>
                  <button className={`${l.completed ? "btn-ghost" : "btn-primary"} mt-5 min-h-[60px] w-full text-lg`}
                    onClick={() => complete(l.slug)} disabled={!!l.completed}>
                    {l.completed ? "✅ Lesson done — great job!" : "I finished this lesson ✓ (+20 XP)"}
                  </button>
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
