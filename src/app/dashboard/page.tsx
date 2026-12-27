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
 * 1 Pip · 2 Continue / Start here · 3 Daily goal · 4 Your daily flow ·
 * 5 Account level · 6 Last seven days · 7 Recent quizzes.
 * Everything else (unit map, stats, Lesson path, Settings → Learning)
 * lives in the menu / its own page — hidden here, never deleted.
 * One main language only; switch in Menu → Settings → Learning.
 */
export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [today, setToday] = useState<any>(null);
  const [session, setSession] = useState(15);
  const router = useRouter();

  const load = useCallback(async () => {
    const r = await fetch("/api/dashboard?view=summary");
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json();
    if (!d.languageChoice) { router.replace("/choose-language"); return; }
    setData(d);
    fetch(`/api/daily?lang=${d.languageChoice}`)
      .then((res) => res.json()).then(setToday).catch(() => setToday({ flow: null }));
  }, [router]);
  useEffect(() => { load(); }, [load]);

  if (!data) return <Skeleton />;

  const lang: LangCode = (data.chosenLangs?.[0] ?? data.languageChoice) as LangCode;
  const s = data[lang];
  const { name } = LANG_LABEL[lang];

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 py-8 sm:py-12">
      {/* 1 · Pip */}
      <section className="card card-tint flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Mascot size={112} lang={lang}
          mood={s?.streak > 0 ? "happy" : "encourage"}
          message={s?.streak > 0
            ? `${s.streak}-day streak — keep it burning! `
            : "Hi! Shall we learn together?"} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-extrabold">Pip, your learning buddy</p>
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

      {/* 4 · Your daily flow — loads after the dashboard summary */}
      {!today && (
        <section className="card" aria-busy="true">
          <h2 className="display text-2xl font-extrabold">Your daily flow</h2>
          <div className="mt-4"><Skeleton variant="lines" lines={3} label="Loading your daily flow" /></div>
        </section>
      )}
      {today?.flow && (
        <section className="card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="display text-2xl font-extrabold">Your daily flow</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {[5, 15, 30, 60].map((m) => (
                <button key={m} onClick={() => setSession(m)}
                  className={`chip px-3.5 py-2 text-sm font-semibold ${session === m ? "chip-on" : "bg-ink/5"}`}>
                  {m} min
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 space-y-2.5">
            {today.flow.map((f: any) => (
              <Link key={f.step} href={f.href}
                className="flex min-h-[56px] items-center justify-between gap-3 rounded-2xl bg-paper px-4 py-3 ring-1 ring-ink/5 transition hover:ring-brand/30">
                <span className="min-w-0">
                  <span className="mr-2 font-extrabold text-brand">{f.step}</span>
                  <span className="font-bold">{f.name}</span>
                </span>
                <span aria-hidden="true">{f.done ? <Icon name="check" /> : <Icon name="arrow" />}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 5 · Account level */}
      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-xl font-extrabold"><Icon name="star" /> Account Level {data.level.level}</p>
          <p className="text-sm text-ink/50">
            {data.level.xpToNextLevel} XP to Level {data.level.level + 1} · {data.user.xp} total XP · <Icon name="flame" /> {data.user.streak} day streak
          </p>
        </div>
        <div className="progress mt-3">
          <div style={{ width: `${data.level.progressPct}%` }} />
        </div>
      </section>

      {/* 6 · Last seven days */}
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

      {/* 7 · Recent quizzes */}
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
