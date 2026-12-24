"use client";
import { useState } from "react";

type Lang = "de" | "fr" | "en";
const LABELS: Record<Lang, string> = { de: "🇩🇪 German", fr: "🇫🇷 French", en: "🇬🇧 English" };

export default function TranslatePage() {
  const [text, setText] = useState("der Hund");
  const [from, setFrom] = useState<Lang>("de");
  const [to, setTo] = useState<Lang>("fr");
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, from, to }),
    });
    setResult(await res.json().catch(() => null));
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

  return (
    <div className="mx-auto max-w-3xl py-12">
      <p className="eyebrow">🔁 German ↔ French ↔ English</p>
      <h1 className="display mb-2 text-3xl font-extrabold sm:text-4xl">Translator</h1>
      <p className="mb-8 text-ink/60">
        German ↔ French ↔ English, powered by the built-in dictionary
        (every flashcard word + an everyday phrase book). Coverage is labelled
        honestly — unknown words are never invented. A full translation API
        can be plugged in later without changing this page.
      </p>
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          {select(from, setFrom)}
          <button onClick={swap} className="btn-ghost !px-3 !py-1.5" aria-label="Swap languages">⇄</button>
          {select(to, setTo)}
        </div>
        <textarea className="input min-h-28 text-lg" value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a word or phrase… e.g. Guten Morgen, le chien, thank you" />
        <button className="btn-primary" onClick={run} disabled={busy || !text.trim()}>
          {busy ? "Translating…" : "Translate"}
        </button>
        {result && (
          <div className="rounded-2xl bg-paper p-5">
            {result.translation ? (
              <p className="target display text-2xl font-bold">{result.translation}</p>
            ) : (
              <p className="font-semibold text-ink/70">No dictionary match yet.</p>
            )}
            {result.alternatives?.length > 0 && (
              <p className="mt-2 text-sm text-ink/60">Also: <span className="target">{result.alternatives.join(", ")}</span></p>
            )}
            <p className="mt-3 text-sm text-ink/50">{result.note}</p>
          </div>
        )}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        {["Guten Morgen", "der Hund", "le fromage", "thank you", "Wo ist der Bahnhof?", "la maison"].map((ex) => (
          <button key={ex} className="chip target bg-ink/5 px-3.5 py-2 text-sm font-semibold hover:bg-ink/10" onClick={() => setText(ex)}>{ex}</button>
        ))}
      </div>
    </div>
  );
}
