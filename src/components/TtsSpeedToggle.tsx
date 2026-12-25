"use client";
import { useEffect, useState } from "react";
import {
  getTtsSpeed, setTtsSpeed, onTtsSpeedChange, speakText, listVoices,
  getSavedVoiceName, setSavedVoiceName, onVoicesLoaded, type TtsSpeed,
} from "@/lib/tts";

/**
 * Child-simple voice speed choice: 🐢 Slow / 🔊 Normal.
 * Saved on this device (localStorage) and used by every 🔊 in the app.
 */
export default function TtsSpeedToggle({ label = true }: { label?: boolean }) {
  const [speed, setSpeed] = useState<TtsSpeed>("normal");

  useEffect(() => {
    setSpeed(getTtsSpeed());
    return onTtsSpeedChange(setSpeed);
  }, []);

  const btn = (value: TtsSpeed, text: string) => (
    <button
      type="button"
      aria-pressed={speed === value}
      onClick={() => { setSpeed(value); setTtsSpeed(value); }}
      className={`rounded-full px-3.5 py-1.5 text-sm font-bold transition ${
        speed === value ? "bg-bleu text-white shadow" : "bg-ink/5 text-ink/60 hover:bg-ink/10"
      }`}
    >
      {text}
    </button>
  );

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Voice speed">
      {label && <span className="text-sm font-bold text-ink/60">Voice speed:</span>}
      {btn("slow", "🐢 Slow")}
      {btn("normal", "🔊 Normal")}
    </div>
  );
}

/**
 * Per-sentence slow replay (🐢): hear THIS sentence extra slowly, whatever
 * the app-wide Slow/Normal toggle says. Sits next to the main 🔊 button.
 */
export function SlowReplay({ text, lang, className = "" }: {
  text: string; lang: string; className?: string;
}) {
  if (!text) return null;
  return (
    <button type="button" aria-label={`Listen slowly: ${text}`}
      title="Listen slowly 🐢"
      onClick={() => speakText(text, lang, { rate: 0.85, extraSlow: true })}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xl shadow-sm transition hover:bg-amber-200 active:scale-95 ${className}`}>
      🐢
    </button>
  );
}

const SAMPLE: Record<string, string> = {
  de: "Hallo! Ich lerne Deutsch mit Pip.",
  fr: "Bonjour ! J'apprends le français avec Pip.",
};

/**
 * Computer-voice picker (menu): shown only when the browser offers more
 * than one voice for the learner's language. Honest label — these are
 * computer (text-to-speech) voices, not real people. The saved choice
 * overrides the automatic most-natural ranking everywhere.
 */
export function VoicePicker({ lang }: { lang: "de" | "fr" }) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => { setVoices(listVoices(lang)); setSaved(getSavedVoiceName(lang)); };
    refresh();
    return onVoicesLoaded(refresh);
  }, [lang]);

  if (voices.length <= 1) return null;
  const choose = (name: string) => {
    const v = name || null;
    setSaved(v);
    setSavedVoiceName(lang, v);
    speakText(SAMPLE[lang], lang, { rate: 0.9 });
  };
  return (
    <div className="mt-3">
      <label htmlFor="deufra-voice" className="text-sm font-bold text-ink/60">
        Computer voice <span className="font-semibold text-ink/45">(not a real person)</span>:
      </label>
      <div className="mt-1.5 flex items-center gap-2">
        <select id="deufra-voice" value={saved ?? ""} onChange={(e) => choose(e.target.value)}
          className="min-w-0 flex-1 rounded-full bg-ink/5 px-3.5 py-2 text-sm font-bold text-ink/80">
          <option value="">✨ Auto — most natural ({voices[0]?.name})</option>
          {voices.map((v) => (
            <option key={`${v.name}|${v.lang}`} value={v.name}>{v.name} ({v.lang})</option>
          ))}
        </select>
        <button type="button" aria-label="Hear this voice"
          onClick={() => speakText(SAMPLE[lang], lang, { rate: 0.9 })}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bleu/15 text-lg transition hover:bg-bleu/25 active:scale-95">
          ▶️
        </button>
      </div>
    </div>
  );
}
