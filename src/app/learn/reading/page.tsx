"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Skeleton from "@/components/Skeleton";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import { useRouter, useSearchParams } from "next/navigation";
import { MainLanguagePicker, GuestLanguageChip } from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import { LANG_LABEL } from "@/lib/choice";
import { speakText } from "@/lib/tts";
import { SlowReplay } from "@/components/TtsSpeedToggle";

type Tab = "joke" | "story" | "fact" | "news";
const TABS: [Tab, string][] = [
  ["joke", "Jokes"], ["story", "Stories"], ["fact", "Fun facts"], ["news", "World news"],
];

function speak(text: string, lang: string) {
  speakText(text, lang, { rate: 0.85 });
}

function ReadingInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang, ready, needsPick, isGuest, pick, reopenPicker } = useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const [tab, setTab] = useState<Tab>(params.get("tab") === "news" ? "news" : "joke");
  const [level, setLevel] = useState<string>("all");
  const [items, setItems] = useState<any[]>([]);
  const [news, setNews] = useState<any>(null);
  const [showEnglish, setShowEnglish] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    if (tab === "news") {
      const r = await fetch(`/api/news?lang=${lang}`);
      if (r.status === 401) { router.push("/login"); return; }
      setNews(await r.json());
    } else {
      // Page after page: first 10 fast, Show more loads the next chunk.
      const q = new URLSearchParams({ lang, type: tab, limit: "10", offset: "0" });
      if (level !== "all") q.set("level", level);
      const r = await fetch(`/api/reading?${q}`);
      if (r.status === 401) { router.push("/login"); return; }
      const d = await r.json();
      setItems(d.items ?? []);
      setTotal(d.total ?? (d.items ?? []).length);
    }
    setLoading(false);
  }, [lang, tab, level, router]);
  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    const q = new URLSearchParams({ lang, type: tab, limit: "10", offset: String(items.length) });
    if (level !== "all") q.set("level", level);
    const r = await fetch(`/api/reading?${q}`).catch(() => null);
    if (r?.ok) {
      const d = await r.json();
      setItems((prev) => [...prev, ...(d.items ?? [])]);
      setTotal(d.total ?? total);
    }
    setLoadingMore(false);
  }, [lang, tab, level, items.length, total]);
  useEffect(() => { if (ready && !needsPick) load(); }, [load, ready, needsPick]);

  if (!ready) return <Skeleton variant="reading" />;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;
  return (
    <div className="mx-auto max-w-3xl py-12">
      <p className="eyebrow"><Icon name="book" /> Fun reading · {LANG_LABEL[lang].name}</p>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-[1.65rem] font-extrabold leading-tight sm:text-4xl">Reading <Icon name={LANG_LABEL[lang].flag} /></h1>
        {isGuest && <GuestLanguageChip lang={lang} onChange={reopenPicker} />}
      </div>
      <div className="mb-4 flex flex-col gap-3">
        <div className="tab-track" role="tablist">
          <span className="tab-pill" style={{ transform: `translateX(${Math.max(0, TABS.findIndex(([t]) => t === tab)) * 100}%)`, width: `calc((100% - 8px) / ${TABS.length})` }} />
          {TABS.map(([t, label]) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`tab-btn ${tab === t ? "text-white" : "text-ink/60"}`}>
              {label}
            </button>
          ))}
        </div>
        {tab !== "news" && (
          <div className="chip-scroll flex max-w-full gap-2 overflow-x-auto px-0.5 py-1">
            {["all", "Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"].map((l) => (
              <button key={l} onClick={() => setLevel(l)}
                className={`chip shrink-0 whitespace-nowrap px-3.5 py-2.5 text-sm font-semibold ${level === l ? "bg-ink text-white" : "bg-ink/5"}`}>
                {l === "all" ? "All levels" : l}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? <Skeleton variant="lines" lines={4} label="Loading reading" />
      : tab === "news" ? (
        <div className="space-y-4">
          <div className={`rounded-2xl px-5 py-4 text-sm ${news?.live ? "bg-green-50 text-green-900" : "bg-amber-50 text-amber-900"}`}>
            <p className="font-bold">
              {news?.live ? ` Live world trending news — ${news.source}` : " Starter headlines (live feed unreachable right now)"}
            </p>
            {news?.fetchedAt && <p className="mt-1 text-xs opacity-70">Updated {new Date(news.fetchedAt).toLocaleString()} · refreshes hourly</p>}
          </div>
          {(news?.items ?? []).map((n: any, i: number) => (
            <article key={i} className="card card-hover">
              <h3 className="target text-lg font-bold">
                {n.title}
                <button aria-label="Listen" className="ml-2 text-brand" onClick={() => speak(n.title, lang)}><Icon name="volume" /> </button><SlowReplay text={n.title} lang={lang} className="ml-1 !h-9 !w-9 align-middle text-base" />
              </h3>
              {n.publishedAt && <p className="mt-1 text-xs text-ink/50">{new Date(n.publishedAt).toLocaleString()}</p>}
              {n.summary && <p className="target mt-2 text-ink/80">{n.summary}</p>}
              {n.englishGloss && <p className="gloss mt-2"><Icon name="globe" /> {n.englishGloss}</p>}
              {n.gloss?.length > 0 && (
                <p className="mt-3 flex flex-wrap gap-2 text-xs">
                  {n.gloss.map((g: any, j: number) => (
                    <span key={j} className="chip bg-paper px-2.5 py-1"><b className="target">{g.word}</b> = <span className="gloss">{g.english}</span></span>
                  ))}
                </p>
              )}
              {n.link && (
                <a href={n.link} target="_blank" rel="noreferrer" className="mt-3 inline-block font-semibold text-brand">
                  Read the original
                </a>
              )}
            </article>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon="book" title="Nothing at this level yet" actionLabel="Show all levels" onAction={() => setLevel("all")} />
      ) : (
        <div className="space-y-4">
          {items.map((it) => (
            <article key={it.id} className="card card-hover">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="target text-lg font-bold">{it.title}</h3>
                <span className="chip bg-ink/5 px-2.5 py-1 text-xs font-bold">{it.level}</span>
              </div>
              <p className="target text-ink/85">
                {it.text}
                <button aria-label="Listen" className="ml-2 text-brand" onClick={() => speak(it.text, lang)}><Icon name="volume" /> </button><SlowReplay text={it.text} lang={lang} className="ml-1 !h-9 !w-9 align-middle text-base" />
              </p>
              {it.gloss?.length > 0 && (
                <p className="mt-3 flex flex-wrap gap-2 text-xs">
                  {it.gloss.map((g: any, j: number) => (
                    <span key={j} className="chip bg-paper px-2.5 py-1"><b className="target">{g.word}</b> = <span className="gloss">{g.english}</span></span>
                  ))}
                </p>
              )}
              <button className="mt-3 text-sm font-semibold text-brand"
                onClick={() => setShowEnglish((s) => ({ ...s, [it.id]: !s[it.id] }))}>
                {showEnglish[it.id] ? "Hide English" : "Show English help"}
              </button>
              {showEnglish[it.id] && <p className="gloss mt-2 rounded-xl bg-paper px-4 py-3 text-sm">{it.english}</p>}
            </article>
          ))}
          {items.length < total && (
            <button onClick={loadMore} disabled={loadingMore}
              className="btn-ghost min-h-[52px] w-full px-5 py-3 font-bold">
              {loadingMore ? "Loading…" : `Show more (${items.length} of ${total})`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Skeleton variant="reading" />}><ReadingInner /></Suspense>; }
