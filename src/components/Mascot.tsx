"use client";
import { useEffect, useId, useRef, useState } from "react";
import Icon from "@/components/Icon";

/**
 * Pip — DeuFra's own mascot (Dev, 2026-12-25; animated model upgrade
 * 2026-12-27): a dimensional layered fox — body, belly, arms, feet,
 * fluffy tail, striped scarf (red + white + light blue, Dev's colours).
 * Original SVG + CSS animation, no external assets, no 3D library, so
 * he never slows the site. Lifelike motion: breathing, blinking, ear
 * twitches, tail wag, scarf sway, arms that wave when happy/celebrating,
 * and head + eyes that follow the pointer. Tap = jump-spin + heart.
 * Moods: celebrate / happy / sad (disappointed, gentle) / encourage /
 * think / sleep / listening / speaking
 * (mouth moves while talking). Respects prefers-reduced-motion.
 * Never blocks content: pointer events only on Pip.
 */
export type MascotMood = "idle" | "happy" | "celebrate" | "encourage" | "sad" | "think" | "sleep" | "listening" | "speaking";

/* UI text is English (Dev, 2026-12-25) — Pip's bubbles too. German/French
   is learning content only, shown with English translation beside it. */
const TAP_LINES: string[] = [
  "Hi there! ", "You can do this! ", "Keep going!", "Exactly! ",
  "One more lesson?", "Brilliant! ", "Tap, tap — that's me!", "Small steps, big wins ",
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
  const [look, setLook] = useState({ x: 0, y: 0 });
  const lookRaf = useRef<number | null>(null);
  const [bubble, setBubble] = useState<string | null>(message ?? null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* Unique gradient/clip ids so several Pips can share one page safely. */
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  void lang;

  useEffect(() => { setBubble(message ?? null); }, [message]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  /* Head + eyes follow the pointer (desktop hover / touch drag).
     rAF-throttled, transform-only; skipped for reduced motion. */
  function onLook(e: React.PointerEvent<HTMLButtonElement>) {
    if (typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    const y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    if (lookRaf.current) return;
    lookRaf.current = requestAnimationFrame(() => {
      lookRaf.current = null;
      setLook({ x, y });
    });
  }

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
        onPointerMove={onLook}
        onPointerLeave={() => setLook({ x: 0, y: 0 })}
        aria-label="Pip, your mascot — tap me!"
        className={`pip pip-${mood} ${tap ? "pip-tapped" : ""}`}
        key={tap}
        style={{ width: size, height: size, background: "none", border: "none", padding: 0, cursor: interactive ? "pointer" : "default",
          ["--pip-look-x" as any]: look.x, ["--pip-look-y" as any]: look.y }}
      >
        <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
          <defs>
            <radialGradient id={`pip-fur-${uid}`} cx="34%" cy="24%" r="92%">
              <stop offset="0%" stopColor="#ffd9a0" />
              <stop offset="34%" stopColor="#ffb25e" />
              <stop offset="68%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#ea580c" />
            </radialGradient>
            <linearGradient id={`pip-fur-side-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
              <stop offset="42%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="100%" stopColor="#9a3412" stopOpacity="0.30" />
            </linearGradient>
            <radialGradient id={`pip-gloss-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`pip-cream-${uid}`} cx="50%" cy="35%" r="80%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#ffedd5" />
            </radialGradient>
            <linearGradient id={`pip-ear-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fecdd3" />
              <stop offset="100%" stopColor="#fda4af" />
            </linearGradient>
            <radialGradient id={`pip-eye-${uid}`} cx="42%" cy="32%" r="80%">
              <stop offset="0%" stopColor="#5b3a1e" />
              <stop offset="60%" stopColor="#2b1c10" />
              <stop offset="100%" stopColor="#14161f" />
            </radialGradient>
            <clipPath id={`pip-head-clip-${uid}`}>
              <path d="M60 17 C85 17 100 33 99 56 C98 79 84 97 60 97 C36 97 22 79 21 56 C20 33 35 17 60 17Z" />
            </clipPath>
            <clipPath id={`pip-scarf-clip-${uid}`}>
              <path d="M25 89 Q60 103 95 89 L95 101 Q60 115 25 101Z" />
            </clipPath>
            <clipPath id={`pip-scarf-tail-clip-${uid}`}>
              <path d="M74 98 Q82 94 90 98 L92 114 Q83 118 75 114Z" />
            </clipPath>
          </defs>

          {/* soft ground shadow */}
          <ellipse className="pip-shadow" cx="60" cy="112" rx="32" ry="6" fill="#0c4a6e" opacity="0.20" />
          <ellipse cx="60" cy="110.5" rx="21" ry="4" fill="#431407" opacity="0.16" />

          {/* fluffy tail with a white tip */}
          <g className="pip-tail">
            <path
              d="M80 94 C102 98 117 84 115 60 C114 42 101 32 91 41 C82 49 85 64 79 77 C75 86 75 92 80 94Z"
              fill={`url(#pip-fur-${uid})`}
            />
            <path
              d="M115 60 C114 42 101 32 91 41 C86 45 85 52 86 58 C92 51 99 56 101 64 C105 57 112 57 115 60Z"
              fill={`url(#pip-cream-${uid})`}
            />
            <path d="M94 79 Q102 75 105 66" stroke="#ea580c" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.45" />
            <path d="M88 88 Q97 86 103 79" stroke="#ea580c" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.35" />
            <path d="M84 88 C96 90 108 79 110 64" stroke="#ffffff" strokeWidth="3.4" fill="none" strokeLinecap="round" opacity="0.28" />
            <path d="M80 94 C88 96 96 92 101 85 L96 96 C90 99 83 98 80 94Z" fill="#9a3412" opacity="0.22" />
          </g>

          {/* dimensional body: torso, cream belly, arms, feet */}
          <g className="pip-body">
            <ellipse cx="60" cy="103" rx="28" ry="16" fill={`url(#pip-fur-${uid})`} />
            <ellipse cx="60" cy="106" rx="16.5" ry="10.5" fill={`url(#pip-cream-${uid})`} />
            <ellipse cx="48" cy="97" rx="10" ry="5" fill="#ffffff" opacity="0.22" transform="rotate(-14 48 97)" />
            <ellipse cx="60" cy="103" rx="28" ry="16" fill={`url(#pip-fur-side-${uid})`} />
            <ellipse cx="60" cy="112" rx="17" ry="4.5" fill="#9a3412" opacity="0.14" />
          </g>
          <g className="pip-arm pip-arm-l">
            <path d="M36 92 C26 94 20 102 22 109 C24 115 32 115 36 110 C39 106 39 96 36 92Z" fill={`url(#pip-fur-${uid})`} />
            <ellipse cx="27" cy="109" rx="5.5" ry="4.6" fill={`url(#pip-cream-${uid})`} />
          </g>
          <g className="pip-arm pip-arm-r">
            <path d="M84 92 C94 94 100 102 98 109 C96 115 88 115 84 110 C81 106 81 96 84 92Z" fill={`url(#pip-fur-${uid})`} />
            <ellipse cx="93" cy="109" rx="5.5" ry="4.6" fill={`url(#pip-cream-${uid})`} />
          </g>
          <g className="pip-feet">
            <ellipse cx="43" cy="115" rx="10" ry="4.6" fill={`url(#pip-cream-${uid})`} />
            <ellipse cx="77" cy="115" rx="10" ry="4.6" fill={`url(#pip-cream-${uid})`} />
            <path d="M39 112.5 L39 116 M47 112.5 L47 116 M73 112.5 L73 116 M81 112.5 L81 116" stroke="#fdba74" strokeWidth="1.9" strokeLinecap="round" />
          </g>

          {/* head group: follows the pointer, ears twitch */}
          <g className="pip-head">
          {/* rounded ears with pink inner ears (perk up while listening) */}
          <g className={mood === "listening" ? "pip-ears-listen" : undefined}>
            <g className="pip-ear pip-ear-l">
            <path d="M29 44 C18 33 15 13 23 8 C31 3 45 15 49 29 C44 40 36 47 29 44Z" fill={`url(#pip-fur-${uid})`} />
            <path d="M30 38 C24 30 22 18 26 14 C31 10 40 18 43 27 C39 34 34 39 30 38Z" fill={`url(#pip-ear-${uid})`} />
            <path d="M31 34 Q28 26 30 19" stroke="#fff1f2" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.85" />
            </g>
            <g className="pip-ear pip-ear-r">
            <path d="M91 44 C102 33 105 13 97 8 C89 3 75 15 71 29 C76 40 84 47 91 44Z" fill={`url(#pip-fur-${uid})`} />
            <path d="M90 38 C96 30 98 18 94 14 C89 10 80 18 77 27 C81 34 86 39 90 38Z" fill={`url(#pip-ear-${uid})`} />
            <path d="M89 34 Q92 26 90 19" stroke="#fff1f2" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.85" />
            </g>
          </g>

          {/* big round head, chubby cheeks */}
          <path
            d="M60 17 C85 17 100 33 99 56 C98 79 84 97 60 97 C36 97 22 79 21 56 C20 33 35 17 60 17Z"
            fill={`url(#pip-fur-${uid})`}
          />
          <g clipPath={`url(#pip-head-clip-${uid})`}>
            {/* soft shading + highlight */}
            <ellipse cx="97" cy="62" rx="20" ry="42" fill="#ea580c" opacity="0.18" />
            <path d="M60 17 C85 17 100 33 99 56 C98 79 84 97 60 97 C36 97 22 79 21 56 C20 33 35 17 60 17Z" fill={`url(#pip-fur-side-${uid})`} />
            <ellipse cx="40" cy="33" rx="19" ry="11" fill="#ffffff" opacity="0.24" transform="rotate(-18 40 33)" />
            <ellipse cx="38" cy="29" rx="12" ry="6" fill={`url(#pip-gloss-${uid})`} transform="rotate(-20 38 29)" />
            <path d="M93 34 C99 45 100 62 94 78" stroke="#ffedd5" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.55" />
            <ellipse cx="60" cy="94" rx="27" ry="7" fill="#9a3412" opacity="0.13" />
            {/* cheek fluff */}
            <path d="M19 58 L29 64 L20 70 L30 76 L22 84 C17 76 16 66 19 58Z" fill="#fdba74" opacity="0.9" />
            <path d="M101 58 L91 64 L100 70 L90 76 L98 84 C103 76 104 66 101 58Z" fill="#fdba74" opacity="0.9" />
          </g>
          {/* forehead tuft */}
          <path className="pip-tuft"
            d="M47 22 Q49 9 57 18 Q60 6 66 17 Q72 8 75 21 Q62 14 47 22Z"
            fill="#ffb25e"
          />

          {/* cream muzzle sweeping up into chubby cheeks */}
          <path
            d="M60 63 C50 55 34 58 32 72 C30 87 44 97 60 97 C76 97 90 87 88 72 C86 58 70 55 60 63Z"
            fill={`url(#pip-cream-${uid})`}
          />

          {/* blush + freckles */}
          <ellipse className="pip-blush" cx="33" cy="70" rx="7.5" ry="4.6" fill="#fda4af" opacity="0.8" transform="rotate(-8 33 70)" />
          <ellipse className="pip-blush" cx="87" cy="70" rx="7.5" ry="4.6" fill="#fda4af" opacity="0.8" transform="rotate(8 87 70)" />
          <g fill="#d97706" opacity="0.55">
            <circle cx="40" cy="73" r="1.1" /><circle cx="44" cy="75" r="1.1" /><circle cx="42" cy="70" r="1" />
            <circle cx="80" cy="73" r="1.1" /><circle cx="76" cy="75" r="1.1" /><circle cx="78" cy="70" r="1" />
          </g>

          {/* brows: gentle, one raised while thinking */}
          {mood === "sad" ? (
            /* disappointed brows: inner ends raised, gentle */
            <g stroke="#9a3412" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.85">
              <path d="M37 45 Q44 40 51 39" />
              <path d="M83 45 Q76 40 69 39" />
            </g>
          ) : mood === "think" ? (
            <g stroke="#9a3412" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.8">
              <path d="M38 42 Q44 40 50 42" />
              <path d="M70 39 Q76 36 82 39" />
            </g>
          ) : mood !== "sleep" && (
            <g stroke="#9a3412" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.65">
              <path d="M38 43 Q44 41 50 43" />
              <path d="M70 43 Q76 41 82 43" />
            </g>
          )}

          {/* big sparkling eyes */}
          {mood === "sad" ? (
            <g className="pip-eyes-sad">
              <ellipse cx="44" cy="55" rx="6.8" ry="8.2" fill={`url(#pip-eye-${uid})`} />
              <ellipse cx="76" cy="55" rx="6.8" ry="8.2" fill={`url(#pip-eye-${uid})`} />
              <ellipse cx="44" cy="57.5" rx="3.1" ry="4.2" fill="#14161f" />
              <ellipse cx="76" cy="57.5" rx="3.1" ry="4.2" fill="#14161f" />
              <circle cx="41.8" cy="53.5" r="2.1" fill="#ffffff" opacity="0.9" />
              <circle cx="73.8" cy="53.5" r="2.1" fill="#ffffff" opacity="0.9" />
              {/* heavy upper lids */}
              <path d="M36.5 50 Q44 45.5 51.5 50 L51.5 44 Q44 41 36.5 44Z" fill="#f59e0b" opacity="0.92" />
              <path d="M68.5 50 Q76 45.5 83.5 50 L83.5 44 Q76 41 68.5 44Z" fill="#f59e0b" opacity="0.92" />
              <path d="M37 50.5 Q44 46.5 51 50.5 M69 50.5 Q76 46.5 83 50.5" stroke="#9a3412" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            </g>
          ) : eyesClosed ? (
            <g stroke="#2b1c10" strokeWidth="3.4" fill="none" strokeLinecap="round">
              {mood === "sleep" ? (
                <>
                  <path d="M37 53 Q44 59 51 53" />
                  <path d="M69 53 Q76 59 83 53" />
                </>
              ) : (
                <>
                  <path d="M37 56 Q44 48 51 56" />
                  <path d="M69 56 Q76 48 83 56" />
                </>
              )}
            </g>
          ) : (
            <g className="pip-eyes">
              <ellipse cx="44" cy="54" rx="6.8" ry="8.6" fill={`url(#pip-eye-${uid})`} />
              <ellipse cx="76" cy="54" rx="6.8" ry="8.6" fill={`url(#pip-eye-${uid})`} />
              <g className="pip-pupils">
              {/* warm amber glow low in each eye */}
              <ellipse cx="44" cy="58.5" rx="4" ry="3.4" fill="#b45309" opacity="0.75" />
              <ellipse cx="76" cy="58.5" rx="4" ry="3.4" fill="#b45309" opacity="0.75" />
              <ellipse cx="44" cy="55" rx="3.1" ry="4.6" fill="#14161f" />
              <ellipse cx="76" cy="55" rx="3.1" ry="4.6" fill="#14161f" />
              {/* sparkle highlights */}
              <circle cx="41.6" cy="50.4" r="2.5" fill="#ffffff" />
              <circle cx="73.6" cy="50.4" r="2.5" fill="#ffffff" />
              <circle cx="46.8" cy="58.6" r="1.3" fill="#ffffff" opacity="0.95" />
              <circle cx="78.8" cy="58.6" r="1.3" fill="#ffffff" opacity="0.95" />
              </g>
              {/* tiny lashes */}
              <g stroke="#2b1c10" strokeWidth="2.2" strokeLinecap="round">
                <path d="M37.5 48.5 L34.5 46" />
                <path d="M82.5 48.5 L85.5 46" />
              </g>
            </g>
          )}

          {/* tiny nose */}
          <path d="M54.5 69.5 Q60 66.5 65.5 69.5 Q64.5 75.5 60 76.5 Q55.5 75.5 54.5 69.5Z" fill="#3f2a24" />
          <ellipse cx="57.8" cy="69.8" rx="1.8" ry="1.1" fill="#ffffff" opacity="0.75" transform="rotate(-16 57.8 69.8)" />

          {/* mouth */}
          {isTalking ? (
            <g className="pip-mouth-talk">
              <ellipse cx="60" cy="83" rx="5.2" ry="4.4" fill="#7c2d12" />
              <ellipse cx="60" cy="85.4" rx="3.2" ry="1.9" fill="#fda4af" />
            </g>
          ) : mood === "celebrate" || mood === "happy" ? (
            <g>
              <path d="M51 79 Q60 91 69 79 Q60 84.5 51 79Z" fill="#7c2d12" />
              <path d="M55.5 84.5 Q60 88.5 64.5 84.5 Q60 82.8 55.5 84.5Z" fill="#fda4af" />
            </g>
          ) : mood === "sad" ? (
            /* small disappointed frown — gentle, never angry */
            <path d="M53.5 84.5 Q60 79.5 66.5 84.5" stroke="#3f2a24" strokeWidth="2.7" fill="none" strokeLinecap="round" />
          ) : mood === "encourage" ? (
            <path d="M53 80 Q60 85.5 67 80" stroke="#3f2a24" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          ) : mood === "think" ? (
            <path d="M55 81.5 Q61 84.5 66 81.5" stroke="#3f2a24" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          ) : mood === "sleep" ? (
            <ellipse cx="60" cy="82" rx="2.6" ry="3.2" fill="#7c2d12" opacity="0.85" />
          ) : (
            /* sweet two-lobed fox smile */
            <path
              d="M51.5 79.5 Q55.8 84.5 60 79.8 Q64.2 84.5 68.5 79.5"
              stroke="#3f2a24" strokeWidth="2.6" fill="none" strokeLinecap="round"
            />
          )}

          </g>{/* /pip-head */}

          {/* striped scarf: red / white / light blue */}
          <g>
            <path d="M25 89 Q60 103 95 89 L95 101 Q60 115 25 101Z" fill="#ffffff" />
            <g clipPath={`url(#pip-scarf-clip-${uid})`}>
              <path d="M18 84 L34 84 L26 112 L10 112Z" fill="#dc2626" />
              <path d="M42 84 L58 84 L50 112 L34 112Z" fill="#38bdf8" />
              <path d="M66 84 L82 84 L74 112 L58 112Z" fill="#dc2626" />
              <path d="M90 84 L106 84 L98 112 L82 112Z" fill="#38bdf8" />
              {/* soft top light + chin shadow */}
              <path d="M25 89 Q60 103 95 89 L95 94 Q60 108 25 94Z" fill="#ffffff" opacity="0.35" />
              <path d="M25 98 Q60 112 95 98 L95 101 Q60 115 25 101Z" fill="#0284c7" opacity="0.14" />
              <path d="M34 88 L27 110 M58 92 L51 112 M82 90 L75 110" stroke="#0c4a6e" strokeWidth="2" opacity="0.13" strokeLinecap="round" />
            </g>
            <path d="M25 89 Q60 103 95 89" stroke="#e0f2fe" strokeWidth="2" fill="none" strokeLinecap="round" />
            {/* hanging scarf end with stripes + fringe */}
            <g className="pip-scarf-tail">
            <path d="M74 98 Q82 94 90 98 L92 114 Q83 118 75 114Z" fill="#ffffff" />
            <g clipPath={`url(#pip-scarf-tail-clip-${uid})`}>
              <rect x="72" y="101" width="22" height="4.5" fill="#dc2626" transform="rotate(4 83 103)" />
              <rect x="72" y="109" width="22" height="4.5" fill="#38bdf8" transform="rotate(4 83 111)" />
            </g>
            <path d="M77 115.5 L77 118.5 M82.5 116.5 L82.5 119.5 M88 115.5 L88 118.5" stroke="#bae6fd" strokeWidth="2.2" strokeLinecap="round" />
            </g>
            {/* knot */}
            <ellipse cx="81" cy="97.5" rx="6" ry="4.6" fill="#dc2626" transform="rotate(-14 82 98)" />
            <ellipse cx="79.5" cy="96" rx="2.6" ry="1.5" fill="#ffffff" opacity="0.55" transform="rotate(-14 79.5 96)" />
          </g>

          {mood === "celebrate" && (
            <g className="pip-stars">
              <path d="M14 40 l2.4 6 6 2.4 -6 2.4 -2.4 6 -2.4 -6 -6 -2.4 6 -2.4Z" fill="#38bdf8" />
              <path d="M103 30 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#dc2626" />
              <circle cx="18" cy="66" r="2.6" fill="#f87171" />
              <circle cx="104" cy="58" r="2.6" fill="#bae6fd" />
            </g>
          )}
          {mood === "celebrate" && (
            <g className="pip-hearts" fill="#dc2626">
              <path d="M22 30 c-2.6-4.4-10-2.2-10 2.8 0 4.4 5.4 7.2 10 10.4 4.6-3.2 10-6 10-10.4 0-5-7.4-7.2-10-2.8Z" opacity="0.92" />
              <path d="M99 44 c-1.9-3.2-7.4-1.6-7.4 2 0 3.2 4 5.3 7.4 7.7 3.4-2.4 7.4-4.5 7.4-7.7 0-3.6-5.5-5.2-7.4-2Z" fill="#f87171" opacity="0.92" />
            </g>
          )}
          {mood === "sad" && (
            <g className="pip-tear">
              <path d="M31 58 C28.5 63 27.5 66 29.6 68.4 C31.6 70.6 35 69.6 35.4 66.8 C35.8 63.8 33.4 60.4 31 58Z" fill="#38bdf8" opacity="0.9" />
              <circle cx="30.4" cy="66" r="1.1" fill="#ffffff" opacity="0.9" />
            </g>
          )}
          {mood === "sleep" && (
            <text x="93" y="29" fontSize="14" fontWeight="800" fill="#0284c7" className="pip-zzz">z z</text>
          )}
          {mood === "listening" && (
            <g className="pip-listen-arcs" fill="none" strokeLinecap="round">
              <path d="M10 46 Q4 56 10 66" stroke="#dc2626" strokeWidth="3" />
              <path d="M110 46 Q116 56 110 66" stroke="#dc2626" strokeWidth="3" />
              <path d="M15 50 Q11 56 15 62" stroke="#38bdf8" strokeWidth="2.6" />
              <path d="M105 50 Q109 56 105 62" stroke="#38bdf8" strokeWidth="2.6" />
            </g>
          )}
          {mood === "think" && (
            <g className="pip-think-bubble">
              <circle cx="97" cy="26" r="11" fill="#ffffff" stroke="#bae6fd" strokeWidth="2.5" />
              <circle cx="88" cy="38" r="3.4" fill="#ffffff" stroke="#bae6fd" strokeWidth="2" />
              <text x="97" y="32" fontSize="15" fontWeight="800" fill="#dc2626" textAnchor="middle">?</text>
            </g>
          )}
        </svg>
        {tap > 0 && <span className="pip-heart" aria-hidden="true"><Icon name="heart" /> </span>}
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
