"use client";
import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [needsVerify, setNeedsVerify] = useState(false);
  const [busy, setBusy] = useState(false);

  // Already logged in? Straight to your ID/dashboard, never the landing flow.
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
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (data.needsVerification) { setNeedsVerify(true); setNotice(data.message || data.error || "Verify your email to continue."); if (!res.ok) setError(""); return; }
    if (!res.ok) { setError(data.error || "Something went wrong."); return; }
    // First login (or pre-choice account): ask for the one main language once.
    // Returning learners go straight to their dashboard and Continue points.
    router.push(data.user?.languageChoice ? "/dashboard" : "/choose-language");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md py-16">
      <p className="eyebrow"><Icon name="fox" /> DeuFra</p>
      <h1 className="display mb-8 text-[1.65rem] font-extrabold leading-tight sm:text-4xl">
        {mode === "register" ? "Create your account" : "Welcome back"}
      </h1>
      <form onSubmit={submit} className="card space-y-4">
        {mode === "register" && (
          <label className="block">
            <span className="mb-1 block text-sm font-bold">Name</span>
            <input className="input" placeholder="Your name" value={name}
              onChange={(e) => setName(e.target.value)} required />
          </label>
        )}
        <label className="block">
          <span className="mb-1 block text-sm font-bold">Email</span>
          <input className="input" type="email" placeholder="Email" value={email}
            onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-bold">Password</span>
          <input className="input" type="password" placeholder="Password (8+ characters)"
            value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
        </label>
        {mode === "register" && (
          <p className="text-sm text-ink/60">Use your real email — we send a verification link, and your account activates only after you open it.</p>
        )}
        {mode === "login" && (
          <p className="text-right text-sm"><Link className="font-semibold text-brand" href="/forgot-password">Forgot password?</Link></p>
        )}
        {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
        {notice && <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-800">{notice}</p>}
        {needsVerify && (
          <button type="button" className="btn-ghost w-full" disabled={busy} onClick={async () => {
            setBusy(true);
            const r = await fetch("/api/auth/resend-verification", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
            const d = await r.json().catch(() => ({})); setBusy(false);
            setNotice(d.message || "If that email is waiting for verification, a new link is on its way.");
          }}>Resend verification email</button>
        )}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Please wait…" : mode === "register" ? "Create account" : "Log in"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-ink/60">
        {mode === "register" ? (
          <>Already have an account? <Link className="font-semibold text-brand" href="/login">Log in</Link></>
        ) : (
          <>New here? <Link className="font-semibold text-brand" href="/register">Create free account</Link></>
        )}
      </p>
    </div>
  );
}
