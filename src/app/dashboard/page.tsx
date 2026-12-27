"use client";
import { useCallback, useEffect, useState } from "react";
import Skeleton from "@/components/Skeleton";
import Icon from "@/components/Icon";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LANG_LABEL, type LanguageChoice } from "@/lib/choice";
import type { LangCode } from "@/lib/content";
import Mascot from "@/components/Mascot";
import EmptyState from "@/components/EmptyState";

/**
 * Clean dashboard (Dev, 2026-12-25) — ONLY these, in this order:
 * 1 Pip · 2 Continue / Start here · 3 Daily goal · 4 Account level ·
 * 5 Last seven days · 6 Recent quizzes. (Your daily flow removed
 * 2026-12-28 — Dev: kind of useless.)
 * Everything else (unit map, stats, Lesson path, Settings → Learning)
 * lives in the menu / its own page — hidden here, never deleted.
 * One main language only; switch in Menu → Settings → Learning.
 */
export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const router = useRouter();

  const load = useCallback(async () => {
    const r = await fetch("/api/dashboard?view=summary");
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json();
    if (!d.languageChoice) { router.replace("/choose-language"); return; }
    setData(d);
  }, [router]);
  useEffect(() => { load(); }, [load]);

  if (!data) return <Skeleton />;

  const lang: LangCode = (data.chosenLangs?.[0] ?? data.languageChoice) as LangCode;
  const s = data[lang];
  // Streak flame lives only when today is actually done (Dev, 2026-12-28):
  // active today = lastActiveDay is today (UTC, same day key the API uses)
  // or XP already earned today. Goal complete = stronger flame.
  const todayKey = new Date().toISOString().slice(0, 10);
  const streakAlive = s?.lastActiveDay === todayKey || (s?.dailyGoal?.todayXp ?? 0) > 0;
  const goalDone = (s?.dailyGoal?.pct ?? 0) >= 100;
  const { name } = LANG_LABEL[lang];

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 py-8 sm:py-12">
      {/* 1 · Pip */}
      <section className="card card-tint flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Mascot size={176} lang={lang}
          mood={goalDone ? "celebrate" : s?.streak > 0 ? "happy" : "encourage"}
          message={s?.streak > 0
            ? `${s.streak}-day streak — keep it burning! `
            : "Hi! Shall we learn together?"} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-2xl font-extrabold sm:text-3xl">Pip, your learning buddy</p>
        </div>
      </section>

      {/* 2 · Continue / Start here */}
      <section className="card">
        {s.nextLesson ? (
          <>
            <Link href={s.nextLesson.href} prefetch className="btn-primary w-full !py-3.5 text-base">
              <Icon name="play" /> {s.lessonsDone > 0 ? `Continue ${name}` : "Start here"}
            </Link>
            <p className="mt-3 text-center text-sm text-ink/60">
              Next: <b>{s.nextLesson.unit}</b> · {s.nextLesson.role}
              <span className="block text-xs text-ink/50">{s.nextLesson.title}</span>
            </p>
          </>
        ) : (
          <p className="rounded-xl bg-green-50 px-4 py-3 text-center font-semibold text-green-800">
            <Icon name="party" /> All {name} lessons complete — Pre-A1 to C2. Amazing!
          </p>
        )}
      </section>

      {/* 3 · Daily goal */}
      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold"><Icon name="target" /> {name} daily goal</p>
          <p className="text-sm text-ink/50">{s.dailyGoal.todayXp} / {s.dailyGoal.goalXp} XP today</p>
        </div>
        <div className="progress mt-3">
          <div style={{ width: `${s.dailyGoal.pct}%` }} />
        </div>
      </section>

      {/* 4 · Account level */}
      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-xl font-extrabold"><Icon name="star" /> Account Level {data.level.level}</p>
          <p className="text-sm text-ink/50">
            {data.level.xpToNextLevel} XP to Level {data.level.level + 1} · {data.user.xp} total XP ·{" "}
            <span className={`streak-flame ${streakAlive ? "streak-flame-alive" : "streak-flame-dead"} ${goalDone ? "streak-flame-goal" : ""}`} aria-hidden="true">
              <Icon name="flame" className="h-6 w-6" />
            </span>{" "}
            {data.user.streak} day streak
          </p>
        </div>
        <div className="progress mt-3">
          <div style={{ width: `${data.level.progressPct}%` }} />
        </div>
      </section>

      {/* 5 · Last seven days */}
      <section className="card">
        <h3 className="mb-3 text-lg font-extrabold">Last seven days</h3>
        {data.activity.length === 0 ? (
          <EmptyState compact icon="sun" title="No activity yet" actionLabel="Start a lesson" actionHref={`/learn/lessons?lang=${lang}`} />
        ) : (
          <ul className="space-y-1.5 text-sm">
            {data.activity.map((a: any, i: number) => (
              <li key={i} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate">{a.day}{a.language ? ` · ${LANG_LABEL[a.language as LangCode]?.name ?? ""}` : ""}</span>
                <span className="shrink-0 font-semibold">{a.xp} XP</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 6 · Recent quizzes */}
      <section className="card">
        <h3 className="mb-3 text-lg font-extrabold">Recent quizzes</h3>
        {data.quizzes.length === 0 ? (
          <EmptyState compact icon="trophy" title="No quizzes yet" actionLabel="Take a quiz" actionHref={`/learn/quiz?lang=${lang}`} />
        ) : (
          <ul className="space-y-1.5 text-sm">
            {data.quizzes.map((q: any, i: number) => (
              <li key={i} className="flex items-center justify-between gap-3">
                <span>{q.language === "fr" ? " French" : " German"}</span>
                <span className="shrink-0 font-semibold">{q.score} / {q.total}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
