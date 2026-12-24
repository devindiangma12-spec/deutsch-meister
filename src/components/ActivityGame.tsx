"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Mascot, { Confetti, type MascotMood } from "@/components/Mascot";
import type { Activity, Round } from "@/lib/activities";

/**
 * Fun activity player (Dev, 2026-12-25): matching pairs, tap-the-article
 * race, listen & choose, sentence builder, odd-one-out, dialogue
 * completion, memory flip, speed round, word building, picture choice.
 * Instant feedback, Pip reactions, trick/loophole tip up front, +10 XP
 * on completion (saved via POST /api/lessons with the activity id).
 */
export default function ActivityGame({
  activity, lang, onDone,
}: {
  activity: Activity & { completed?: boolean };
  lang: "de" | "fr";
  onDone: (id: string) => void;
}) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const round: Round | undefined = activity.rounds[roundIdx];
  const total = activity.rounds.length;
  const isSpeed = activity.type === "speed-round" || activity.type === "article-race";

  useEffect(() => {
    if (!isSpeed || finished) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isSpeed, finished]);

  function speak(text?: string) {
    if (!text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "de" ? "de-DE" : "fr-FR";
    u.rate = 0.85;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }
  function advance(ok: boolean, why?: string) {
    if (ok) setScore((s) => s + 1);
    setFeedback({
      ok,
      text: ok
        ? "✅ Great job!"
        : `💡 No problem! ${why ?? ""}`,
    });
    setTimeout(async () => {
      setFeedback(null);
      if (roundIdx + 1 >= total) {
        setFinished(true);
        if (!activity.completed) {
          await fetch("/api/lessons", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug: activity.id }),
          }).catch(() => {});
          onDone(activity.id);
        }
      } else setRoundIdx(roundIdx + 1);
    }, ok ? 750 : 1900);
  }

  const mood: MascotMood = finished ? "celebrate" : feedback ? (feedback.ok ? "happy" : "encourage") : "idle";

  return (
    <div className="relative">
      {finished && <Confetti />}
      <div className="mb-3 flex items-start gap-3">
        <Mascot size={76} lang={lang} mood={mood}
          message={finished ? "Great job! +10 XP 🎉" : undefined} />
        <div className="min-w-0 flex-1">
          <p className="section-title">{activity.icon} {activity.title} <span className="chip ml-1 bg-brand/10 px-2.5 py-1 text-xs font-bold text-brand">+10 XP</span></p>
          <p className="mt-1 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">🪤 {activity.trick}</p>
          <div className="progress mt-2"><div style={{ width: `${Math.round(((finished ? total : roundIdx) / total) * 100)}%` }} /></div>
          <p className="mt-1 text-xs font-bold text-ink/45">
            {finished ? `${score}/${total}` : `${roundIdx + 1}/${total} · ⭐ ${score}`}
            {isSpeed && !finished ? ` · ⏱️ ${seconds}s` : ""}
          </p>
        </div>
      </div>

      {finished ? (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-center font-bold text-emerald-900">
          🎉 Activity complete! {score}/{total}
          {isSpeed ? ` · ⏱️ ${seconds}s` : ""} · +10 XP
        </p>
      ) : round ? (
        <RoundPlayer key={roundIdx} round={round} lang={lang} speak={speak} advance={advance} locked={!!feedback} />
      ) : null}
      {feedback && (
        <p className={`mt-3 rounded-xl px-4 py-2.5 text-sm font-bold ${feedback.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`} role="status">
          {feedback.text}
        </p>
      )}
    </div>
  );
}

function RoundPlayer({ round, lang, speak, advance, locked }: {
  round: Round; lang: "de" | "fr"; speak: (t?: string) => void;
  advance: (ok: boolean, why?: string) => void; locked: boolean;
}) {
  if (round.kind === "choice") return <ChoiceRound round={round} speak={speak} advance={advance} locked={locked} />;
  if (round.kind === "match") return <MatchRound round={round} advance={advance} />;
  if (round.kind === "flip") return <FlipRound round={round} advance={advance} />;
  if (round.kind === "speak") return <SpeakRound round={round} lang={lang} speak={speak} advance={advance} locked={locked} />;
  if (round.kind === "type") return <TypeRound round={round} advance={advance} locked={locked} />;
  return <OrderRound round={round} lang={lang} advance={advance} locked={locked} />;
}

