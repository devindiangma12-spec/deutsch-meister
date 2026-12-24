"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Pip — DeuFra's own mascot (Dev, 2026-12-25): a cute round fox with a
 * two-tone scarf (red + light blue, Dev's colours / DE-FR flags). Original SVG, no external
 * assets. Interactive: idle bob + blink + tail wag, tap/click reactions
 * (jump, spin, hearts), speech bubbles in English, moods for
 * celebrate / encourage / think / sleep. Respects prefers-reduced-motion
 * (CSS in globals.css). Never blocks content: pointer events only on Pip.
 */
export type MascotMood = "idle" | "happy" | "celebrate" | "encourage" | "think" | "sleep" | "listening" | "speaking";

/* UI text is English (Dev, 2026-12-25) — Pip's bubbles too. German/French
   is learning content only, shown with English translation beside it. */
const TAP_LINES: string[] = [
  "Hi there! 👋", "You can do this! 💪", "Keep going!", "Exactly! 😄",
  "One more lesson?", "Brilliant! ⭐", "Tap, tap — that's me!", "Small steps, big wins 🐾",
];

export default function Mascot({
  mood = "idle",
  size = 120,
  message,
  lang = "de",
  interactive = true,
  className = "",
  talking = false,
}: {
  mood?: MascotMood;
  size?: number;
  message?: string;
  lang?: "de" | "fr";
  interactive?: boolean;
  className?: string;
  /** Mouth opens/closes like speech (voice-call speaking state). */
  talking?: boolean;
}) {
  const [tap, setTap] = useState(0);
  const [bubble, setBubble] = useState<string | null>(message ?? null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setBubble(message ?? null); }, [message]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function onTap() {
    if (!interactive) return;
    setTap((t) => t + 1);
    const lines = TAP_LINES;
    setBubble(lines[Math.floor(Math.random() * lines.length)]);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setBubble(message ?? null), 2600);
  }

  const eyesClosed = mood === "sleep" || mood === "celebrate";
  const isTalking = talking || mood === "speaking";
  const mouth =
    mood === "celebrate" || mood === "happy" ? "M46 62 Q50 68 54 62" :
    mood === "encourage" ? "M46 64 Q50 61 54 64" :
    mood === "think" ? "M47 64 Q50 63 53 64" : "M46 62 Q50 66 54 62";

  return (
    <div className={`relative inline-flex flex-col items-center ${className}`} style={{ width: size }}>
      {bubble && (
        <div className="pip-bubble" role="status">
          {bubble}
          <span className="pip-bubble-tail" />
        </div>
      )}
      <button
        type="button"
        onClick={onTap}
        aria-label="Pip, your mascot — tap me!"
        className={`pip pip-${mood} ${tap ? "pip-tapped" : ""}`}
        key={tap}
        style={{ width: size, height: size, background: "none", border: "none", padding: 0, cursor: interactive ? "pointer" : "default" }}
      >
        <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
          {/* tail */}
          <g className="pip-tail">
            <path d="M78 78 Q96 74 94 56 Q92 44 82 48 Q74 52 76 66 Q77 74 78 78Z" fill="#f97316" />
            <path d="M94 56 Q92 44 82 48 Q86 56 88 62 Q92 60 94 56Z" fill="#fff7ed" />
          </g>
          {/* ears (perk up while listening) */}
          <g className={mood === "listening" ? "pip-ears-listen" : undefined}>
          <path d="M24 34 L18 10 L42 22Z" fill="#f97316" />
          <path d="M76 34 L82 10 L58 22Z" fill="#f97316" />
          <path d="M26 30 L22 16 L37 23Z" fill="#7c2d12" />
          <path d="M74 30 L78 16 L63 23Z" fill="#7c2d12" />
          </g>
          {/* head */}
          <circle cx="50" cy="52" r="34" fill="#fb923c" />
          {/* cream muzzle / cheeks */}
          <ellipse cx="50" cy="66" rx="22" ry="16" fill="#fff7ed" />
          <circle cx="30" cy="60" r="6" fill="#fdba74" opacity="0.8" />
          <circle cx="70" cy="60" r="6" fill="#fdba74" opacity="0.8" />
          {/* blush */}
          <circle cx="31" cy="58" r="4" fill="#fda4af" opacity="0.85" />
          <circle cx="69" cy="58" r="4" fill="#fda4af" opacity="0.85" />
          {/* eyes */}
          {eyesClosed ? (
            <>
              <path d="M33 48 Q38 43 43 48" stroke="#14161f" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M57 48 Q62 43 67 48" stroke="#14161f" strokeWidth="3" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <g className="pip-eyes">
              <circle cx="38" cy="47" r="4.5" fill="#14161f" />
              <circle cx="62" cy="47" r="4.5" fill="#14161f" />
              <circle cx="39.5" cy="45.5" r="1.6" fill="#fff" />
              <circle cx="63.5" cy="45.5" r="1.6" fill="#fff" />
            </g>
          )}
          {/* nose + mouth */}
          <ellipse cx="50" cy="58" rx="4" ry="3" fill="#14161f" />
          {isTalking ? (
            <ellipse cx="50" cy="65" rx="4.6" ry="3.4" fill="#7c2d12" className="pip-mouth-talk" />
          ) : (
            <path d={mouth} stroke="#14161f" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          )}
          {/* two-tone scarf: magenta + bleu */}
          <path d="M28 80 Q50 90 72 80 L72 88 Q50 98 28 88Z" fill="#dc2626" />
          <path d="M50 85 Q61 88 72 80 L72 88 Q61 93 50 93Z" fill="#0284c7" />
          <rect x="62" y="86" width="9" height="12" rx="3" fill="#0284c7" transform="rotate(12 66 92)" />
          {mood === "celebrate" && (
            <g className="pip-stars" fill="#bae6fd">
              <path d="M14 44 l2 5 5 1 -4 3 1 5 -4-3 -4 3 1-5 -4-3 5-1Z" />
              <path d="M84 34 l2 5 5 1 -4 3 1 5 -4-3 -4 3 1-5 -4-3 5-1Z" />
            </g>
          )}
          {mood === "sleep" && (
            <text x="76" y="30" fontSize="13" fontWeight="800" fill="#0284c7" className="pip-zzz">z z</text>
          )}
          {mood === "listening" && (
            <g className="pip-listen-arcs" stroke="#dc2626" strokeWidth="2.6" fill="none" strokeLinecap="round">
              <path d="M8 44 Q3 52 8 60" />
              <path d="M92 44 Q97 52 92 60" />
            </g>
          )}
          {mood === "think" && (
            <text x="74" y="28" fontSize="15" fontWeight="800" fill="#dc2626">?</text>
          )}
        </svg>
        {tap > 0 && <span className="pip-heart" aria-hidden="true">💛</span>}
      </button>
    </div>
  );
}

/** Confetti-lite: pure CSS pieces, shown on completion. */
export function Confetti({ pieces = 26 }: { pieces?: number }) {
  const colors = ["#dc2626", "#38bdf8", "#ffffff", "#f87171", "#0284c7", "#bae6fd"];
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: pieces }).map((_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 9) * 0.09}s`,
            transform: `rotate(${(i * 53) % 360}deg)`,
          }}
        />
      ))}
    </div>
  );
}
