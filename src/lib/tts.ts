/**
 * Shared text-to-speech for the whole app (client-side only).
 *
 * Human-like voice, safely and legally (Dev's rule, 2026-12-25): the app
 * first asks our own /api/tts, which uses ONLY an official provider on
 * Dev's own account (Microsoft Azure AI Speech neural voices, free F0
 * tier) with MongoDB caching. No scraped/unofficial endpoints, ever.
 * Until Dev adds his Azure key in Vercel env vars, /api/tts answers 501
 * and we fall back to the browser's most natural neural voice (ranked
 * below) with humanised delivery: sentence-by-sentence with natural
 * pauses instead of one robotic run-on.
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
const MODE_KEY = (base: string) => `deufra-voice-mode-${base}`;

/** "human" (default: official neural voice online, browser neural fallback)
 *  or "device" (learner explicitly picked a browser voice in the menu). */
export function getVoiceMode(locale: string): "human" | "device" {
  if (typeof window === "undefined") return "human";
  try { return window.localStorage.getItem(MODE_KEY(locale.slice(0, 2))) === "device" ? "device" : "human"; }
  catch { return "human"; }
}
export function setVoiceMode(locale: string, mode: "human" | "device") {
  try { window.localStorage.setItem(MODE_KEY(locale.slice(0, 2)), mode); } catch { /* private mode */ }
  window.dispatchEvent(new CustomEvent(VOICE_EVENT));
}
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

let speakGen = 0; // bumped on every speak/cancel so stale queues stop
let currentAudio: HTMLAudioElement | null = null;
// Remember "neural voice not configured" for the session so we don't add
// a failed request before every single sentence.
let neuralUnavailableUntil = 0;

function stopAll() {
  speakGen++;
  if (currentAudio) { currentAudio.pause(); currentAudio.src = ""; currentAudio = null; }
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

/** Browser-voice delivery, humanised: one sentence at a time with a short
 *  natural pause between, most natural ranked voice, gentle pitch. */
function speakWithBrowser(text: string, full: string, rate: number, opts: SpeakOptions, gen: number) {
  if (!("speechSynthesis" in window)) { opts.onEnd?.(); return false; }
  warmVoices();
  const parts = text.match(/[^.!?…]+[.!?…]+["»”']?|[^.!?…]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [text];  let i = 0;
  let started = false;
  const next = () => {
    if (gen !== speakGen) return; // cancelled / replaced
    if (i >= parts.length) { opts.onEnd?.(); return; }
    const u = new SpeechSynthesisUtterance(parts[i++]);
    u.lang = full;
    const voice = bestVoice(full);
    if (voice) u.voice = voice;
    u.rate = Math.min(1.15, Math.max(0.5, rate));
    u.pitch = 1.02;
    // Watchdog: some browsers never fire onstart/onend (autoplay block,
    // silent synthesis). Without this, callers waiting on onEnd hang
    // forever — the speaking page stayed on "Pip is thinking…" for good.
    const estMs = Math.min(30000, Math.max(4000, (u.text.length * 95) / u.rate + 3000));
    const watchdog = setTimeout(() => {
      if (gen !== speakGen) return;
      try { speechSynthesis.cancel(); } catch { /* noop */ }
      opts.onEnd?.();
    }, estMs);
    u.onstart = () => { if (!started) { started = true; opts.onStart?.(); } };
    u.onend = () => { clearTimeout(watchdog); if (gen === speakGen) setTimeout(next, 140); };
    u.onerror = () => { clearTimeout(watchdog); if (gen === speakGen) (opts.onError ?? opts.onEnd)?.(); };
    speechSynthesis.speak(u);
  };
  next();
  return true;
}

/**
 * Speak `text` in `locale` ("de-DE" | "fr-FR" | "en-GB", or bare "de"/"fr").
 * Human-like official neural voice first (/api/tts, cached server-side);
 * browser's most natural voice as fallback (offline, not configured, or
 * provider error). Saved Slow/Normal speed applies either way.
 * Returns false only when no speech is possible at all (onEnd still fires
 * so flows that wait for speech never hang).
 */
export function speakText(text: string, locale: string, opts: SpeakOptions = {}): boolean {
  const full = locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : locale === "en" ? "en-GB" : locale;
  if (!text?.trim() || typeof window === "undefined") {
    opts.onEnd?.();
    return false;
  }
  if (opts.cancel !== false) stopAll();
  const gen = speakGen;
  // cancel:false = queue after whatever is speaking now (e.g. "listen to
  // the whole dialogue" plays line by line, never overlapping).
  if (opts.cancel === false && (currentAudio || ("speechSynthesis" in window && speechSynthesis.speaking))) {
    const deadline = Date.now() + 25000; // a stuck utterance must never block the queue forever
    const wait = () => {
      if (gen !== speakGen) { opts.onEnd?.(); return; }
      if (currentAudio || ("speechSynthesis" in window && speechSynthesis.speaking)) {
        if (Date.now() < deadline) { setTimeout(wait, 200); return; }
        stopAll(); // previous speech hung (onend never fired) — clear it and go on
      }
      speakText(text, locale, { ...opts, cancel: true });
    };
    setTimeout(wait, 200);
    return true;
  }
  const base = opts.rate ?? 0.9;
  const rate = opts.extraSlow ? Math.min(base, 0.6) : getTtsSpeed() === "slow" ? base * 0.75 : base;

  const useNeural =
    getVoiceMode(full) === "human" &&
    navigator.onLine !== false &&
    Date.now() > neuralUnavailableUntil &&
    ["de", "fr", "en"].includes(full.slice(0, 2));

  if (!useNeural) return speakWithBrowser(text, full, rate, opts, gen);

  const audio = new Audio(
    `/api/tts?lang=${full.slice(0, 2)}&rate=${rate.toFixed(2)}&text=${encodeURIComponent(text.slice(0, 600))}`,
  );
  currentAudio = audio;
  let settled = false;
  const fallback = () => {
    if (settled || gen !== speakGen) return;
    settled = true;
    if (currentAudio === audio) currentAudio = null;
    speakWithBrowser(text, full, rate, opts, gen);
  };
  // Don't leave the learner waiting on a slow network: if the neural
  // voice hasn't started in 6s, speak with the browser voice instead.
  const timer = setTimeout(fallback, 6000);
  let endWatchdog: ReturnType<typeof setTimeout> | undefined;
  audio.onplaying = () => {
    settled = true; clearTimeout(timer);
    if (gen === speakGen) opts.onStart?.();
    const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration * 1000 + 3000 : 20000;
    endWatchdog = setTimeout(() => { // onended never fired: unblock caller
      if (gen !== speakGen) return;
      try { audio.pause(); } catch { /* noop */ }
      if (currentAudio === audio) currentAudio = null;
      opts.onEnd?.();
    }, Math.min(40000, dur));
  };
  audio.onended = () => { clearTimeout(timer); clearTimeout(endWatchdog); if (gen === speakGen) opts.onEnd?.(); };
  audio.onerror = () => {
    clearTimeout(timer); clearTimeout(endWatchdog);
    // 501 = provider not configured yet: stop asking for a while.
    neuralUnavailableUntil = Date.now() + 30 * 60_000;
    fallback();
  };
  audio.play().catch(() => { clearTimeout(timer); fallback(); });
  return true;
}
