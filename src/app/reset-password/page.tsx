"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/Icon";
function Form() {
  const token = useSearchParams().get("token") || "";
  const [password, setPassword] = useState(""); const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) { e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/auth/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
    const d = await r.json().catch(() => ({})); setBusy(false);
    if (!r.ok) { setErr(d.error || "Something went wrong."); return; } setMsg(d.message || "Password changed."); }
  return (<div className="mx-auto max-w-md py-16">
    <p className="eyebrow"><Icon name="fox" /> DeuFra</p>
    <h1 className="display mb-8 text-[1.65rem] font-extrabold leading-tight sm:text-4xl">Set a new password</h1>
    <form onSubmit={submit} className="card space-y-4">
      <label className="block"><span className="mb-1 block text-sm font-bold">New password</span>
        <input className="input" type="password" placeholder="Password (8+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} /></label>
      {err && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{err}</p>}
      {msg && <p className="rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-800">{msg}</p>}
      <button className="btn-primary w-full" disabled={busy || !!msg}>{busy ? "Please wait…" : "Set new password"}</button>
    </form>
    <p className="mt-6 text-center text-sm text-ink/60"><Link className="font-semibold text-brand" href="/login">Go to log in</Link></p>
  </div>); }
export default function Page() { return <Suspense><Form /></Suspense>; }
