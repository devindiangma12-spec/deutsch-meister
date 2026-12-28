"use client";
import { useCallback, useEffect, useMemo, useRef, useState, Suspense } from "react";
import { createPortal } from "react-dom";
import Skeleton from "@/components/Skeleton";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { MainLanguagePicker, GuestLanguageChip, type Lang } from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import Mascot from "@/components/Mascot";

/**
 * Unit-wise lesson path (Dev, 2026-12-25: "jitne bhi lessons hai isko
 * unit ke hisaab se divide kar do"): LEVEL sections (Pre-A1, A1…C2) →
 * UNIT sections (Unit 1–48, Pre-A1 = start unit) → the unit's 6 lesson
 * circles + its 2 bonus games on the serial S-curve. One long ramp is
 * gone; a sticky chip bar jumps level to level, " My unit" jumps to
 * where you are, and the page opens scrolled to your current unit.
 * Pass-gate lock logic, own lesson pages and START bubble unchanged.
 */

/** Unit colour worlds — DeuFra palette, cycling per unit. */
const UNIT_COLORS = [
  ["#dc2626", "#ef4444"], ["#0284c7", "#38bdf8"], ["#b91c1c", "#f87171"],
  ["#0369a1", "#0ea5e9"], ["#e11d48", "#fb7185"], ["#0c4a6e", "#0284c7"],
  ["#991b1b", "#dc2626"], ["#075985", "#38bdf8"],
];
/** S-curve offsets (px) — serial winding path, our own dotted route. */
const OFFSETS = [0, 36, 56, 36, 0, -36, -56, -36]; // phone-safe winding (360px)
const LEVELS = [
  { level: "Pre-A1", label: "Start here", icon: "sprout" },
  { level: "A1", label: "First steps", icon: "wave" },
  { level: "A2", label: "Everyday life", icon: "cart" },
  { level: "B1", label: "Independent user", icon: "suitcase" },
  { level: "B2", label: "Confident user", icon: "briefcase" },
  { level: "C1", label: "Advanced", icon: "grad" },
  { level: "C2", label: "Mastery", icon: "trophy" },
];
const levelAnchor = (level: string) => `level-${level.toLowerCase()}`;
const unitAnchor = (unitNumber: number) => `unit-${unitNumber}`;
const unitName = (unitNumber: number) => (unitNumber === 0 ? "Start unit" : `Unit ${unitNumber}`);

function roleIcon(role: string, completed: boolean, locked: boolean) {
  if (completed) return "check";
  if (locked) return "lock";
  const r = role.toLowerCase();
  if (r.includes("dialogue") || r.includes("vocab a")) return "chat";
  if (r.includes("grammar")) return "puzzle";
  if (r.includes("listening") || r.includes("reading")) return "headphones";
  if (r.includes("speaking") || r.includes("writing")) return "chat";
  if (r.includes("boss")) return "crown";
  if (r.includes("dictation")) return "headphones";
  if (r.includes("reading")) return "book";
  if (r.includes("writing")) return "pen";
  if (r.includes("combos")) return "shuffle";
  if (r.includes("mastery")) return "star";
  if (r.includes("review") || r.includes("quiz") || r.includes("mock")) return "trophy";
  if (r.includes("sound") || r.includes("alphabet")) return "letters";
  return "star";
}
/** unitNumber from the API; slug fallback keeps old cached data working. */
function unitNumberOf(l: any): number {
  if (typeof l.unitNumber === "number") return l.unitNumber;
  const m = String(l.slug).match(/:u(\d+):/);
  return m ? Number(m[1]) : 0;
}

