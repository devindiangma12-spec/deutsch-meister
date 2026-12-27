"use client";
import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { useRouter } from "next/navigation";
import { AVAILABLE_LANGUAGES, type LanguageChoice } from "@/lib/choice";

const OPTIONS = AVAILABLE_LANGUAGES.map((l) => ({
  choice: l.code, flag: l.flag, name: l.name,
  detail: `Full serial path in ${l.name}: Pre-A1 on-ramp → A1 units 1–8 → A2 units 9–16 → B1 units 17–24, native real-life track, flashcards, quizzes and speaking practice.`,
}));

/**
 * Asked once after login/register: pick your ONE main language. It is saved
 * on the account and every login continues it exactly where you left off.
 * To learn another language later: Menu → Settings → Learning (progress is
 * saved separately per language, so switching back resumes).
 */
export default function ChooseLanguage() {
  const router = useRouter();
  const [current, setCurrent] = useState<LanguageChoice | null>(null);
  const [busy, setBusy] = useState<LanguageChoice | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => {
      const d = await r.json().catch(() => ({}));
      if (!d.user) { router.push("/login"); return; }
      setCurrent(d.user.languageChoice ?? null);
    });
  }, [router]);

  async function pick(choice: LanguageChoice) {
    setBusy(choice); setError("");
    const res = await fetch("/api/profile/language-choice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ choice }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) { setError(data.error || "Something went wrong."); return; }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl py-16">
      <p className="eyebrow"><Icon name="fox" /> One main language</p>
      <h1 className="display mb-2 text-[1.65rem] font-extrabold leading-tight sm:text-4xl">What do you want to study?</h1>
      <p className="mb-8 text-ink/60">
        Pick your one main language. Every login continues it exactly where you
        left off. Want another language later? Switch in Menu → Settings →
        Learning — your progress in each language is saved separately.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {OPTIONS.map((o) => (
          <button key={o.choice} onClick={() => pick(o.choice)} disabled={busy !== null}
            className={`card card-hover text-left transition hover:border-brand ${current === o.choice ? "!border-brand ring-2 ring-brand/30" : ""}`}>
            <p className="display mb-2 flex items-center gap-2 text-xl font-extrabold"><Icon name={o.flag} /> {o.name}</p>
            <p className="text-sm text-ink/60">{o.detail}</p>
            <p className="mt-4 font-semibold text-brand">
              {busy === o.choice ? "Saving…" : current === o.choice ? "Current main language " : "Choose"}
            </p>
          </button>
        ))}
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
