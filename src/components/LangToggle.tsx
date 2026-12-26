"use client";
import { AVAILABLE_LANGUAGES } from "@/lib/choice";
import Icon from "@/components/Icon";

export type Lang = "de" | "fr";

/**
 * ONE main language for everyone (Dev, 2026-12-25) — guests too.
 * There is NO side-by-side German/French toggle anywhere. A guest picks
 * one main language once (saved on this device); changing it is an
 * explicit switch through this same picker, exactly like a logged-in
 * learner switching in Menu -> Settings -> Learning.
 */
export function MainLanguagePicker({
  onPick,
  current,
}: {
  onPick: (l: Lang) => void;
  current?: Lang | null;
}) {
  return (
    <div className="mx-auto max-w-2xl py-12">
      <p className="eyebrow"><Icon name="fox" /> One main language</p>
      <h1 className="display mb-2 text-[1.65rem] font-extrabold leading-tight sm:text-4xl">
        What do you want to study?
      </h1>
      <p className="mb-8 text-ink/60">
        Pick your <b>one</b> main language. Everything shows only that
        language — no mixing. You can switch later, and your progress in
        each language is saved separately.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {AVAILABLE_LANGUAGES.map((l) => (
          <button
            key={l.code}
            onClick={() => onPick(l.code as Lang)}
            className={`card card-hover min-h-[120px] text-left transition hover:border-brand ${
              current === l.code ? "!border-brand ring-2 ring-brand/30" : ""
            }`}
          >
            <p className="display mb-2 text-2xl font-extrabold">
              <Icon name={l.flag} /> {l.name}
            </p>
            <p className="text-sm text-ink/60">
              Full serial path: Pre-A1 → A1 → A2 → B1, lessons, games,
              flashcards, quiz and speaking with Pip.
            </p>
            <p className="mt-4 font-semibold text-brand">
              {current === l.code ? "Your main language " : `Learn ${l.name}`}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Small "main language + explicit change" chip for guests only.
 *  Logged-in learners switch in Settings -> Learning, so they see no chip. */
export function GuestLanguageChip({
  lang,
  onChange,
}: {
  lang: Lang;
  onChange: () => void;
}) {
  const label = AVAILABLE_LANGUAGES.find((l) => l.code === lang);
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3.5 py-1.5 text-sm font-semibold">
      <Icon name={label?.flag} /> {label?.name}
      <button onClick={onChange} className="font-bold text-brand hover:underline">
        Change
      </button>
    </span>
  );
}
