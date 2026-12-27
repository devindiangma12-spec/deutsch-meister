"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Skeleton from "@/components/Skeleton";
import Icon from "@/components/Icon";
import Link from "next/link";
import { useParams } from "next/navigation";
import { MainLanguagePicker, type Lang } from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import ActivityGame from "@/components/ActivityGame";
import Mascot from "@/components/Mascot";

/**
 * A bonus fun activity on its OWN page (Dev, 2026-12-25) — tapping its
 * circle on the ramp navigates here. Same pass gate as lessons: every
 * question must end correct (wrong = retry), and it unlocks only after
 * the lesson it sits behind is cleared.
 */
function ActivityInner() {
  const params = useParams();
  const id = decodeURIComponent(String(params.id ?? ""));
  const actLang: Lang = id.startsWith("fr:") ? "fr" : "de";
  const { lang, ready, needsPick, isGuest, pick } = useLanguageChoice(actLang);
  const [activity, setActivity] = useState<any>(null);
  const [lessons, setLessons] = useState<any[] | null>(null);
  const [cleared, setCleared] = useState(false);

  const load = useCallback(async () => {
    const [a, d] = await Promise.all([
      fetch(`/api/activities?lang=${actLang}`).then((r) => r.json()).catch(() => ({})),
      fetch(`/api/lessons?lang=${actLang}`).then((r) => r.json()).catch(() => ({})),
    ]);
    setActivity((a.activities ?? []).find((x: any) => x.id === id) ?? null);
    setLessons(d.lessons ?? []);
  }, [id, actLang]);
  useEffect(() => { if (ready && !needsPick) load(); }, [load, ready, needsPick]);

  if (!ready) return <Skeleton variant="game" label="Loading your game" />;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;
  const backBtn = (
    <Link href={`/learn/lessons?lang=${actLang}`} className="btn-ghost min-h-[52px] px-5 py-2.5 text-base">
      <span className="whitespace-nowrap">← Back<span className="hidden sm:inline"> to my path</span></span>
    </Link>
  );
  if (lang !== actLang || !lessons) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        <div className="card">
          <p className="display mb-2 text-2xl font-extrabold"><Icon name="fox" /> One main language</p>
          <p className="mb-5 text-ink/60">This game is in your other language. Switch in Menu → Settings → Learning.</p>
          {backBtn}
        </div>
      </div>
    );
  }
  if (!activity) return <Skeleton variant="game" label="Loading your game" />;

  const m = id.match(/:act:(-?\d+):(\d+)$/);
  const unitIdx = m ? Number(m[1]) : 0;
  const slot = m ? Number(m[2]) : 0;
  const gateLesson = unitIdx < 0
    ? lessons[slot === 0 ? 2 : 5]
    : lessons.find((l: any) => l.slug === `${actLang}:u${unitIdx + 1}:l${slot === 0 ? 3 : 6}`);
  const locked = !activity.completed && !cleared && !(gateLesson?.completed);

  return (
    <div className="mx-auto max-w-2xl py-8 sm:py-12">
      {backBtn}
      <p className="eyebrow mt-6"><Icon name="game" /> Fun activity · +10 XP</p>
      <h1 className="display mt-2 text-[1.65rem] font-extrabold leading-tight sm:text-4xl"><Icon name={activity.icon} /> {activity.title}</h1>
      {locked ? (
        <div className="card mt-6 text-center">
          <div className="mb-2 flex justify-center">
            <Mascot size={104} lang={actLang} mood="encourage" message="Clear the lesson first! " />
          </div>
          <p className="display mb-2 text-2xl font-extrabold"><Icon name="lock" /> This game is locked</p>
          <p className="mx-auto mb-6 max-w-md text-ink/60">
            Clear the lesson before it first — every question right, wrong
            answers retried. Then this game unlocks.
          </p>
          {gateLesson && (
            <Link href={`/learn/lesson/${encodeURIComponent(gateLesson.slug)}`}
              className="btn-primary inline-block min-h-[60px] px-8 py-3 text-xl">
              <Icon name="play" /> Go to my lesson
            </Link>
          )}
        </div>
      ) : (
        <div className="card mt-6">
          <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 font-bold text-amber-900">
            <Icon name="lock" /> Pass rule: right answers move on by themselves. Wrong? Try again, or skip — Pip asks it again in another lesson.
          </p>
          <ActivityGame activity={activity} lang={actLang}
            onDone={() => { setCleared(true); load(); }} />
          {cleared && (
            <Link href={`/learn/lessons?lang=${actLang}`}
              className="btn-primary mt-5 block min-h-[60px] px-8 py-3 text-center text-xl">
              <span className="whitespace-nowrap">Back<span className="hidden sm:inline"> to my path</span></span> <Icon name="play" /> 
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Skeleton variant="game" />}><ActivityInner /></Suspense>; }
