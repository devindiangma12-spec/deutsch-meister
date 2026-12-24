"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LANG_LABEL, type LanguageChoice } from "@/lib/choice";
import type { LangCode } from "@/lib/content";

/**
 * Dashboard (Dev, 2026-12-25): ONE main language only — its panel with a
 * prominent Continue button landing on the exact next lesson. No Both, no
 * side-by-side, no background language. Switch language only in
 * Menu → Settings → Learning; progress per language is saved separately.
 */
export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const router = useRouter();

  const load = useCallback(async () => {
    const r = await fetch("/api/dashboard");
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json();
    if (!d.languageChoice) { router.replace("/choose-language"); return; }
    setData(d);
  }, [router]);
  useEffect(() => { load(); }, [load]);


  if (!data) return <p className="py-16 text-center text-ink/50">Loading your progress…</p>;

  const chosen: LangCode[] = data.chosenLangs?.length ? data.chosenLangs : [data.languageChoice];
  const dueTotal = chosen.reduce((sum, l) => sum + (data[l]?.due ?? 0), 0);

  const langPanel = (lang: LangCode) => {
    const s = data[lang];
    const { flag, name } = LANG_LABEL[lang];
    return (
      <div key={lang} className="card">
        <h3 className="mb-1 text-lg font-bold">{flag} {name}</h3>
        <p className="mb-4 text-sm text-ink/50">{s.cefr} · {s.progressPct}% of lessons done · ⭐ {s.xp} XP · 🔥 {s.streak} day streak</p>
        <div className="mb-4 h-2.5 overflow-hidden rounded-full bg-ink/10">
          <div className="h-full bg-brand" style={{ width: `${s.progressPct}%` }} />
        </div>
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
            🎉 All published {name} lessons complete (A1 + A2) — B1–B2 units are in preparation.
          </p>
        )}
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm">
            <p className="font-bold">🎯 {name} daily goal</p>
            <p className="text-ink/50">{s.dailyGoal.todayXp} / {s.dailyGoal.goalXp} XP today</p>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-ink/10">
            <div className="h-full bg-green-500" style={{ width: `${s.dailyGoal.pct}%` }} />
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-ink/50">Lessons done</dt><dd className="font-bold">{s.lessonsDone} / {s.totalLessons}</dd></div>
          <div><dt className="text-ink/50">Cards started</dt><dd className="font-bold">{s.started} / {s.totalCards}</dd></div>
          <div><dt className="text-ink/50">Due now</dt><dd className="font-bold">{s.due}</dd></div>
          <div><dt className="text-ink/50">Mastered</dt><dd className="font-bold">{s.mastered}</dd></div>
          <div><dt className="text-ink/50">Mistakes to repair</dt><dd className="font-bold">{s.mistakesOpen}</dd></div>
          <div><dt className="text-ink/50">Can-do achieved</dt><dd className="font-bold">{s.canDosAchieved} / {s.canDos.length}</dd></div>
        </dl>
        <Link href={`/learn/today?lang=${lang}`} className="btn-ghost mt-5 w-full">Today&apos;s serial flow →</Link>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center text-sm font-semibold">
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
          <h1 className="text-3xl font-extrabold">Hallo, {data.user.name.split(" ")[0]}! 👋</h1>
          <p className="mt-1 text-sm text-ink/50">
            {`Learning ${LANG_LABEL[chosen[0]].flag} ${LANG_LABEL[chosen[0]].name} — continue exactly where you left off.`}
          </p>
        </div>
        <Link href="/settings" className="text-sm font-semibold text-brand">⚙️ Settings → Learning</Link>
      </div>

      <div className="mx-auto mt-6 grid max-w-2xl gap-5">
        {chosen.map(langPanel)}
      </div>


      <div className="card mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-lg font-extrabold">⭐ Account Level {data.level.level}</p>
          <p className="text-sm text-ink/50">{data.level.xpToNextLevel} XP to Level {data.level.level + 1} · {data.user.xp} total XP · 🔥 {data.user.streak} day streak{data.user.streakFreezes != null ? ` · ${data.user.streakFreezes} freezes` : ""} · {dueTotal} cards due</p>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-ink/10">
          <div className="h-full bg-brand" style={{ width: `${data.level.progressPct}%` }} />
        </div>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div className="card">
          <h3 className="mb-3 font-bold">Last 7 days</h3>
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
          <h3 className="mb-3 font-bold">Recent quizzes</h3>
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
