"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/dashboard").then(async (r) => {
      if (r.status === 401) { router.push("/login"); return; }
      setData(await r.json());
    });
  }, [router]);

  if (!data) return <p className="py-16 text-center text-ink/50">Loading your progress…</p>;

  const langCard = (title: string, flag: string, s: any, lang: string) => (
    <div className="card">
      <h3 className="mb-1 text-lg font-bold">{flag} {title}</h3><p className="mb-4 text-sm text-ink/50">{s.cefr} · {s.progressPct}% of deck started</p>
      <div className="mb-4 h-2.5 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full bg-brand" style={{ width: `${s.totalCards ? (s.started / s.totalCards) * 100 : 0}%` }} />
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-ink/50">Cards started</dt><dd className="font-bold">{s.started} / {s.totalCards}</dd></div>
        <div><dt className="text-ink/50">Due now</dt><dd className="font-bold">{s.due}</dd></div>
        <div><dt className="text-ink/50">Mastered</dt><dd className="font-bold">{s.mastered}</dd></div>
        <div><dt className="text-ink/50">Lessons done</dt><dd className="font-bold">{s.lessonsDone} / {s.totalLessons}</dd></div>
      </dl>
      <Link href={`/learn/today?lang=${lang}`} className="btn-primary mt-5 w-full">Today&apos;s serial flow →</Link>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center text-sm font-semibold">
        <Link className="btn-ghost" href={`/learn/lessons?lang=${lang}`}>Lessons</Link>
        <Link className="btn-ghost" href={`/learn/flashcards?lang=${lang}`}>{s.due > 0 ? `Review ${s.due}` : "Cards"}</Link>
        <Link className="btn-ghost" href={`/learn/quiz?lang=${lang}`}>Quiz</Link>
      </div>
    </div>
  );

  return (
    <div className="py-12">
      <h1 className="text-3xl font-extrabold">Hallo, {data.user.name.split(" ")[0]}! 👋</h1>
      <div className="card mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-lg font-extrabold">⭐ Level {data.level.level}</p>
          <p className="text-sm text-ink/50">{data.level.xpToNextLevel} XP to Level {data.level.level + 1}</p>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-ink/10">
          <div className="h-full bg-brand" style={{ width: `${data.level.progressPct}%` }} />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold">🎯 Daily goal: {data.dailyGoal.todayXp} / {data.dailyGoal.goalXp} XP</p>
          <p className="text-sm text-ink/50">{data.dailyGoal.pct >= 100 ? "Goal complete today 🎉" : `${data.dailyGoal.pct}% done`}</p>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-ink/10">
          <div className="h-full bg-green-500" style={{ width: `${data.dailyGoal.pct}%` }} />
        </div>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-3">
        <div className="card text-center">
          <p className="text-4xl font-extrabold text-brand">{data.user.xp}</p>
          <p className="text-sm text-ink/50">Total XP</p>
        </div>
        <div className="card text-center">
          <p className="text-4xl font-extrabold">🔥 {data.user.streak}</p>
          <p className="text-sm text-ink/50">Day streak{data.user.streakFreezes != null ? ` · ${data.user.streakFreezes} freezes (a missed day never resets you)` : ""}</p>
        </div>
        <div className="card text-center">
          <p className="text-4xl font-extrabold">{data.de.due + data.fr.due}</p>
          <p className="text-sm text-ink/50">Cards due now</p>
        </div>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {langCard("German", "🇩🇪", data.de, "de")}
        {langCard("French", "🇫🇷", data.fr, "fr")}
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div className="card">
          <h3 className="mb-3 font-bold">Last 7 days</h3>
          {data.activity.length === 0 ? (
            <p className="text-sm text-ink/50">No activity yet — do your first review today.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {data.activity.map((a: any) => (
                <li key={a.day} className="flex justify-between">
                  <span>{a.day}</span><span className="font-semibold">{a.xp} XP</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h3 className="mb-3 font-bold">Recent quizzes</h3>
          {data.quizzes.length === 0 ? (
            <p className="text-sm text-ink/50">No quizzes yet. <Link className="font-semibold text-brand" href="/learn/quiz">Take one</Link></p>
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
