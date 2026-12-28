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
  const [gateCompleted, setGateCompleted] = useState<boolean | null>(null);
  const [cleared, setCleared] = useState(false);

  const load = useCallback(async () => {
    // Only this bonus game (+ its gate state), not all activities/lessons.
    const a = await fetch(`/api/activities?lang=${actLang}&activity=${encodeURIComponent(id)}`)
      .then((r) => r.json()).catch(() => ({}));
    setActivity(a.activity ?? null);
    setGateCompleted(!!a.gateCompleted);
  }, [id, actLang]);
  useEffect(() => { if (ready && !needsPick) load(); }, [load, ready, needsPick]);

  if (!ready) return <Skeleton variant="activity" label="Loading your game" />;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;
  const backBtn = (
    <Link href={`/learn/lessons?lang=${actLang}`} className="btn-ghost min-h-[52px] px-5 py-2.5 text-base">
      <span className="whitespace-nowrap">← Back<span className="hidden sm:inline"> to my path</span></span>
    </Link>
  );
  if (lang !== actLang) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        <div className="card">
          <p className="display mb-2 text-2xl font-extrabold"><Icon name="fox" /> One main language</p>
          <p className="mb-5 text-ink/60">Menu → Settings → Learning</p>
          {backBtn}
        </div>
      </div>
    );
  }
  if (!activity) return <Skeleton variant="activity" label="Loading your game" />;

  const locked = !activity.completed && !cleared && !gateCompleted;

  return (
    <div className="mx-auto max-w-2xl py-8 sm:py-12">
      {backBtn}
      <p className="eyebrow mt-6"><Icon name="game" /> Fun activity · +10 XP</p>
      <h1 className="display mt-2 text-[1.65rem] font-extrabold leading-tight sm:text-4xl"><Icon name={activity.icon} /> {activity.title}</h1>
      {locked ? (
        <div className="card mt-6 text-center">
          <div className="mb-2 flex justify-center">
            <Mascot size={104} lang={actLang} mood="encourage" message="Locked" />
          </div>
          <p className="display mb-2 text-2xl font-extrabold"><Icon name="lock" /> This game is locked</p>
          {activity.lessonSlug && (
            <Link href={`/learn/lesson/${encodeURIComponent(activity.lessonSlug)}`}
              className="btn-primary inline-block min-h-[60px] px-8 py-3 text-xl">
              <Icon name="play" /> Go to my lesson
            </Link>
          )}
        </div>
      ) : activity.completed && !cleared ? (
        <div className="card mt-6 text-center">
          <div className="mb-2 flex justify-center">
            <Mascot size={104} lang={actLang} mood="celebrate" message="Completed" />
          </div>
          <p className="display mb-2 text-2xl font-extrabold"><Icon name="check" /> Game completed</p>
          <p className="mb-5 text-lg font-semibold text-ink/60">Done — keep moving forward on your path!</p>
          <Link href={`/learn/lessons?lang=${actLang}`}
            className="btn-primary inline-block min-h-[60px] px-8 py-3 text-xl">
            <Icon name="play" /> Go to my path
          </Link>
        </div>
      ) : (
        <div className="card mt-6">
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
export default function Page() { return <Suspense fallback={<Skeleton variant="activity" />}><ActivityInner /></Suspense>; }
