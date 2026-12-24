"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { LanguageChoice } from "@/lib/choice";

const OPTIONS: { choice: LanguageChoice; title: string; detail: string }[] = [
  { choice: "de", title: "🇩🇪 German only", detail: "Full serial path: Pre-A1 on-ramp → A1 units, native real-life track, flashcards and quizzes — all in German." },
  { choice: "fr", title: "🇫🇷 French only", detail: "Full serial path: Pre-A1 on-ramp → A1 units, native real-life track, flashcards and quizzes — all in French." },
  { choice: "both", title: "🇩🇪🇫🇷 Both, side by side", detail: "German and French together, each with its own lessons, XP, streak and resume point. One never disturbs the other." },
];

/**
 * Asked once after login/register (and changeable later from the dashboard):
 * what do you want to study? The choice is saved on the account, and every
 * login continues each chosen language exactly where it was left.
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
      <h1 className="mb-2 text-3xl font-extrabold">What do you want to study?</h1>
      <p className="mb-8 text-ink/60">
        Pick your main language, or run both side by side. The other language keeps
        running in the background too — switch to it any time from the top corner,
        its progress is always saved. Every login continues exactly where you left off.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        {OPTIONS.map((o) => (
          <button key={o.choice} onClick={() => pick(o.choice)} disabled={busy !== null}
            className={`card text-left transition hover:border-brand ${current === o.choice ? "!border-brand ring-2 ring-brand/30" : ""}`}>
            <p className="mb-2 text-lg font-extrabold">{o.title}</p>
            <p className="text-sm text-ink/60">{o.detail}</p>
            <p className="mt-4 font-semibold text-brand">
              {busy === o.choice ? "Saving…" : current === o.choice ? "Current choice ✓" : "Choose →"}
            </p>
          </button>
        ))}
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
