"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Skeleton from "@/components/Skeleton";
import Icon from "@/components/Icon";
import { useRouter, useSearchParams } from "next/navigation";
import { MainLanguagePicker, GuestLanguageChip } from "@/components/LangToggle";
import Link from "next/link";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import { speakText } from "@/lib/tts";
import { SlowReplay } from "@/components/TtsSpeedToggle";

function Flashcards() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang, ready, needsPick, isGuest, pick, reopenPicker } = useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const [cards, setCards] = useState<any[]>([]);
  const [counts, setCounts] = useState<any>(null);
  const [loadCap, setLoadCap] = useState<any>(null);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [lockedMsg, setLockedMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/flashcards/due?lang=${lang}&limit=20`);
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json();
    setLockedMsg(d.locked ? d.message : null);
    setCards(d.cards ?? []); setCounts(d.counts); setLoadCap(d.loadCap); setI(0); setFlipped(false); setDone(0);
  }, [lang, router]);

  useEffect(() => { if (ready && !needsPick) load(); }, [load, ready, needsPick]);

  async function grade(g: number) {
    const card = cards[i];
    await fetch("/api/flashcards/review", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: card.slug ?? card.id, grade: g }),
    });
    setDone(done + 1);
    setFlipped(false);
    setI(i + 1);
  }

  function speak(text: string) {
    speakText(text, lang, { rate: 0.9 });
  }

  const card = cards[i];
  if (!ready) return <Skeleton variant="cards" label="Loading flashcards" />;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;
  return (
    <div className="mx-auto max-w-2xl py-12">
      <p className="eyebrow"><Icon name="cards" /> Spaced repetition · a little every day</p>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-[1.65rem] font-extrabold leading-tight sm:text-4xl">Flashcards</h1>
        {isGuest && <GuestLanguageChip lang={lang} onChange={reopenPicker} />}
      </div>
      {counts && (
        <p className="mb-6 text-sm text-ink/50">
          {counts.started} of {counts.total} unlocked cards started · {counts.mastered} mastered
          {counts.totalCards > counts.total && <> · <Icon name="lock" /> {counts.totalCards - counts.total} more unlock as you finish lessons</>}
          {loadCap && <> · New today {loadCap.newToday}/{loadCap.cap} ({loadCap.level} load cap — steady beats cramming)</>}
        </p>
      )}
      {lockedMsg ? (
        <div className="card text-center">
          <p className="display mb-2 text-2xl font-bold"><Icon name="lock" /> Finish your first lesson first</p>
          <p className="mb-5 text-ink/60">{lockedMsg}</p>
          <Link href={`/learn/lessons?lang=${lang}`} className="btn-primary inline-block"><Icon name="play" /> Go to my first lesson</Link>
        </div>
      ) : !card ? (
        <div className="card text-center">
          <p className="display mb-2 text-2xl font-bold">{done > 0 ? " Session complete!" : "Nothing due right now"}</p>
          <p className="mb-5 text-ink/60">
            {done > 0 ? `You reviewed ${done} card${done === 1 ? "" : "s"}. Come back when the next batch is due.` : "All caught up! Finish your next lesson to unlock new cards."}
          </p>
          <button className="btn-primary" onClick={load}>Load more cards</button>
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-ink/50">
            Card {i + 1} of {cards.length} · {card.kind === "new" ? " New" : " Review"} · {card.level} · {card.theme}
          </p>
          <button onClick={() => setFlipped(!flipped)}
            className="card card-hover flex min-h-64 w-full flex-col items-center justify-center gap-3 text-center">
            <span className="target display text-4xl font-extrabold">{card.word}</span>
            {flipped ? (
              <>
                <span className="gloss text-2xl font-semibold text-brand">{card.english}</span>
                {card.plural && (
                  <span className="text-lg font-semibold text-ink/70">
                    {card.plural === "—" ? "Plural: — (no plural, uncountable)" : <>Plural: <b className="target">{card.plural}</b></>}
                  </span>)}
                {card.example && <span className="target text-ink/60">{card.example}</span>}
                {card.spoken && card.spoken !== card.word && (
                  <span className="text-sm text-ink/70"><Icon name="chat" /> Natives say: <b className="target">{card.spoken}</b></span>)}
                <span className="text-xs text-ink/40">{card.register} · {card.examSafe ? "exam-safe " : "recognise it — not for exams"}</span>
              </>
            ) : (
              <span className="text-sm text-ink/40">Tap to reveal meaning</span>
            )}
          </button>
          <span className="mt-3 inline-flex items-center gap-2">
            <button className="btn-bleu" onClick={() => speak(card.word)}><Icon name="volume" /> Pronounce</button>
            <SlowReplay text={card.word} lang={lang} />
          </span>
          {flipped && (
            <div className="mt-5 grid grid-cols-4 gap-2">
              {[["Again", 0, "bg-red-100 text-red-800"], ["Hard", 1, "bg-amber-100 text-amber-800"],
                ["Good", 2, "bg-green-100 text-green-800"], ["Easy", 3, "bg-blue-100 text-blue-800"]].map(
                ([label, g, cls]: any) => (
                  <button key={label} onClick={() => grade(g)}
                    className={`rounded-2xl py-3.5 font-bold transition hover:brightness-95 ${cls}`}>{label}</button>
                ),
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<Skeleton variant="cards" />}><Flashcards /></Suspense>;
}
