"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Skeleton from "@/components/Skeleton";
import Icon from "@/components/Icon";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { MainLanguagePicker, type Lang } from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import LessonView from "@/components/LessonView";
import Mascot, { Confetti } from "@/components/Mascot";

/**
 * A lesson on its OWN page (Dev, 2026-12-25): tapping a circle on the
 * ramp navigates here — full lesson line by line (Look → Listen → Say
 * it → Play) with its 24-question activity inside this page.
 * PASS GATE: next lesson stays locked until this lesson's game is
 * cleared with every question correct (wrong answers retried). Locked
 * lessons show a locked screen — no peeking, no skipping. Back returns
 * to the ramp at this circle.
 */
function LessonInner() {
  const params = useParams();
  const router = useRouter();
  const slug = decodeURIComponent(String(params.slug ?? ""));
  const slugLang: Lang = slug.startsWith("fr:") ? "fr" : "de";
  const { lang, ready, needsPick, isGuest, pick } = useLanguageChoice(slugLang);
  const [data, setData] = useState<any>(null);
  const [activity, setActivity] = useState<any>(null);
  const [cleared, setCleared] = useState(false);
  const [nextSlug, setNextSlug] = useState<string | null>(null);
  const [needLogin, setNeedLogin] = useState(false);
  const [gateMsg, setGateMsg] = useState("");

  const load = useCallback(async () => {
    // Sequential: this lesson's content first (page shows), its game after.
    const d = await fetch(`/api/lessons?lang=${slugLang}&slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json()).catch(() => ({}));
    setData(d.lesson ? d : { lesson: null });
    fetch(`/api/activities?lang=${slugLang}&lesson=${encodeURIComponent(slug)}`)
      .then((r) => r.json()).then((a) => setActivity(a.activity ?? null)).catch(() => {});
  }, [slug, slugLang]);
  useEffect(() => { if (ready && !needsPick) load(); }, [load, ready, needsPick]);

  if (!ready) return <Skeleton variant="lesson" label="Loading your lesson" />;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;

  const backHref = `/learn/lessons?lang=${slugLang}#lesson-${slug}`;
  const backBtn = (
    <Link href={backHref} className="btn-ghost min-h-[44px] px-3.5 py-2 text-sm sm:min-h-[52px] sm:px-5 sm:py-2.5 sm:text-base">
      <span className="whitespace-nowrap">← Back<span className="hidden sm:inline"> to my path</span></span>
    </Link>
  );

  // One main language: a lesson from the other language is not opened
  // side-by-side — switch in Settings → Learning (guest: Change chip).
  if (lang !== slugLang) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        <div className="card">
          <p className="display mb-2 text-2xl font-extrabold"><Icon name="fox" /> One main language</p>
          <p className="mb-5 text-ink/60">
            This lesson is in {slugLang === "de" ? " German" : " French"}, but your main
            language is {lang === "de" ? " German" : " French"}. Switch in
            Menu → Settings → Learning if you want to change.
          </p>
          {backBtn}
        </div>
      </div>
    );
  }
  if (!data) return <Skeleton variant="lesson" label="Loading your lesson" />;

  const idx = data.index ?? -1;
  if (!data.lesson || idx < 0) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        <div className="card">
          <p className="display mb-2 text-2xl font-extrabold">Lesson not found <Icon name="fox" /> </p>
          <p className="mb-5 text-ink/60">This circle is not on your path.</p>
          {backBtn}
        </div>
      </div>
    );
  }
  const lesson = data.lesson;
  const prev = data.prev ?? null;
  const locked = !lesson.completed && !!prev && !prev.completed && !cleared;
  const following = data.following ?? null;

  async function onCleared() {
    // ActivityGame already recorded the cleared game (+10 XP) with the
    // pass-gate score; now clear the lesson itself (+20 XP), which
    // unlocks the next circle. Server re-checks order + game cleared.
    const r = await fetch("/api/lessons", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    });
    if (r.status === 401) { setNeedLogin(true); setCleared(true); return; }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setGateMsg(d.error ?? "Not cleared yet."); return; }
    setCleared(true);
    setNextSlug(d.nextLesson ?? following?.slug ?? null);
    load();
  }

  // Completed lesson can never be repeated (Dev, 2026-12-28): tapping a
  // done circle shows Completed and sends the learner forward to the
  // next lesson. Review/mistake-review stays separate and keeps working.
  if (lesson.completed && !cleared) {
    const goSlug = data.nextLesson ?? following?.slug ?? null;
    return (
      <div className="mx-auto max-w-2xl py-12">
        {backBtn}
        <div className="card mt-5 text-center">
          <div className="mb-2 flex justify-center">
            <Mascot size={110} lang={slugLang} mood="celebrate" message="Completed" />
          </div>
          <p className="display mb-2 text-3xl font-extrabold"><Icon name="check" /> Lesson completed</p>
          <p className="mb-5 text-lg font-semibold text-ink/60">
            {lesson.unit} · {lesson.role} — done. Keep moving forward!
          </p>
          {goSlug ? (
            <Link href={`/learn/lesson/${encodeURIComponent(goSlug)}`}
              className="btn-primary inline-block min-h-[60px] px-8 py-3 text-xl">
              <Icon name="play" /> Go to my next lesson
            </Link>
          ) : (
            <p className="text-lg font-bold text-emerald-800">Whole path completed. Amazing!</p>
          )}
        </div>
      </div>
    );
  }

  if (locked) {
    return (
      <div className="mx-auto max-w-2xl py-12">
        {backBtn}
        <div className="card mt-5 text-center">
          <div className="mb-2 flex justify-center">
            <Mascot size={110} lang={slugLang} mood="encourage" message="Locked" />
          </div>
          <p className="display mb-2 text-3xl font-extrabold"><Icon name="lock" /> This lesson is locked</p>
          <p className="mb-2 text-lg font-semibold text-ink/60">
            {lesson.unit} · {lesson.role}
          </p>
          {prev && (
            <Link href={`/learn/lesson/${encodeURIComponent(prev.slug)}`}
              className="btn-primary inline-block min-h-[60px] px-8 py-3 text-xl">
              <Icon name="play" /> Go to my current lesson
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl py-4 sm:py-12">
      {cleared && !lesson.completed && <Confetti />}
      <div className="flex flex-nowrap items-center justify-between gap-2 sm:flex-wrap sm:gap-3">
        {backBtn}
        <span className="chip min-w-0 bg-ink/5 px-3 py-1.5 text-xs font-bold sm:px-3.5 sm:py-2 sm:text-sm"><span className="truncate">
          {lesson.level} · {lesson.unit}</span>
        </span>
      </div>
      <p className="eyebrow mt-4 sm:mt-6"><Icon name="map" /> Lesson {idx + 1} of {data.total}</p>
      <h1 className="display mt-1.5 text-2xl font-extrabold leading-tight sm:mt-2 sm:text-4xl">{lesson.role}</h1>
      <p className="mt-0.5 text-[15px] font-semibold text-ink/55 sm:mt-1 sm:text-lg">{lesson.title}</p>
      {(cleared || lesson.completed) && (
        <p className="mt-3 rounded-2xl bg-emerald-50 px-4 py-2.5 text-[15px] sm:mt-4 sm:rounded-3xl sm:px-5 sm:py-3.5 sm:text-lg font-bold text-emerald-900">
          <Icon name="check" /> Cleared!{following ? "" : " Great job!"}
        </p>
      )}
      {gateMsg && (
        <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2.5 text-[15px] sm:mt-4 sm:rounded-3xl sm:px-5 sm:py-3.5 sm:text-lg font-bold text-red-800">{gateMsg}</p>
      )}
      {needLogin && (
        <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-2.5 text-[15px] sm:mt-4 sm:rounded-3xl sm:px-5 sm:py-3.5 sm:text-lg font-bold text-amber-900">
          <Icon name="party" /> Cleared! <Link href="/login" className="underline">Log in</Link> to save it.
        </p>
      )}

      <div className="card mt-4 sm:mt-6">
        <LessonView lesson={lesson} lang={slugLang} activity={activity}
          cleared={cleared} onCleared={onCleared} />
      </div>

      <div className="mt-4 flex flex-nowrap items-stretch gap-2 sm:mt-6 sm:flex-wrap sm:gap-3">
        {backBtn}
        {(cleared || lesson.completed) && following && (
          <Link href={`/learn/lesson/${encodeURIComponent(nextSlug ?? following.slug)}`}
            className="btn-primary min-h-[52px] min-w-0 flex-1 px-4 py-2.5 text-center text-base sm:min-h-[60px] sm:px-8 sm:py-3 sm:text-xl">
            Next lesson <Icon name="play" /> {following.role}
          </Link>
        )}
        {!cleared && !lesson.completed && following && (
          <span className="inline-flex min-h-[52px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink/5 px-3 text-center text-sm font-bold text-ink/45 sm:min-h-[60px] sm:px-6 sm:text-base">
            <Icon name="lock" /> <span>Locked</span>
          </span>
        )}
      </div>
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Skeleton variant="lesson" />}><LessonInner /></Suspense>; }
