"use client";
import { useState } from "react";
import Icon from "@/components/Icon";
import { speakText } from "@/lib/tts";
import TtsSpeedToggle, { SlowReplay } from "@/components/TtsSpeedToggle";

type Lang = "de" | "fr" | "en";
const LABELS: Record<Lang, string> = { de: " German", fr: " French", en: " English" };

/**
 * Translator: dictionary result and AI full-sentence translation side by
 * side, each clearly labelled. The dictionary always works; the AI card
 * honestly says when it is not switched on or could not run. No XP here —
 * this is a tool, not a lesson. (No "add to flashcards": flashcards are
 * the built-in course cards, there is no custom-card API to add to.)
 */
export default function TranslatePage() {
  const [text, setText] = useState("der Hund");
  const [from, setFrom] = useState<Lang>("de");
  const [to, setTo] = useState<Lang>("fr");
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, from, to }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) setError("Translator could not answer just now. Try again in a moment.");
      else setResult(data);
    } catch {
      setError("Network problem — check your connection and try again.");
    }
    setBusy(false);
  }

  function swap() { setFrom(to); setTo(from); setResult(null); }

  const select = (value: Lang, set: (l: Lang) => void) => (
    <select className="input !w-auto" value={value} onChange={(e) => set(e.target.value as Lang)}>
      {(Object.keys(LABELS) as Lang[]).map((l) => (
        <option key={l} value={l}>{LABELS[l]}</option>
      ))}
    </select>
  );

  const listen = (value: string, lang: Lang) => (
    <span className="ml-2 inline-flex items-center gap-1 align-middle">
      <button aria-label="Listen" className="text-xl text-bleu"
        onClick={() => speakText(value, lang, { rate: 0.9 })}><Icon name="volume" /> </button>
      <SlowReplay text={value} lang={lang} className="!h-9 !w-9 text-base" />
    </span>
  );

  return (
    <div className="mx-auto max-w-3xl py-12">
      <p className="eyebrow"><Icon name="refresh" /> German ↔ French ↔ English</p>
      <h1 className="display mb-2 text-[1.65rem] font-extrabold leading-tight sm:text-4xl">Translator</h1>
      <p className="mb-8 text-ink/60">
        Two answers, side by side: the <strong>dictionary</strong> (every flashcard word +
        an everyday phrase book — exact for words, honest about what it does not know) and{" "}
        <strong>AI translation</strong> for full sentences, the natural way a native would
        say it. If the AI is not switched on, its card says so — nothing is invented.
      </p>
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          {select(from, setFrom)}
          <button onClick={swap} className="btn-ghost !px-3 !py-1.5" aria-label="Swap languages">⇄</button>
          {select(to, setTo)}
          <span className="ml-auto"><TtsSpeedToggle /></span>
        </div>
        <textarea className="input min-h-28 text-lg" value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a word or a full sentence… e.g. Guten Morgen, le chien, I would like a coffee please" />
        <button className="btn-primary" onClick={run} disabled={busy || !text.trim()}>
          {busy ? "Translating…" : "Translate"}
        </button>
        {error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
        {result && (
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Dictionary result */}
            <div className="rounded-2xl bg-paper p-5 ring-2 ring-bleu/15">
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-bleu"><Icon name="book" /> Dictionary</p>
              {result.translation ? (
                <p className="target display text-2xl font-bold">{result.translation}{listen(result.translation, result.to ?? to)}</p>
              ) : (
                <p className="font-semibold text-ink/70">No dictionary match yet.</p>
              )}
              {result.alternatives?.length > 0 && (
                <p className="mt-2 text-sm text-ink/60">Also: <span className="target">{result.alternatives.join(", ")}</span></p>
              )}
              <p className="mt-3 text-sm text-ink/50">{result.note}</p>
            </div>
            {/* AI full-sentence translation */}
            <div className="rounded-2xl bg-paper p-5 ring-2 ring-brand/15">
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-brand"><Icon name="bot" /> AI translation</p>
              {result.ai?.available && result.ai.translation ? (
                <p className="target display text-2xl font-bold">{result.ai.translation}{listen(result.ai.translation, result.to ?? to)}</p>
              ) : (
                <p className="font-semibold text-ink/70">Not available right now.</p>
              )}
              <p className="mt-3 text-sm text-ink/50">
                {result.ai?.note ?? "AI translation could not run just now. The dictionary result still works."}
              </p>
            </div>
          </div>
        )}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        {["Guten Morgen", "der Hund", "le fromage", "thank you", "Wo ist der Bahnhof?", "la maison", "I would like a coffee, please."].map((ex) => (
          <button key={ex} className="chip target bg-ink/5 px-3.5 py-2 text-sm font-semibold hover:bg-ink/10" onClick={() => setText(ex)}>{ex}</button>
        ))}
      </div>
    </div>
  );
}
