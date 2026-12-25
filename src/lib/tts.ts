/**
 * Shared text-to-speech for the whole app (client-side only).
 *
 * Voice quality: browsers ship many voices per language and the default is
 * often the robotic one. We rank every de-DE / fr-FR voice the browser
 * offers and always pick the most natural-sounding one (neural/natural
 * voices first, then Google / Microsoft, then known good native names),
 * instead of "first voice that matches the language".
 *
 * Speed: one Slow / Normal choice for the whole app, saved in localStorage
 * ("deufra-tts-speed") so it survives reloads. Every speak() in the app
 * goes through speakText(), so the toggle applies everywhere at once.
 */
export type TtsSpeed = "slow" | "normal";
const SPEED_KEY = "deufra-tts-speed";
const SPEED_EVENT = "deufra-tts-speed-change";

export function getTtsSpeed(): TtsSpeed {
  if (typeof window === "undefined") return "normal";
  try {
    return window.localStorage.getItem(SPEED_KEY) === "slow" ? "slow" : "normal";
  } catch {
    return "normal"; // private mode etc.
  }
}

export function setTtsSpeed(speed: TtsSpeed) {
  try {
    window.localStorage.setItem(SPEED_KEY, speed);
  } catch { /* private mode: choice just won't persist */ }
  window.dispatchEvent(new CustomEvent<TtsSpeed>(SPEED_EVENT, { detail: speed }));
}

/** Subscribe to speed changes (toggle in the menu updates other toggles). */
export function onTtsSpeedChange(fn: (s: TtsSpeed) => void): () => void {
  const handler = (e: Event) => fn((e as CustomEvent<TtsSpeed>).detail);
  window.addEventListener(SPEED_EVENT, handler);
  return () => window.removeEventListener(SPEED_EVENT, handler);
}

/** Known natural native voices, best first (Chrome / Edge / Safari / Android). */
const GOOD_NAMES: Record<string, string[]> = {
  de: ["katja", "conrad", "amala", "seraphina", "florian", "petra", "anna", "markus", "helena", "stefan"],
  fr: ["denise", "eloise", "éloise", "henri", "vivienne", "remy", "rémy", "aurelie", "aurélie", "thomas", "amelie", "amélie", "paul", "julie"],
};

function voiceScore(v: SpeechSynthesisVoice, locale: string): number {
  const name = v.name.toLowerCase();
  const lang = (v.lang || "").toLowerCase().replace("_", "-");
  const want = locale.toLowerCase();
  const base = want.slice(0, 2);
  if (!lang.startsWith(base)) return -Infinity;
  let score = 0;
  if (lang === want) score += 30; // exact de-DE / fr-FR, not de-AT / fr-CA
  if (/natural|neural/.test(name)) score += 60; // Microsoft … Natural / neural voices
  if (name.includes("google")) score += 45; // Chrome's Google voices sound human
  if (name.includes("microsoft")) score += 35;
  if (/premium|enhanced|siri/.test(name)) score += 30; // Apple premium voices
  const good = GOOD_NAMES[base] ?? [];
  const idx = good.findIndex((g) => name.includes(g));
  if (idx >= 0) score += 25 - idx; // known good native name, earlier = better
  if (!v.localService) score += 5; // cloud voices are usually the natural ones
  if (v.default) score += 2;
  if (/compact|espeak|festival|robot/.test(name)) score -= 60; // known robotic ones
  return score;
}

const VOICE_KEY = (base: string) => `deufra-tts-voice-${base}`;
const VOICE_EVENT = "deufra-tts-voice-change";

/** The learner's saved computer-voice choice for "de"/"fr" (name), or null = auto. */
export function getSavedVoiceName(locale: string): string | null {
  if (typeof window === "undefined") return null;
  try { return window.localStorage.getItem(VOICE_KEY(locale.slice(0, 2))); }
  catch { return null; }
}

export function setSavedVoiceName(locale: string, name: string | null) {
  try {
    const k = VOICE_KEY(locale.slice(0, 2));
    if (name) window.localStorage.setItem(k, name);
    else window.localStorage.removeItem(k);
  } catch { /* private mode: choice just won't persist */ }
  window.dispatchEvent(new CustomEvent(VOICE_EVENT));
}

export function onVoiceChange(fn: () => void): () => void {
  window.addEventListener(VOICE_EVENT, fn);
  return () => window.removeEventListener(VOICE_EVENT, fn);
}

/** All computer voices the browser offers for a locale, most natural first. */
export function listVoices(locale: string): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const seen = new Set<string>();
  return speechSynthesis.getVoices()
    .filter((v) => voiceScore(v, locale) > -Infinity)
    .filter((v) => { const k = `${v.name}|${v.lang}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => voiceScore(b, locale) - voiceScore(a, locale));
}

/** Re-run `fn` when the browser finishes loading its voice list. */
export function onVoicesLoaded(fn: () => void): () => void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return () => {};
  speechSynthesis.addEventListener?.("voiceschanged", fn);
  return () => speechSynthesis.removeEventListener?.("voiceschanged", fn);
}

/**
 * Voice used for a locale: the learner's saved choice if the browser still
 * offers it, otherwise the most natural ranked voice. These are computer
 * (text-to-speech) voices, not recordings of real people.
 */
export function bestVoice(locale: string): SpeechSynthesisVoice | null {
  const voices = listVoices(locale);
  const saved = getSavedVoiceName(locale);
  if (saved) {
    const pick = voices.find((v) => v.name === saved);
    if (pick) return pick;
  }
  return voices[0] ?? null;
}

// Voices often load asynchronously; warm the list up so the first tap
// already gets the good voice instead of the browser default.
let warmed = false;
function warmVoices() {
  if (warmed || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  warmed = true;
  speechSynthesis.getVoices();
  speechSynthesis.addEventListener?.("voiceschanged", () => speechSynthesis.getVoices());
}

export type SpeakOptions = {
  /** Caller's normal rate (e.g. 0.85, or level-based on the speaking page). */
  rate?: number;
  /** Extra-slow replay ("listen slowly" help), whatever the toggle says. */
  extraSlow?: boolean;
  /** Cancel anything already speaking first (default true). */
  cancel?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
};

/**
 * Speak `text` in `locale` ("de-DE" | "fr-FR" | "en-GB", or bare "de"/"fr")
 * with the most natural voice available and the saved Slow/Normal speed.
 * Returns false when speech synthesis is unavailable (callers' onEnd still
 * fires so flows that wait for speech never hang).
 */
export function speakText(text: string, locale: string, opts: SpeakOptions = {}): boolean {
  const full = locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : locale === "en" ? "en-GB" : locale;
  if (!text?.trim() || typeof window === "undefined" || !("speechSynthesis" in window)) {
    opts.onEnd?.();
    return false;
  }
  warmVoices();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = full;
  const voice = bestVoice(full);
  if (voice) u.voice = voice;
  const base = opts.rate ?? 0.9;
  const rate = opts.extraSlow ? Math.min(base, 0.6) : getTtsSpeed() === "slow" ? base * 0.75 : base;
  u.rate = Math.min(1.15, Math.max(0.5, rate));
  if (opts.onStart) u.onstart = opts.onStart;
  if (opts.onEnd) u.onend = opts.onEnd;
  u.onerror = () => { (opts.onError ?? opts.onEnd)?.(); };
  if (opts.cancel !== false) speechSynthesis.cancel();
  speechSynthesis.speak(u);
  return true;
}
