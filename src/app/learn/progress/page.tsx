"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LANG_LABEL } from "@/lib/choice";
import type { LangCode } from "@/lib/content";

/**
 * Lessons progress view for the ONE main language: how many lessons are
 * done and exactly what is done, with its Continue point.
 */
export default function Progress() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [lessonsByLang, setLessonsByLang] = useState<Record<string, any[]>>({});

  const load = useCallback(async () => {
    const r = await fetch("/api/dashboard");
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json();
    if (!d.languageChoice) { router.replace("/choose-language"); return; }
    setData(d);
    const entries = await Promise.all((d.chosenLangs as LangCode[]).map(async (lang) => {
      const res = await fetch(`/api/lessons?lang=${lang}`);
      return [lang, (await res.json()).lessons ?? []] as const;
    }));
    setLessonsByLang(Object.fromEntries(entries));
  }, [router]);
  useEffect(() => { load(); }, [load]);

  if (!data) return <p className="py-16 text-center text-ink/50">Loading your progress…</p>;
  const chosen: LangCode[] = data.chosenLangs?.length ? data.chosenLangs : [data.languageChoice];

  const panel = (lang: LangCode) => {
    const s = data[lang];
    const lessons = lessonsByLang[lang] ?? [];
    const units: { unit: string; lessons: any[] }[] = [];
    for (const l of lessons) {
      const u = units.find((x) => x.unit === l.unit);
      if (u) u.lessons.push(l); else units.push({ unit: l.unit, lessons: [l] });
    }
    return (
      <div key={lang} className="card">
        <h2 className="display text-xl font-extrabold">{LANG_LABEL[lang].flag} {LANG_LABEL[lang].name} lessons</h2>
        <p className="mt-1 text-sm text-ink/50">
          {s.lessonsDone} of {s.totalLessons} done ({s.progressPct}%) · {s.cefr} · ⭐ {s.xp} XP · 🔥 {s.streak} day streak
        </p>
        <div className="progress mt-3">
          <div style={{ width: `${s.progressPct}%` }} />
        </div>
        {s.nextLesson && (
          <Link href={s.nextLesson.href} className="btn-primary mt-4 w-full">
            ▶ Continue — {s.nextLesson.unit} · {s.nextLesson.role}
          </Link>
        )}
        <div className="mt-5 space-y-4">
          {units.map((u) => {
            const done = u.lessons.filter((l) => l.completed).length;
            return (
              <div key={u.unit}>
                <p className="flex items-center justify-between font-bold">
                  <span>{done === u.lessons.length ? "✅" : done > 0 ? "▶️" : "⬜"} {u.unit}</span>
                  <span className="text-sm text-ink/50">{done}/{u.lessons.length}</span>
                </p>
                <ul className="mt-1 space-y-0.5 text-sm">
                  {u.lessons.map((l) => (
                    <li key={l.slug} className={l.completed ? "text-ink/80" : "text-ink/40"}>
                      {l.completed ? "✓" : "·"} {l.role}
                      {s.nextLesson?.slug === l.slug && <span className="chip ml-2 bg-brand px-2.5 py-1 text-xs font-bold text-white">next</span>}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="mt-5 text-sm text-ink/50">
          Can-do achieved: {s.canDosAchieved}/{s.canDos.length} · Cards {s.started}/{s.totalCards} started,
          {" "}{s.mastered} mastered, {s.due} due · Mistakes to repair: {s.mistakesOpen}
        </p>
      </div>
    );
  };

  return (
    <div className="py-12">
      <p className="eyebrow">📈 Saved on your account</p>
      <h1 className="display text-3xl font-extrabold sm:text-4xl">Your lessons progress</h1>
      <p className="mt-1 text-sm text-ink/50">
        Your saved progress — every login continues exactly here.
      </p>
      <div className="mx-auto mt-6 grid max-w-2xl gap-5">
        {chosen.map(panel)}
      </div>
    </div>
  );
}