function ChoiceRound({ round, speak, advance, locked }: any) {
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => { if (round.speak && round.prompt.includes("🎧")) speak(round.speak); /* eslint-disable-next-line */ }, []);
  return (
    <div>
      <p className="mb-3 text-lg font-bold">
        {round.prompt}
        {round.speak && <button aria-label="Listen" className="ml-2 text-brand" onClick={() => speak(round.speak)}>🔊</button>}
      </p>
      <div className="flex flex-wrap gap-2">
        {round.options.map((o: string) => (
          <button key={o} disabled={locked || !!picked}
            onClick={() => { setPicked(o); advance(o === round.answer, round.why ?? `→ ${round.answer}`); }}
            className={`target rounded-2xl px-5 py-3.5 font-bold transition ${
              picked === o ? (o === round.answer ? "bg-green-500 text-white" : "bg-red-500 text-white")
              : picked && o === round.answer ? "bg-green-100 text-green-900" : "bg-ink/5 hover:bg-ink/10"}`}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function MatchRound({ round, advance }: any) {
  const left = useMemo(() => round.pairs.map((p: any) => p[0]), [round]);
  const right = useMemo(() => [...round.pairs.map((p: any) => p[1])].sort(() => 0.5 - Math.random()), [round]);
  const [sel, setSel] = useState<string | null>(null);
  const [donePairs, setDonePairs] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string | null>(null);
  const mistakes = useRef(0);
  function tapRight(r: string) {
    if (!sel || donePairs.has(r)) return;
    const pair = round.pairs.find((p: any) => p[0] === sel);
    if (pair && pair[1] === r) {
      const next = new Set(donePairs); next.add(r); setDonePairs(next); setSel(null);
      if (next.size === round.pairs.length) advance(mistakes.current <= 2, `${round.pairs.length} pairs!`);
    } else {
      mistakes.current += 1; setWrong(r);
      setTimeout(() => setWrong(null), 600);
    }
  }
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-2">
        {left.map((l: string) => {
          const isDone = round.pairs.some((p: any) => p[0] === l && donePairs.has(p[1]));
          return (
            <button key={l} disabled={isDone} onClick={() => setSel(l)}
              className={`target block w-full rounded-2xl px-4 py-3.5 text-left font-bold transition ${
                isDone ? "bg-green-100 text-green-800 opacity-60" : sel === l ? "bg-brand text-white" : "bg-ink/5 hover:bg-ink/10"}`}>
              {l} {isDone ? "✅" : ""}
            </button>
          );
        })}
      </div>
      <div className="space-y-2">
        {right.map((r: string) => (
          <button key={r} disabled={donePairs.has(r)} onClick={() => tapRight(r)}
            className={`target block w-full rounded-2xl px-4 py-3.5 text-left font-bold transition ${
              donePairs.has(r) ? "bg-green-100 text-green-800 opacity-60"
              : wrong === r ? "bg-red-500 text-white" : "bg-bleu/10 hover:bg-bleu/20"}`}>
            {r} {donePairs.has(r) ? "✅" : ""}
          </button>
        ))}
      </div>
    </div>
  );
}

function FlipRound({ round, advance }: any) {
  const cards = useMemo(() => {
    const all = round.pairs.flatMap((p: any, i: number) => [
      { id: `a${i}`, text: p[0], pair: i }, { id: `b${i}`, text: p[1], pair: i },
    ]);
    return all.sort(() => 0.5 - Math.random());
  }, [round]);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const mistakes = useRef(0);
  function tap(card: any) {
    if (open.includes(card.id) || matched.has(card.pair) || open.length >= 2) return;
    const next = [...open, card.id];
    setOpen(next);
    if (next.length === 2) {
      const [a, b] = next.map((id) => cards.find((c: any) => c.id === id));
      if (a.pair === b.pair) {
        const m = new Set(matched); m.add(a.pair); setMatched(m); setOpen([]);
        if (m.size === round.pairs.length) advance(mistakes.current <= 3, `${round.pairs.length} pairs!`);
      } else {
        mistakes.current += 1;
        setTimeout(() => setOpen([]), 850);
      }
    }
  }
  return (
    <div className="grid grid-cols-4 gap-2">
      {cards.map((c: any) => {
        const faceUp = open.includes(c.id) || matched.has(c.pair);
        return (
          <button key={c.id} onClick={() => tap(c)}
            className={`min-h-[64px] rounded-2xl px-1.5 py-2 text-sm font-bold transition ${
              matched.has(c.pair) ? "bg-green-100 text-green-800"
              : faceUp ? "bg-brand text-white" : "bg-gradient-to-br from-brand/80 to-bleu/80 text-white hover:brightness-110"}`}>
            {faceUp ? c.text : "🦊"}
          </button>
        );
      })}
    </div>
  );
}

function OrderRound({ round, lang, advance, locked }: any) {
  const [built, setBuilt] = useState<number[]>([]);
  const used = new Set(built);
  const joiner = round.words.every((w: string) => w.length === 1) ? "" : " ";
  const current = built.map((i) => round.words[i]).join(joiner);
  const complete = built.length === round.words.length;
  return (
    <div>
      <p className="mb-3 text-lg font-bold">{round.prompt}</p>
      <div className="mb-3 flex min-h-[52px] flex-wrap items-center gap-1.5 rounded-2xl bg-paper px-3 py-2">
        {built.length === 0 && <span className="text-sm text-ink/40">Tap the words…</span>}
        {built.map((wi, pos) => (
          <button key={pos} onClick={() => setBuilt(built.filter((_, p) => p !== pos))}
            className="target rounded-xl bg-brand px-3.5 py-2.5 font-bold text-white">{round.words[wi]}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {round.words.map((w: string, i: number) => (
          <button key={i} disabled={used.has(i) || locked} onClick={() => setBuilt([...built, i])}
            className={`target rounded-xl px-3.5 py-2.5 font-bold transition ${used.has(i) ? "bg-ink/5 opacity-30" : "bg-ink/5 hover:bg-ink/10"}`}>
            {w}
          </button>
        ))}
      </div>
      {complete && !locked && (
        <button className="btn-primary mt-3" onClick={() => advance(current === round.answer, round.why ?? round.answer)}>
          Check ✓
        </button>
      )}
    </div>
  );
}

function normSpeech(s: string) {
  return s.toLowerCase().replace(/ß/g, "ss")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim();
}
function SpeakRound({ round, lang, speak, advance, locked }: any) {
  const [heard, setHeard] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  function listen() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setError("Mic recognition is not available in this browser — say it out loud, then tap “I said it”."); return; }
    const rec = new SR();
    rec.lang = lang === "de" ? "de-DE" : "fr-FR";
    rec.interimResults = true;
    setListening(true); setError("");
    rec.onresult = (e: any) => {
      const text = Array.from(e.results).map((r: any) => r[0].transcript).join(" ");
      setHeard(text);
      if (e.results[e.results.length - 1].isFinal) {
        setListening(false);
        const said = new Set(normSpeech(text).split(" "));
        const want = normSpeech(round.say).split(" ").filter(Boolean);
        const hits = want.filter((w: string) => said.has(w)).length;
        advance(hits >= Math.ceil(want.length * 0.6), `Pip heard: “${text}” — target: ${round.say}`);
      }
    };
    rec.onerror = () => { setListening(false); setError("Pip could not hear that — try again, or say it out loud and tap “I said it”."); };
    rec.onend = () => setListening(false);
    rec.start();
  }
  return (
    <div className="text-center">
      <p className="mb-2 text-lg font-bold">{round.prompt}</p>
      <p className="target text-2xl">{round.say}
        <button aria-label="Listen" className="ml-2 text-brand" onClick={() => speak(round.say)}>🔊</button>
      </p>
      <p className="gloss mt-1">{round.english}</p>
      {heard && <p className="mt-2 text-sm font-semibold text-ink/55">🎤 Pip heard: “{heard}”</p>}
      {error && <p className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button className="btn-primary" disabled={locked || listening} onClick={listen}>
          {listening ? "🔴 Listening…" : "🎤 Hold on — tap & speak"}
        </button>
        <button className="btn-ghost" disabled={locked} onClick={() => advance(true, round.say)}>
          I said it ✓
        </button>
      </div>
    </div>
  );
}
function TypeRound({ round, advance, locked }: any) {
  const [value, setValue] = useState("");
  const ok = normSpeech(value) === normSpeech(round.answer);
  return (
    <div>
      <p className="mb-3 text-lg font-bold">{round.prompt}</p>
      <input className="input" value={value} autoFocus placeholder="Type here…"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && value.trim() && !locked) advance(ok, round.why ?? round.answer); }} />
      <button className="btn-primary mt-3" disabled={locked || !value.trim()}
        onClick={() => advance(ok, round.why ?? round.answer)}>Check ✓</button>
    </div>
  );
}
