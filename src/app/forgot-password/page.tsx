"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
export default function Page() {
  const [email, setEmail] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) { e.preventDefault(); setBusy(true);
    const r = await fetch("/api/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const d = await r.json().catch(() => ({})); setBusy(false);
    setMsg(d.message || d.error || "If that email has a DeuFra account, a reset link is on its way."); }
  return (<div className="mx-auto max-w-md py-16">
    <p className="eyebrow"><Icon name="fox" /> DeuFra</p>
    <h1 className="display mb-8 text-[1.65rem] font-extrabold leading-tight sm:text-4xl">Forgot password?</h1>
    <form onSubmit={submit} className="card space-y-4">
      <label className="block"><span className="mb-1 block text-sm font-bold">Email</span>
        <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      {msg && <p className="rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-800">{msg}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Please wait…" : "Send reset link"}</button>
    </form>
    <p className="mt-6 text-center text-sm text-ink/60">Remembered it? <Link className="font-semibold text-brand" href="/login">Log in</Link></p>
  </div>); }
