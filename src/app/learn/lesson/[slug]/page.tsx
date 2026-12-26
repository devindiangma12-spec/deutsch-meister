"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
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
  const [lessons, setLessons] = useState<any[] | null>(null);
  const [activity, setActivity] = useState<any>(null);
  const [cleared, setCleared] = useState(false);
  const [nextSlug, setNextSlug] = useState<string | null>(null);
  const [needLogin, setNeedLogin] = useState(false);
  const [gateMsg, setGateMsg] = useState("");

  const load = useCallback(async () => {
    const d = await (await fetch(`/api/lessons?lang=${slugLang}`)).json();
    setLessons(d.lessons ?? []);
    const a = await (await fetch(`/api/activities?lang=${slugLang}&lesson=${encodeURIComponent(slug)}`)).json().catch(() => ({}));
    setActivity(a.activity ?? null);
  }, [slug, slugLang]);
  useEffect(() => { if (ready && !needsPick) load(); }, [load, ready, needsPick]);

  if (!ready) return <p className="py-16 text-center text-ink/50">Loading your lesson… <Icon name="fox" /> </p>;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;

  const backHref = `/learn/lessons?lang=${slugLang}#lesson-${slug}`;
  const backBtn = (
    <Link href={backHref} className="btn-ghost min-h-[52px] px-5 py-2.5 text-base">
      ← Back to my path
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
  if (!lessons) return <p className="py-16 text-center text-ink/50">Loading your lesson… <Icon name="fox" /> </p>;

  const idx = lessons.findIndex((l) => l.slug === slug);
  if (idx < 0) {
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
  const lesson = lessons[idx];
  const prev = idx > 0 ? lessons[idx - 1] : null;
  const locked = !lesson.completed && !!prev && !prev.completed && !cleared;
  const following = idx + 1 < lessons.length ? lessons[idx + 1] : null;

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
    if (!r.ok) { setGateMsg(d.error ?? "Not cleared yet — finish the game with every question right."); return; }
    setCleared(true);
    setNextSlug(d.nextLesson ?? following?.slug ?? null);
    load();
  }

  if (locked) {
    return (
      <div className="mx-auto max-w-2xl py-12">
        {backBtn}
        <div className="card mt-5 text-center">
          <div className="mb-2 flex justify-center">
            <Mascot size={110} lang={slugLang} mood="encourage" message="One step at a time! " />
          </div>
          <p className="display mb-2 text-3xl font-extrabold"><Icon name="lock" /> This lesson is locked</p>
          <p className="mb-2 text-lg font-semibold text-ink/60">
            {lesson.unit} · {lesson.role}
          </p>
          <p className="mx-auto mb-6 max-w-md text-ink/60">
            Clear the lesson before it first — finish its game with every
            question right (wrong answers get retried). Then this circle
            unlocks. No skipping, step by step! <Icon name="fox" /> 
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
    <div className="mx-auto max-w-3xl py-8 sm:py-12">
      {cleared && !lesson.completed && <Confetti />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {backBtn}
        <span className="chip bg-ink/5 px-3.5 py-2 text-sm font-bold">
          {lesson.level} · {lesson.unit}
        </span>
      </div>
      <p className="eyebrow mt-6"><Icon name="map" /> Lesson {idx + 1} of {lessons.length}</p>
      <h1 className="display mt-2 text-[1.65rem] font-extrabold leading-tight sm:text-4xl">{lesson.role}</h1>
      <p className="mt-1 text-lg font-semibold text-ink/55">{lesson.title}</p>
      {(cleared || lesson.completed) && (
        <p className="mt-4 rounded-3xl bg-emerald-50 px-5 py-3.5 text-lg font-bold text-emerald-900">
          <Icon name="check" /> Cleared! {following ? "The next circle is unlocked." : "That was the last published lesson — great job! "}
        </p>
      )}
      {gateMsg && (
        <p className="mt-4 rounded-3xl bg-red-50 px-5 py-3.5 text-lg font-bold text-red-800">{gateMsg}</p>
      )}
      {needLogin && (
        <p className="mt-4 rounded-3xl bg-amber-50 px-5 py-3.5 text-lg font-bold text-amber-900">
          <Icon name="party" /> You cleared the game! <Link href="/login" className="underline">Log in</Link> to
          save it and unlock the next lesson.
        </p>
      )}

      <div className="card mt-6">
        <LessonView lesson={lesson} lang={slugLang} activity={activity}
          cleared={cleared} onCleared={onCleared} />
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {backBtn}
        {(cleared || lesson.completed) && following && (
          <Link href={`/learn/lesson/${encodeURIComponent(nextSlug ?? following.slug)}`}
            className="btn-primary min-h-[60px] flex-1 px-8 py-3 text-center text-xl">
            Next lesson <Icon name="play" /> {following.role}
          </Link>
        )}
        {!cleared && !lesson.completed && following && (
          <span className="inline-flex min-h-[60px] flex-1 items-center justify-center rounded-full bg-ink/5 px-6 text-center font-bold text-ink/45">
            <Icon name="lock" /> Next lesson unlocks when you clear this one
          </span>
        )}
      </div>
    </div>
  );
}
export default function Page() { return <Suspense><LessonInner /></Suspense>; }