type UnitGroup = {
  unitNumber: number; unitIndex: number; unitTitle: string; level: string;
  canDo: string; lessons: { lesson: any; idx: number }[];
  done: number; state: "done" | "current" | "locked";
  items: ({ kind: "lesson"; lesson: any; idx: number } |
          { kind: "activity"; activity: any; gateDone: boolean })[];
  gamesDone: number; gamesTotal: number;
};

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
  const [loaded, setLoaded] = useState(false);
  const [visibleUnits, setVisibleUnits] = useState(6);
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 300);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const load = useCallback(async () => {
    // Sequential: slim path circles first (page shows), bonus games after.
    const d = await fetch(`/api/lessons?lang=${lang}&view=path`).then((r) => r.json());
    setLessons(d.lessons ?? []);
    setNextLesson(d.nextLesson ?? null);
    setLoaded(true);
    fetch(`/api/activities?lang=${lang}`).then((r) => r.json())
      .then((a) => setActivities(a.activities ?? [])).catch(() => {});
  }, [lang]);
  useEffect(() => { if (ready && !needsPick) load(); }, [load, ready, needsPick]);
  // Old Continue links (?lesson=slug) go to the lesson's own page.
  useEffect(() => {
    const target = params.get("lesson");
    if (target) router.replace(`/learn/lesson/${encodeURIComponent(target)}`);
  }, [params, router]);

  // ---- Group once: level → unit → lessons + bonus games (no O(n²)) ----
  const { levelGroups, currentUnit, doneCount, unitCount } = useMemo(() => {
    const nextIdx = lessons.findIndex((l) => l.slug === nextLesson);
    const activityByKey = new Map<string, any>();
    for (const a of activities) {
      const slot = String(a.id).endsWith(":1") ? 1 : 0;
      activityByKey.set(`${a.unitIndex}:${slot}`, a);
    }
    const units = new Map<number, UnitGroup>();
    lessons.forEach((lesson, idx) => {
      const n = unitNumberOf(lesson);
      let u = units.get(n);
      if (!u) {
        u = {
          unitNumber: n,
          unitIndex: typeof lesson.unitIndex === "number" ? lesson.unitIndex : n - 1,
          unitTitle: lesson.unitTitle ?? lesson.unit, level: lesson.level,
          canDo: lesson.canDo, lessons: [], done: 0, state: "locked",
          items: [], gamesDone: 0, gamesTotal: 0,
        };
        units.set(n, u);
      }
      u.lessons.push({ lesson, idx });
      if (lesson.completed) u.done += 1;
    });
    for (const u of units.values()) {
      u.state = u.done === u.lessons.length ? "done"
        : u.lessons.some(({ lesson }) => lesson.slug === nextLesson) ? "current"
        : "locked";
      // Serial order inside the unit: lesson 1–3, bonus game, 4–6, bonus game.
      u.lessons.forEach(({ lesson, idx }, pos) => {
        u.items.push({ kind: "lesson", lesson, idx });
        if (pos === 2 || pos === 5) {
          const a = activityByKey.get(`${u.unitIndex}:${pos === 2 ? 0 : 1}`);
          if (a) {
            u.items.push({ kind: "activity", activity: a, gateDone: !!lesson.completed });
            u.gamesTotal += 1;
            if (a.completed) u.gamesDone += 1;
          }
        }
      });
    }
    const levelGroups = LEVELS.map((meta) => {
      const us = [...units.values()]
        .filter((u) => u.level === meta.level)
        .sort((a, b) => a.unitNumber - b.unitNumber);
      if (!us.length) return null;
      const done = us.reduce((s, u) => s + u.done, 0);
      const total = us.reduce((s, u) => s + u.lessons.length, 0);
      return {
        ...meta, units: us, done, total,
        state: (us.every((u) => u.state === "done") ? "done"
          : us.some((u) => u.state === "current") ? "current" : "locked") as UnitGroup["state"],
      };
    }).filter(Boolean) as (typeof LEVELS[number] & {
      units: UnitGroup[]; done: number; total: number; state: UnitGroup["state"];
    })[];
    return {
      levelGroups,
      currentUnit: [...units.values()].find((u) => u.state === "current") ?? null,
      doneCount: lessons.filter((l) => l.completed).length,
      unitCount: units.size,
    };
  }, [lessons, activities, nextLesson]);
  const nextIdx = useMemo(
    () => lessons.findIndex((l) => l.slug === nextLesson), [lessons, nextLesson]);
  const flatUnits = useMemo(() => levelGroups.flatMap((g) => g.units), [levelGroups]);
  const visibleUnitNumbers = useMemo(
    () => new Set(flatUnits.slice(0, visibleUnits).map((u) => u.unitNumber)),
    [flatUnits, visibleUnits]);
  useEffect(() => {
    if (!currentUnit) return;
    const i = flatUnits.findIndex((u) => u.unitNumber === currentUnit.unitNumber);
    if (i >= 0) setVisibleUnits((v) => Math.max(v, i + 3));
  }, [currentUnit, flatUnits]);

  // ---- Scrolling: hash target wins; otherwise open at your unit ----
  const scrolledFor = useRef<string>("");
  const interacted = useRef(false);
  useEffect(() => {
    const mark = () => { interacted.current = true; };
    window.addEventListener("wheel", mark, { passive: true, once: true });
    window.addEventListener("touchstart", mark, { passive: true, once: true });
    return () => {
      window.removeEventListener("wheel", mark);
      window.removeEventListener("touchstart", mark);
    };
  }, []);
  const jumpTo = useCallback((id: string, block: ScrollLogicalPosition = "start") => {
    // Expand chunks first if target unit/level is not rendered yet.
    if (id.startsWith("unit-")) {
      const n = Number(id.slice(5));
      const i = flatUnits.findIndex((u) => u.unitNumber === n);
      if (i >= 0) setVisibleUnits((v) => Math.max(v, i + 3));
    } else if (id.startsWith("level-")) {
      const g = levelGroups.find((x) => levelAnchor(x.level) === id);
      if (g?.units.length) {
        const i = flatUnits.findIndex((u) => u.unitNumber === g.units[0].unitNumber);
        if (i >= 0) setVisibleUnits((v) => Math.max(v, i + 6));
      }
    }
    requestAnimationFrame(() => setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block });
    }, 60));
    history.replaceState(null, "", `#${id}`);
  }, [flatUnits, levelGroups]);
  useEffect(() => {
    // Wait until the loaded lessons really belong to this language
    // (guest language switch reloads the path).
    if (!lessons.length || !String(lessons[0].slug).startsWith(`${lang}:`)) return;
    if (scrolledFor.current === lang) return;
    scrolledFor.current = lang;
    interacted.current = false;
    const hash = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    const targetId = hash.startsWith("lesson-") || hash.startsWith("unit-") || hash.startsWith("level-")
      ? hash
      : currentUnit ? unitAnchor(currentUnit.unitNumber) : null;
    if (!targetId) return;
    const block: ScrollLogicalPosition = targetId.startsWith("lesson-") ? "center" : "start";
    const go = () =>
      document.getElementById(targetId)?.scrollIntoView({ behavior: "auto", block });
    requestAnimationFrame(go);
    // Off-screen unit sections use estimated heights; once the landing
    // area has really rendered, settle exactly on the target — unless
    // the learner already started scrolling themselves.
    const t = setTimeout(() => { if (!interacted.current) go(); }, 450);
    return () => clearTimeout(t);
  }, [lessons, lang, currentUnit]);

  if (!ready || !loaded) return <Skeleton variant="lessons" />;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;
  return (
    <div className="mx-auto max-w-3xl py-12">
      <p className="eyebrow"><Icon name="map" /> Lessons · unit by unit</p>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-[1.65rem] font-extrabold leading-tight sm:text-4xl">Your path, unit by unit</h1>
        {isGuest && <GuestLanguageChip lang={lang} onChange={reopenPicker} />}
      </div>
      <div className="mb-4 flex items-center gap-4">
        <Mascot size={124} lang={lang}
          mood={doneCount === 0 ? "happy" : "idle"}
          message={doneCount === 0
            ? "Hi!"
            : currentUnit
              ? `You are in ${unitName(currentUnit.unitNumber)}!`
              : "Keep going!"} />
        <div className="min-w-0 flex-1">
          <p className="mb-2 text-base font-bold text-ink/60">
            {doneCount} of {lessons.length} circles done · {unitCount} units
          </p>
          <div className="progress"><div style={{ width: `${lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0}%` }} /></div>
        </div>
      </div>
      {loaded && lessons.length === 0 && (
        <EmptyState icon="route" title="No lessons loaded" actionLabel="Reload" onAction={load} />
      )}
      <Link href={`/learn/mock?lang=${lang}`}
        className="card card-hover mb-2 flex items-center gap-4 bg-amber-50 ring-2 ring-amber-200">
        <span className="text-4xl" aria-hidden="true"><Icon name="trophy" /> </span>
        <span className="min-w-0 flex-1">
          <span className="display block text-xl font-extrabold">Mock exam — A1 to C2</span>
          <span className="block font-semibold text-ink/60">
            {lang === "de" ? "Goethe-style · pass 60/100" : "DELF-style · pass 50/100"} · Practice only, not official
          </span>
        </span>
        <span className="font-display text-2xl font-extrabold text-brand" aria-hidden="true">→</span>
      </Link>

      {/* Quick nav: jump to a level, or straight back to your unit. */}
      <nav aria-label="Jump to a level"
        className="level-chipbar sticky top-16 z-30 -mx-1 mt-4 flex gap-2 overflow-x-auto rounded-3xl border-2 border-ink/[0.07] bg-white/90 px-2 py-2 shadow-sm backdrop-blur-md">
        {currentUnit && (
          <button type="button"
            onClick={() => jumpTo(unitAnchor(currentUnit.unitNumber))}
            className="chip chip-on min-h-[44px] shrink-0 px-4">
            <Icon name="play" /> My unit{currentUnit.unitNumber > 0 ? ` ${currentUnit.unitNumber}` : ""}
          </button>
        )}
        {levelGroups.map((g) => (
          <button key={g.level} type="button"
            onClick={() => jumpTo(levelAnchor(g.level))}
            aria-label={`Jump to ${g.level} — ${g.label}, ${g.done} of ${g.total} lessons done`}
            className={`chip min-h-[44px] shrink-0 px-4 ${g.state === "current" ? "chip-on" : ""}`}>
            <Icon name={g.state === "done" ? "check" : g.state === "current" ? "play" : "lock"} /> {g.level}
            <span className={g.state === "current" ? "text-white/85" : "text-ink/45"}>{g.done}/{g.total}</span>
          </button>
        ))}
      </nav>

      {levelGroups.filter((g) => g.units.some((u) => visibleUnitNumbers.has(u.unitNumber))).map((g, gi) => (
        <section key={g.level} id={levelAnchor(g.level)} className="unit-anchor mt-12"
          aria-label={`${g.level} — ${g.label}`}>
          {/* LEVEL header */}
          <div className={`rounded-[2rem] border-2 p-5 sm:p-6 ${
            g.state === "current"
              ? "border-red-200 bg-red-50/60 shadow-[0_18px_36px_-20px_rgba(220,38,38,0.45)]"
              : g.state === "done"
                ? "border-sky-200 bg-sky-50/60"
                : "border-ink/[0.07] bg-white/70"}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="display text-[1.65rem] font-extrabold leading-tight sm:text-4xl">
                <span aria-hidden="true"><Icon name={g.icon} /> </span>{g.level}
                <span className="ml-2 align-middle text-lg font-bold text-ink/50">{g.label}</span>
              </h2>
              <span className={`chip ${g.state === "current" ? "chip-on" : ""}`}>
                {g.state === "done" ? " Level done"
                  : g.state === "current" ? " You are here" : " Locked for now"}
              </span>
            </div>
            <p className="mt-1 font-bold text-ink/60">
              {g.level === "Pre-A1"
                ? "6 start lessons — sounds and letters first"
                : `Units ${g.units[0].unitNumber}–${g.units[g.units.length - 1].unitNumber} · 8 units`}
              {" · "}{g.done}/{g.total} lessons done
            </p>
            <div className="progress mt-3">
              <div style={{ width: `${g.total ? Math.round((g.done / g.total) * 100) : 0}%` }} />
            </div>
          </div>

          {/* UNIT sections inside the level */}
          {g.units.filter((u) => visibleUnitNumbers.has(u.unitNumber)).map((u) => {
            const [c1, c2] = UNIT_COLORS[(u.unitNumber + gi) % UNIT_COLORS.length];
            const bannerBg = u.state === "done"
              ? "linear-gradient(120deg, #0284c7, #38bdf8)"
              : u.state === "locked"
                ? "linear-gradient(120deg, #78716c, #a8a29e)"
                : `linear-gradient(120deg, ${c1}, ${c2})`;
            return (
              <section key={u.unitNumber} id={unitAnchor(u.unitNumber)}
                aria-label={`${unitName(u.unitNumber)}: ${u.unitTitle}, ${u.done} of ${u.lessons.length} lessons done${u.state === "locked" ? ", locked" : u.state === "current" ? ", you are here" : ", done"}`}
                className={`unit-section unit-anchor mt-6 rounded-[2rem] border-2 bg-white/60 p-3 sm:p-5 ${
                  u.state === "current" ? "unit-current border-red-300" : "border-ink/[0.06]"}`}>
                <div className="unit-banner" style={{ background: bannerBg }}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-black uppercase tracking-wide text-red-700">
                      {u.level}
                    </span>
                    <p className="font-display text-2xl font-extrabold leading-none">
                      {unitName(u.unitNumber)}
                    </p>
                    <span className="ml-auto rounded-full bg-white/25 px-3 py-1 text-sm font-extrabold">
                      {u.state === "done" ? " Done"
                        : u.state === "current" ? " You are here" : " Locked"}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-extrabold leading-tight">{u.unitTitle}</h3>
                  <p className="mt-1 text-sm text-white/90"><Icon name="target" /> Can-do: {u.canDo}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/25">
                      <div className="h-full rounded-full bg-white transition-all duration-700"
                        style={{ width: `${u.lessons.length ? (u.done / u.lessons.length) * 100 : 0}%` }} />
                    </div>
                    <p className="shrink-0 text-sm font-extrabold">
                      {u.done}/{u.lessons.length} lessons
                      {u.gamesTotal > 0 && ` · ${u.gamesDone}/${u.gamesTotal}`}
                    </p>
                  </div>
                </div>

                <div className="path-wrap">
                  <div className="path-route" aria-hidden="true" />
                  {u.items.map((item, pos) => {
                    const offset = OFFSETS[pos % OFFSETS.length];
                    if (item.kind === "activity") {
                      const a = item.activity;
                      const locked = !a.completed && !item.gateDone;
                      return (
                        <div key={a.id} className="node-row py-3"
                          style={{ transform: `translateX(${offset}px)` }}>
                          <button type="button"
                            aria-label={`Bonus game in ${unitName(u.unitNumber)}: ${a.title}${a.completed ? " (completed)" : locked ? " (locked — finish the lesson before it first)" : ""}`}
                            className={`node ${locked ? "node-locked" : ""}`}
                            style={{
                              width: 64, height: 64, fontSize: 26,
                              background: a.completed
                                ? "linear-gradient(180deg,#7dd3fc,#0ea5e9)"
                                : locked
                                  ? "linear-gradient(180deg,#d6d3d1,#a8a29e)"
                                  : `linear-gradient(180deg, ${c2}, ${c1})`,
                              boxShadow: "0 6px 0 rgba(20,22,31,0.25)",
                              outline: "3px dashed rgba(255,255,255,0.65)",
                              outlineOffset: -7,
                            }}
                            onClick={() => router.push(`/learn/activity/${encodeURIComponent(a.id)}`)}>
                            <span aria-hidden="true"><Icon name={a.completed ? "check" : locked ? "lock" : a.icon} /></span>
                          </button>
                          <p className="mt-2 max-w-[150px] sm:max-w-[190px] text-center text-xs font-bold leading-tight text-ink/70">
                            <Icon name="game" /> Bonus game · +10 XP
                            <span className="block font-medium text-ink/45">{a.title}</span>
                          </p>
                        </div>
                      );
                    }
                    const l = item.lesson;
                    const isCurrent = l.slug === nextLesson;
                    const locked = !l.completed && nextIdx >= 0 && item.idx > nextIdx;
                    return (
                      <div key={l.slug} className={`node-row ${isCurrent ? "pt-12 pb-3" : "py-3"}`}
                        style={{ transform: `translateX(${offset}px)` }}>
                        <button type="button"
                          id={`lesson-${l.slug}`}
                          aria-label={`${unitName(u.unitNumber)}, lesson ${l.roleIndex ?? ""}: ${l.role} — ${l.title}${l.completed ? " (completed)" : locked ? " (locked — finish the previous lesson first)" : isCurrent ? " (continue here)" : ""}`}
                          className={`node unit-anchor ${isCurrent ? "node-current" : ""} ${locked ? "node-locked" : ""}`}
                          style={{
                            background: l.completed
                              ? "linear-gradient(180deg,#7dd3fc,#0ea5e9)"
                              : locked ? "linear-gradient(180deg,#d6d3d1,#a8a29e)"
                              : `linear-gradient(180deg, ${c2}, ${c1})`,
                            boxShadow: isCurrent ? undefined : "0 6px 0 rgba(20,22,31,0.25)",
                          }}
                          onClick={() => router.push(`/learn/lesson/${encodeURIComponent(l.slug)}`)}>
                          {isCurrent && <span className="start-bubble"><Icon name="play" /> START</span>}
                          <span aria-hidden="true"><Icon name={roleIcon(l.role, !!l.completed, locked)} className="h-7 w-7" /></span>
                          {/* progress ring: completed = full ring */}
                          <svg className="pointer-events-none absolute inset-0" viewBox="0 0 76 76" aria-hidden="true">
                            <circle cx="38" cy="38" r="35" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="4" />
                            <circle cx="38" cy="38" r="35" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round"
                              strokeDasharray="220" strokeDashoffset={l.completed ? 0 : isCurrent ? 150 : 220}
                              transform="rotate(-90 38 38)" style={{ transition: "stroke-dashoffset 0.7s" }} />
                          </svg>
                        </button>
                        <p className="mt-2 max-w-[150px] sm:max-w-[190px] text-center text-xs font-bold leading-tight text-ink/70">
                          {l.role}
                          <span className="block font-medium text-ink/45">
                            {l.kind === "boss" ? "Boss test · beat 80%"
                              : l.kind === "practice" ? "Short practice · 5 min"
                              : u.unitNumber === 0 ? l.title : `Lesson ${l.roleIndex} of ${u.lessons.length}`}
                          </span>
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </section>
      ))}

      {visibleUnits < flatUnits.length && (
        <div className="mt-10 text-center">
          <button type="button"
            onClick={() => setVisibleUnits((v) => v + 8)}
            className="btn-primary min-h-[48px] px-6">
            Show more lessons
          </button>
          <p className="mt-2 text-sm font-bold text-ink/50">
            Showing {Math.min(visibleUnits, flatUnits.length)} of {flatUnits.length} units
          </p>
        </div>
      )}
      {/* Portal to <body>: page-transition transforms on ancestors can
          turn position:fixed into "fixed to the page" on mobile, which
          left this button sitting at the very bottom instead of floating. */}
      {showTop && createPortal(
        <button type="button" aria-label="Back to top" title="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="back-to-top fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-[60] flex h-12 w-12 items-center justify-center rounded-full bg-brand text-xl font-black text-white shadow-lg">
          ↑
        </button>,
        document.body,
      )}
      <div className="card mt-12 text-center ring-2 ring-dashed ring-ink/15">
        <p className="display text-2xl font-extrabold"><Icon name="trophy" /> Full path: Pre-A1 to C2</p>
      </div>
      <div className="mt-12 flex justify-center">
        <Mascot size={110} lang={lang} mood={nextLesson ? "encourage" : "celebrate"}
          message={nextLesson
            ? "Step by step "
            : "All done — great job! "} />
      </div>
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Skeleton variant="lessons" />}><LessonsInner /></Suspense>; }
