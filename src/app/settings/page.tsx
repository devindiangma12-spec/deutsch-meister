"use client";
import { useEffect, useState } from "react";
import Skeleton from "@/components/Skeleton";
import Icon from "@/components/Icon";
import { useRouter } from "next/navigation";
import { AVAILABLE_LANGUAGES, type LanguageChoice } from "@/lib/choice";

/**
 * Settings. Account details + Learning: the ONE place to switch the main
 * learning language (Dev, 2026-12-25 — no Both, no top-corner switcher).
 * Future languages appear here automatically via AVAILABLE_LANGUAGES.
 * Progress is saved separately per language, so switching back resumes
 * exactly where that language was left.
 */
export default function Settings() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [busy, setBusy] = useState<LanguageChoice | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => {
      const d = await r.json().catch(() => ({}));
      if (!d.user) { router.push("/login"); return; }
      setUser(d.user);
    });
  }, [router]);

  async function switchTo(choice: LanguageChoice) {
    if (user?.languageChoice === choice) return;
    setBusy(choice); setError(""); setSaved("");
    const res = await fetch("/api/profile/language-choice", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ choice }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) { setError(data.error || "Something went wrong."); return; }
    setUser((u: any) => ({ ...u, languageChoice: choice }));
    const name = AVAILABLE_LANGUAGES.find((l) => l.code === choice)?.name;
    setSaved(`${name} is now your main language. Your other progress stays saved.`);
    router.refresh();
  }

  if (!user) return <Skeleton variant="form" label="Loading settings" />;
  const current = AVAILABLE_LANGUAGES.find((l) => l.code === user.languageChoice);

  return (
    <div className="mx-auto max-w-2xl py-12">
      <p className="eyebrow"><Icon name="gear" /> Your account</p>
      <h1 className="display mb-8 text-[1.65rem] font-extrabold leading-tight sm:text-4xl">Settings</h1>

      <section className="card mb-6">
        <h2 className="section-title mb-3">Account</h2>
        <dl className="grid gap-2 text-sm">
          <div className="flex justify-between"><dt className="text-ink/50">Name</dt><dd className="font-semibold">{user.name}</dd></div>
          <div className="flex justify-between"><dt className="text-ink/50">Email</dt><dd className="font-semibold">{user.email}</dd></div>
        </dl>
      </section>

      <section className="card">
        <h2 className="section-title mb-1">Learning</h2>
        <p className="mb-5 text-sm text-ink/60">
          You learn <b>one main language</b> at a time
          {current ? <> — right now <b><Icon name={current.flag} /> {current.name}</b></> : null}.
          Switch here whenever you want; progress in each language is saved
          separately, so switching back continues exactly where you left it.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {AVAILABLE_LANGUAGES.map((l) => {
            const isCurrent = user.languageChoice === l.code;
            return (
              <button key={l.code} onClick={() => switchTo(l.code)} disabled={busy !== null || isCurrent}
                className={`card-hover rounded-2xl border-2 p-5 text-left transition ${isCurrent ? "border-brand ring-2 ring-brand/30" : "border-ink/10 hover:border-brand"}`}>
                <p className="display text-lg font-extrabold"><Icon name={l.flag} /> {l.name}</p>
                <p className="mt-1 text-sm font-semibold text-brand">
                  {busy === l.code ? "Switching…" : isCurrent ? "Main language " : `Switch to ${l.name}`}
                </p>
              </button>
            );
          })}
        </div>
        {saved && <p className="mt-4 rounded-xl bg-green-50 px-4 py-2 text-sm font-semibold text-green-800">{saved} <button className="underline" onClick={() => router.push("/dashboard")}>Go to dashboard</button></p>}
        {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      </section>
    </div>
  );
}
