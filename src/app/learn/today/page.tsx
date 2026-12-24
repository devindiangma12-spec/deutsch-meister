"use client";
import { useCallback, useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import LangToggle from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";

function TodayInner() {
  const router = useRouter(); const params = useSearchParams();
  const { lang, setLang, single } = useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const [data, setData] = useState<any>(null);
  const [session, setSession] = useState(15);
  const load = useCallback(async () => {
    const r = await fetch(`/api/daily?lang=${lang}`);
    if (r.status === 401) { router.push("/login"); return; }
    setData(await r.json());
  }, [lang, router]);
  useEffect(() => { load(); }, [load]);
  if (!data) return <p className="py-16 text-center text-ink/50">Loading today…</p>;
  return (
    <div className="mx-auto max-w-3xl py-12">
      <p className="eyebrow">☀️ Your daily session</p>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-3xl font-extrabold sm:text-4xl">Today, step by step</h1>
        {!single && <LangToggle lang={lang} setLang={setLang} />}
      </div>
      <p className="mb-4 text-sm text-ink/50">Same serial order every day: revision → mistake repair → new lesson → input → speaking → wrap-up. Pick your session length:</p>
      <div className="mb-6 flex gap-2">{[5, 15, 30, 60].map((m) => (
        <button key={m} onClick={() => setSession(m)} className={`chip px-4 py-2.5 font-semibold ${session === m ? "bg-brand text-white" : "bg-ink/5"}`}>{m} min</button>))}
      </div>
      <div className="space-y-3">
        {data.flow.map((f: any) => (
          <Link key={f.step} href={f.href} className="card card-hover flex items-center justify-between !py-4">
            <span><span className="mr-3 font-extrabold text-brand">{f.step}</span>
            <span className="font-bold">{f.name}</span>
            <span className="block text-sm text-ink/50">{f.detail}</span></span>
            <span>{f.done ? "✅" : "→"}</span>
          </Link>))}
      </div>
      {data.mistakes?.length > 0 && (
        <div className="card mt-6"><h3 className="section-title mb-2">Mistake repair</h3>
          <ul className="space-y-1 text-sm">{data.mistakes.map((m: any) => (
            <li key={m.id}><b className="target">{m.prompt}</b> = <span className="target">{m.expected}</span></li>))}</ul>
          <p className="mt-2 text-xs text-ink/50">Say each one out loud correctly three times, then it returns in your flashcards.</p>
        </div>)}
      <div className="card mt-6"><h3 className="section-title mb-2">Can-do portfolio</h3>
        <ul className="space-y-1 text-sm">{data.canDos.map((c: any, i: number) => (
          <li key={i}>{c.achieved ? "✅" : "⬜"} <b>{c.unit}:</b> {c.canDo}</li>))}</ul>
      </div>
      <p className="mt-6 text-sm text-ink/50">{data.lessonsDone}/{data.lessonsTotal} lessons · {data.cardsStarted}/{data.cardsTotal} cards started · {session}-minute session selected</p>
    </div>
  );
}
export default function Page() { return <Suspense><TodayInner /></Suspense>; }
