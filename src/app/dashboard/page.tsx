"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LANG_LABEL, type LanguageChoice } from "@/lib/choice";
import type { LangCode } from "@/lib/content";
import Mascot from "@/components/Mascot";

/**
 * Unit-wise progress (Dev, 2026-12-25): current unit card + one row of
 * unit tiles per level (✅ done blue · ▶ current red · 🔒 locked grey).
 * Every tile jumps to that unit on the lessons path.
 */
function UnitMap({ lang, units, levels }: { lang: LangCode; units: any[]; levels: any[] }) {
  if (!units?.length) return null;
  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">🗺️ Your units</p>
        <p className="text-xs font-semibold text-ink/50">✅ done · ▶ you are here · 🔒 locked</p>
      </div>
      <div className="mt-2 space-y-2">
        {(levels ?? []).map((lv: any) => (
          <div key={lv.level} className="flex items-center gap-2">
            <Link href={lv.href}
              className="w-14 shrink-0 text-sm font-extrabold text-ink/70 hover:text-brand"
              aria-label={`${lv.label}: ${lv.done} of ${lv.total} lessons done — see on the path`}>
              {lv.level}
              <span className="block text-[11px] font-bold text-ink/40">{lv.done}/{lv.total}</span>
            </Link>
            <div className="flex flex-1 gap-1.5">
              {units.filter((u) => u.level === lv.level).map((u) => (
                <Link key={u.unitNumber} href={u.href}
                  className={`unit-tile unit-tile-${u.state}`}
                  title={`${u.unitNumber === 0 ? "Start unit" : `Unit ${u.unitNumber}`}: ${u.unitTitle} — ${u.done}/${u.total} lessons`}
                  aria-label={`${u.unitNumber === 0 ? "Start unit" : `Unit ${u.unitNumber}`}: ${u.unitTitle}, ${u.done} of ${u.total} lessons done${u.state === "locked" ? ", locked" : u.state === "current" ? ", you are here" : ", done"}`}>
                  {u.state === "done" ? "✅" : u.unitNumber === 0 ? "🌱" : u.unitNumber}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Link href={`/learn/lessons?lang=${lang}`} className="mt-2 inline-block text-sm font-semibold text-brand">
        See the full unit path →
      </Link>
    </div>
  );
}

function CurrentUnitCard({ lang, unit, nextLesson }: { lang: LangCode; unit: any; nextLesson: any }) {
  if (!unit) return null;
  return (
    <div className="mt-4 rounded-3xl border-2 border-red-200 bg-gradient-to-br from-red-50 via-white to-sky-50 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="chip chip-on">▶ You are here</span>
        <span className="chip">{unit.level}</span>
        <p className="font-display text-xl font-extrabold">
          {unit.unitNumber === 0 ? "Start unit" : `Unit ${unit.unitNumber}`}
        </p>
      </div>
      <p className="mt-1 font-bold">{unit.unitTitle}</p>
      <p className="text-sm text-ink/60">🎯 {unit.canDo}</p>
      <div className="mt-3 flex items-center gap-3">
        <div className="progress flex-1">
          <div style={{ width: `${unit.total ? Math.round((unit.done / unit.total) * 100) : 0}%` }} />
        </div>
        <p className="shrink-0 text-sm font-extrabold">{unit.done}/{unit.total} lessons</p>
      </div>
      {nextLesson && (
        <p className="mt-2 text-sm text-ink/60">
          Next lesson: <b className="text-ink">{nextLesson.role}</b>
        </p>
      )}
      <Link href={unit.href} className="btn-ghost mt-3 min-h-[48px] w-full px-4">
        🗺️ See this unit on my path
      </Link>
    </div>
  );
}

/**
 * Dashboard (Dev, 2026-12-25): ONE main language only — its panel with a
 * prominent Continue button landing on the exact next lesson. No Both, no
 * side-by-side, no background language. Switch language only in
 * Menu → Settings → Learning; progress per language is saved separately.
 */
export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [today, setToday] = useState<any>(null);
  const [session, setSession] = useState(15);
  const router = useRouter();

  const load = useCallback(async () => {
    const r = await fetch("/api/dashboard");
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json();
    if (!d.languageChoice) { router.replace("/choose-language"); return; }
    setData(d);
    // Today's serial flow lives here now (no separate Today page).
    fetch(`/api/daily?lang=${d.languageChoice}`)
      .then((res) => res.json()).then(setToday).catch(() => {});
  }, [router]);
  useEffect(() => { load(); }, [load]);


  if (!data) return <p className="py-16 text-center font-display text-xl font-bold text-ink/50">Loading your progress… 🦊</p>;

  const chosen: LangCode[] = data.chosenLangs?.length ? data.chosenLangs : [data.languageChoice];
  const dueTotal = chosen.reduce((sum, l) => sum + (data[l]?.due ?? 0), 0);

  const langPanel = (lang: LangCode) => {
    const s = data[lang];
    const { flag, name } = LANG_LABEL[lang];
    return (
      <div key={lang} className="card">
        <h3 className="mb-1 font-display text-2xl font-extrabold">{flag} {name}</h3>
        <p className="mb-4 text-sm text-ink/50">{s.cefr} · {s.progressPct}% of lessons done · ⭐ {s.xp} XP · 🔥 {s.streak} day streak</p>
        <div className="progress mb-4">
          <div style={{ width: `${s.progressPct}%` }} />
        </div>
        {s.review?.due > 0 && (
          <Link href={`/learn/review?lang=${lang}`}
            className="mb-3 block rounded-3xl bg-amber-50 px-5 py-4 ring-2 ring-amber-200">
            <span className="font-display text-xl font-extrabold">⭐ Daily review first — 2 minutes</span>
            <span className="block font-semibold text-ink/60">
              {s.review.due} old friend{s.review.due === 1 ? "" : "s"} due today
              (1/3/7/14/30-day memory check). Quick, then your new lesson!
            </span>
          </Link>
        )}
        {s.nextLesson ? (
          <>
            <Link href={s.nextLesson.href} className="btn-primary w-full !py-3 text-base">
              ▶ Continue {name} — {s.lessonsDone > 0 ? "where you left off" : "start here"}
            </Link>
            <p className="mt-2 text-center text-sm text-ink/60">
              Next: <b>{s.nextLesson.unit}</b> · {s.nextLesson.role}
              <span className="block text-xs text-ink/50">{s.nextLesson.title}</span>
            </p>
          </>
        ) : (
          <p className="rounded-xl bg-green-50 px-4 py-3 text-center font-semibold text-green-800">
            🎉 All {name} lessons complete — Pre-A1 to C2. Amazing!
          </p>
        )}
        <CurrentUnitCard lang={lang} unit={s.currentUnit} nextLesson={s.nextLesson} />
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm">
            <p className="font-bold">🎯 {name} daily goal</p>
            <p className="text-ink/50">{s.dailyGoal.todayXp} / {s.dailyGoal.goalXp} XP today</p>
          </div>
          <div className="progress mt-2">
            <div style={{ width: `${s.dailyGoal.pct}%` }} />
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-ink/50">Lessons done</dt><dd className="font-bold">{s.lessonsDone} / {s.totalLessons}</dd></div>
          <div><dt className="text-ink/50">Cards started</dt><dd className="font-bold">{s.started} / {s.totalCards}</dd></div>
          <div><dt className="text-ink/50">Due now</dt><dd className="font-bold">{s.due}</dd></div>
          <div><dt className="text-ink/50">Mastered</dt><dd className="font-bold">{s.mastered}</dd></div>
          <div><dt className="text-ink/50">Mistakes to repair</dt><dd className="font-bold">{s.mistakesOpen}</dd></div>
          <div><dt className="text-ink/50">Can-do achieved</dt><dd className="font-bold">{s.canDosAchieved} / {s.canDos.length}</dd></div>
          <div><dt className="text-ink/50">👑 Boss levels beaten</dt><dd className="font-bold">{s.bossPassed ?? 0}</dd></div>
          <div><dt className="text-ink/50">⭐ Truly learned (30-day)</dt><dd className="font-bold">{s.review?.mastered ?? 0}</dd></div>
        </dl>
        {s.currentUnit && (
          <p className="mt-3 rounded-2xl bg-bleu/10 px-4 py-3 text-sm font-bold">
            👑 {s.currentUnit.unitNumber === 0 ? "Start unit" : `Unit ${s.currentUnit.unitNumber}`} mastery: {s.currentUnit.masteryPct ?? 0}%
            <span className="block font-semibold text-ink/55">
              Lessons + Boss + memory reviews over days. At 1 short lesson a day:
              about {s.pacing?.currentLevelRemaining ?? 0} days for this level,
              {s.pacing?.daysAtOnePerDay ?? 0} for the full path. No pressure — your pace! 🦊
            </span>
          </p>
        )}
        <UnitMap lang={lang} units={s.units} levels={s.levels} />
        <div className="mt-5 grid grid-cols-3 gap-2 text-center text-sm font-semibold">
          <Link className="btn-ghost" href={`/learn/lessons?lang=${lang}`}>Lessons</Link>
          <Link className="btn-ghost" href={`/learn/flashcards?lang=${lang}`}>{s.due > 0 ? `Review ${s.due}` : "Cards"}</Link>
          <Link className="btn-ghost" href={`/learn/quiz?lang=${lang}`}>Quiz</Link>
        </div>
      </div>
    );
  };

  return (
    <div className="py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Your dashboard</p>
          <h1 className="display mt-2 text-4xl">Hi, {data.user.name.split(" ")[0]}! 👋</h1>
          <p className="mt-1 text-sm text-ink/50">
            {`Learning ${LANG_LABEL[chosen[0]].flag} ${LANG_LABEL[chosen[0]].name} — continue exactly where you left off.`}
          </p>
        </div>
        <Link href="/settings" className="text-sm font-semibold text-brand">⚙️ Settings → Learning</Link>
      </div>

      <div className="card card-tint mt-6 flex flex-wrap items-center gap-5">
        <Mascot size={128} lang={chosen[0]}
          mood={data[chosen[0]]?.streak > 0 ? "happy" : "encourage"}
          message={(() => {
            const s = data[chosen[0]];
            const fr = chosen[0] === "fr";
            if (s?.due > 0) return `${s.due} cards are waiting for you! 🃏`;
            if (s?.streak > 0) return `${s.streak}-day streak — keep it burning! 🔥`;
            return "Hi! Shall we learn together?";
          })()} />
        <div className="min-w-[220px] flex-1">
          <p className="font-display text-xl font-extrabold">Pip, your learning buddy</p>
          <p className="mt-1 text-sm text-ink/60">
"Tap Pip — he reacts! He celebrates your lessons, guards your streak and shows you the next step on your path."
          </p>
          <Link href={`/learn/lessons?lang=${chosen[0]}`} className="btn-primary mt-3">🗺️ See my path</Link>
        </div>
      </div>

      <div className="mx-auto mt-6 grid max-w-2xl gap-5">
        {chosen.map(langPanel)}
      </div>

      {/* Today, step by step — folded in from the old Today page. */}
      {today?.flow && (
        <div className="card mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">☀️ Today, step by step</p>
              <h2 className="display mt-1 text-2xl font-extrabold">Your daily flow</h2>
            </div>
            <div className="flex gap-2">
              {[5, 15, 30, 60].map((m) => (
                <button key={m} onClick={() => setSession(m)}
                  className={`chip px-3.5 py-2 text-sm font-semibold ${session === m ? "bg-brand text-white" : "bg-ink/5"}`}>
                  {m} min
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-sm text-ink/50">
            Same easy order every day: revision → fix mistakes → new lesson →
            listening → speaking → wrap-up. {session}-minute session picked.
          </p>
          <div className="mt-4 space-y-2.5">
            {today.flow.map((f: any) => (
              <Link key={f.step} href={f.href}
                className="flex min-h-[56px] items-center justify-between gap-3 rounded-2xl bg-paper px-4 py-3 ring-1 ring-ink/5 transition hover:ring-brand/30">
                <span>
                  <span className="mr-2 font-extrabold text-brand">{f.step}</span>
                  <span className="font-bold">{f.name}</span>
                  <span className="block text-sm text-ink/50">{f.detail}</span>
                </span>
                <span aria-hidden="true">{f.done ? "✅" : "→"}</span>
              </Link>
            ))}
          </div>
          {today.mistakes?.length > 0 && (
            <div className="mt-4 rounded-2xl bg-red-50 px-4 py-3">
              <p className="font-bold">🩹 Mistakes to repair</p>
              <ul className="mt-1 space-y-1 text-sm">
                {today.mistakes.map((m: any) => (
                  <li key={m.id}><b className="target">{m.prompt}</b> = <span className="target">{m.expected}</span></li>
                ))}
              </ul>
              <p className="mt-1.5 text-xs text-ink/50">Say each one out loud correctly three times — then it comes back in your flashcards.</p>
            </div>
          )}
        </div>
      )}


      <div className="card mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-xl font-extrabold">⭐ Account Level {data.level.level}</p>
          <p className="text-sm text-ink/50">{data.level.xpToNextLevel} XP to Level {data.level.level + 1} · {data.user.xp} total XP · 🔥 {data.user.streak} day streak{data.user.streakFreezes != null ? ` · ${data.user.streakFreezes} freezes` : ""} · {dueTotal} cards due</p>
        </div>
        <div className="progress mt-3">
          <div style={{ width: `${data.level.progressPct}%` }} />
        </div>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div className="card">
          <h3 className="mb-3 text-lg font-extrabold">Last 7 days</h3>
          {data.activity.length === 0 ? (
            <p className="text-sm text-ink/50">No activity yet — press Continue and do your first lesson today.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {data.activity.map((a: any, i: number) => (
                <li key={i} className="flex justify-between">
                  <span>{a.day}{a.language ? ` · ${LANG_LABEL[a.language as LangCode]?.flag ?? ""} ${LANG_LABEL[a.language as LangCode]?.name ?? ""}` : ""}</span>
                  <span className="font-semibold">{a.xp} XP</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h3 className="mb-3 text-lg font-extrabold">Recent quizzes</h3>
          {data.quizzes.length === 0 ? (
            <p className="text-sm text-ink/50">No quizzes yet. <Link className="font-semibold text-brand" href={`/learn/quiz?lang=${chosen[0]}`}>Take one</Link></p>
          ) : (
            <ul className="space-y-1 text-sm">
              {data.quizzes.map((q: any, i: number) => (
                <li key={i} className="flex justify-between">
                  <span>{q.language === "fr" ? "🇫🇷 French" : "🇩🇪 German"}</span>
                  <span className="font-semibold">{q.score} / {q.total}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
