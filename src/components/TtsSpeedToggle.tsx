"use client";
import { useEffect, useState } from "react";
import { getTtsSpeed, setTtsSpeed, onTtsSpeedChange, type TtsSpeed } from "@/lib/tts";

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
