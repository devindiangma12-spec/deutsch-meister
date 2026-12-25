"use client";
import { useCallback, useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { MainLanguagePicker, GuestLanguageChip, type Lang } from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import Mascot from "@/components/Mascot";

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

function LessonsInner() {
  const params = useSearchParams();
  const router = useRouter();
  // ONE main language — account choice when logged in, guest's one picked
  // language otherwise. No side-by-side toggle anywhere (Dev, 2026-12-25).
  const { lang, ready, needsPick, isGuest, pick, reopenPicker } =
    useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const [lessons, setLessons] = useState<any[]>([]);
  const [nextLesson, setNextLesson] = useState<string | null>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const load = useCallback(async () => {
    const d = await (await fetch(`/api/lessons?lang=${lang}`)).json();
    setLessons(d.lessons ?? []);
    setNextLesson(d.nextLesson ?? null);
    const a = await (await fetch(`/api/activities?lang=${lang}`)).json().catch(() => ({}));
    setActivities(a.activities ?? []);
  }, [lang]);
  useEffect(() => { if (ready && !needsPick) load(); }, [load, ready, needsPick]);
  // Old Continue links (?lesson=slug) go to the lesson's own page.
  useEffect(() => {
    const target = params.get("lesson");
    if (target) router.replace(`/learn/lesson/${encodeURIComponent(target)}`);
  }, [params, router]);
  // Back from a lesson page lands on the ramp at the same circle.
  useEffect(() => {
    if (!lessons.length || typeof window === "undefined") return;
    const hash = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    if (hash.startsWith("lesson-")) {
      requestAnimationFrame(() =>
        document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    }
  }, [lessons]);
  const doneCount = lessons.filter((l) => l.completed).length;
  if (!ready) return <p className="py-16 text-center text-ink/50">Loading… 🦊</p>;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;
  return (
    <div className="mx-auto max-w-3xl py-12">
      <p className="eyebrow">🗺️ Lessons · one step at a time</p>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-3xl font-extrabold sm:text-4xl">Your serial path</h1>
        {isGuest && <GuestLanguageChip lang={lang} onChange={reopenPicker} />}
      </div>
      <div className="mb-4 flex items-center gap-4">
        <Mascot size={92} lang={lang}
          mood={doneCount === 0 ? "happy" : "idle"}
          message={doneCount === 0
            ? "Hi! Tap the START circle!"
            : "Keep going — you're growing!"} />
        <div className="min-w-0 flex-1">
          <p className="mb-2 text-base font-bold text-ink/60">{doneCount} of {lessons.length} lessons done ⭐ Tap a circle — the lesson opens on its own page. Clear its game (every question right) to unlock the next circle!</p>
          <div className="progress"><div style={{ width: `${lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0}%` }} /></div>
        </div>
      </div>
      <Link href={`/learn/mock?lang=${lang}`}
        className="card card-hover mb-2 flex items-center gap-4 bg-amber-50 ring-2 ring-amber-200">
        <span className="text-4xl" aria-hidden="true">🏆</span>
        <span className="min-w-0 flex-1">
          <span className="display block text-xl font-extrabold">Mock exam — A1 + A2</span>
          <span className="block font-semibold text-ink/60">
            Full timed practice paper: listening, reading, writing, speaking.
            {lang === "de" ? " Goethe-style, pass 60/100." : " DELF-style, pass 50/100, min 5/25 each part."}
            {" "}Practice only, not official.
          </span>
        </span>
        <span className="font-display text-2xl font-extrabold text-brand" aria-hidden="true">→</span>
      </Link>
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

                }}
                onClick={() => router.push(`/learn/lesson/${encodeURIComponent(l.slug)}`)}>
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
                        outline: "3px dashed rgba(255,255,255,0.65)",
                        outlineOffset: -7,
                      }}
                      onClick={() => router.push(`/learn/activity/${encodeURIComponent(a.id)}`)}>
                      <span aria-hidden="true">{a.completed ? "✅" : a.icon}</span>
                    </button>
                    <p className="mt-2 max-w-[190px] text-center text-xs font-bold leading-tight text-ink/70">
                      🎮 Fun activity · +10 XP
                      <span className="block font-medium text-ink/45">{a.title}</span>
                    </p>
                  </div>
                </div>
              ))}
          </div>); })}
      </div>
      <div className="card mt-12 text-center ring-2 ring-dashed ring-ink/15">
        <p className="display text-2xl font-extrabold">🔜 B1 / B2 coming next</p>
        <p className="mx-auto mt-1 max-w-md font-semibold text-ink/60">
          Structure ready — B1 and B2 units will join this path after A2.
          No B1/B2 lessons yet, so finish A1 + A2 first. 🦊
        </p>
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
