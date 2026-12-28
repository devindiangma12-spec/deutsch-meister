"use client";
import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import Mascot from "@/components/Mascot";
import { useRouter } from "next/navigation";
import Link from "next/link";

/* Auth screens follow Dev's mockup (2026-12-28): white clean canvas,
   DeuFra logo (Deu ink, Fra red), big Pip, rounded icon inputs,
   red primary button, blue accent for selected state. Same design
   language as the rest of the site/app. */
function Logo() {
  return (
    <p className="font-display text-[2rem] font-extrabold leading-none tracking-tight" aria-label="DeuFra">
      Deu<span className="text-brand">Fra</span>
    </p>
  );
}

function Flag({ lang }: { lang: "de" | "fr" }) {
  return lang === "de" ? (
    <span className="block h-9 w-14 overflow-hidden rounded-md border border-ink/10" aria-hidden>
      <span className="block h-1/3 bg-[#151515]" /><span className="block h-1/3 bg-[#dd0000]" /><span className="block h-1/3 bg-[#ffcc00]" />
    </span>
  ) : (
    <span className="flex h-9 w-14 overflow-hidden rounded-md border border-ink/10" aria-hidden>
      <span className="h-full w-1/3 bg-[#0055a4]" /><span className="h-full w-1/3 bg-white" /><span className="h-full w-1/3 bg-[#ef4135]" />
    </span>
  );
}

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [lang, setLang] = useState<"de" | "fr">("de");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [needsVerify, setNeedsVerify] = useState(false);
  const [busy, setBusy] = useState(false);
  const register = mode === "register";

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => {
      if (d.user) router.replace(d.user.languageChoice ? "/dashboard" : "/choose-language");
    }).catch(() => {});
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setNotice("");
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, ...(register ? { languageChoice: lang } : {}) }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (data.needsVerification) { setNeedsVerify(true); setNotice(data.message || data.error || "Verify your email to continue."); if (!res.ok) setError(""); return; }
    if (!res.ok) { setError(data.error || "Something went wrong."); return; }
    router.push(data.user?.languageChoice ? "/dashboard" : "/choose-language");
    router.refresh();
  }

  const field = "relative block";
  const inputCls = "input !rounded-2xl !border !border-ink/15 py-3.5 !pl-11 !pr-11 shadow-none focus:!border-bleu focus:!ring-bleu/15";
  const iconCls = "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/45";

  return (
    <div className="mx-auto w-full max-w-[26rem] px-1 py-8 sm:py-12">
      {register ? (
        <div className="flex items-start justify-between gap-3">
          <div>
            <Logo />
            <h1 className="display mt-6 text-[1.7rem]">Create account</h1>
            <p className="mt-1.5 max-w-[15rem] text-[0.95rem] font-semibold leading-snug text-ink/60">
              Start learning with Pip in just a minute.
            </p>
          </div>
          <div className="shrink-0 rounded-full bg-bleu-soft p-1">
            <Mascot size={104} interactive={false} />
          </div>
        </div>
      ) : (
        <div className="text-center">
          <div className="text-left"><Logo /></div>
          <div className="mx-auto mt-2 w-fit rounded-full bg-bleu-soft p-2">
            <Mascot size={168} interactive={false} />
          </div>
          <h1 className="display mt-3 text-[1.9rem]">Welcome back</h1>
          <p className="mx-auto mt-1.5 max-w-[19rem] text-[0.95rem] font-semibold leading-snug text-ink/60">
            Log in to continue learning German or French with Pip.
          </p>
        </div>
      )}

      <form onSubmit={submit} className="mt-7 space-y-3.5">
        {register && (
          <div>
            <span className="mb-1.5 block text-sm font-extrabold">Name</span>
            <label className={field}>
              <span className={iconCls}><Icon name="person" className="h-[19px] w-[19px]" /></span>
              <input className={inputCls} placeholder="Your name" value={name} autoComplete="name"
                onChange={(e) => setName(e.target.value)} required />
            </label>
          </div>
        )}
        <div>
          {register && <span className="mb-1.5 block text-sm font-extrabold">Email</span>}
          <label className={field}>
            <span className={iconCls}><Icon name="mail" className="h-[19px] w-[19px]" /></span>
            <input className={inputCls} type="email" placeholder={register ? "you@example.com" : "Email address"}
              value={email} autoComplete="email" onChange={(e) => setEmail(e.target.value)} required />
          </label>
        </div>
        <div>
          {register && <span className="mb-1.5 block text-sm font-extrabold">Password</span>}
          <label className={field}>
            <span className={iconCls}><Icon name="lock" className="h-[19px] w-[19px]" /></span>
            <input className={inputCls} type={showPw ? "text" : "password"}
              placeholder={register ? "Create a password" : "Password"}
              value={password} autoComplete={register ? "new-password" : "current-password"}
              onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            <button type="button" aria-label={showPw ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/45 hover:text-ink"
              onClick={() => setShowPw(!showPw)}>
              <Icon name="eye" className="h-[19px] w-[19px]" />
            </button>
          </label>
        </div>

        {!register && (
          <p className="text-right text-sm">
            <Link className="font-bold text-bleu hover:underline" href="/forgot-password">Forgot password?</Link>
          </p>
        )}

        {register && (
          <div>
            <span className="mb-1.5 block text-sm font-extrabold">Main language</span>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Main language">
              {([["de", "German", "Deutsch"], ["fr", "French", "Français"]] as const).map(([code, label, native]) => (
                <button key={code} type="button" role="radio" aria-checked={lang === code}
                  onClick={() => setLang(code)}
                  className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 bg-[var(--surface)] px-3 py-3.5 transition ${
                    lang === code ? "border-bleu bg-bleu-soft/50" : "border-ink/10 hover:border-ink/25"}`}>
                  {lang === code && (
                    <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-bleu text-white">
                      <Icon name="check" className="h-3 w-3" />
                    </span>
                  )}
                  <Flag lang={code} />
                  <span className="mt-1 font-display text-base font-extrabold leading-none">{label}</span>
                  <span className="text-xs font-semibold text-ink/50">{native}</span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm font-semibold text-ink/60">
              Use your real email — we send a verification link, and your account activates only after you open it.
            </p>
          </div>
        )}

        {error && <p className="rounded-2xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
        {notice && <p className="rounded-2xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{notice}</p>}
        {needsVerify && (
          <button type="button" className="btn-ghost w-full !rounded-2xl" disabled={busy} onClick={async () => {
            setBusy(true);
            const r = await fetch("/api/auth/resend-verification", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
            const d = await r.json().catch(() => ({})); setBusy(false);
            setNotice(d.message || "If that email is waiting for verification, a new link is on its way.");
          }}>Resend verification email</button>
        )}
        <button className="btn-primary w-full !rounded-2xl py-3.5 text-[1.05rem]" disabled={busy}>
          {busy ? "Please wait…" : register ? "Sign up" : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-center text-[0.95rem] font-semibold text-ink/70">
        {register ? (
          <>Already have an account? <Link className="font-extrabold text-brand hover:underline" href="/login">Log in</Link></>
        ) : (
          <>Don&apos;t have an account?<br /><Link className="font-extrabold text-brand hover:underline" href="/register">Create account</Link></>
        )}
      </p>
      {register ? (
        <p className="mt-4 text-center text-xs font-semibold leading-relaxed text-ink/45">
          By signing up you agree to our<br />
          <span className="underline underline-offset-2">Terms &amp; Privacy Policy</span>.
        </p>
      ) : (
        <p className="mt-8 text-center text-xs font-bold tracking-wide text-ink/40">
          German &nbsp;•&nbsp; French &nbsp;•&nbsp; Pre-A1 to C2
        </p>
      )}
    </div>
  );
}
