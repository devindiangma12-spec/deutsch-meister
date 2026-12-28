"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/Icon";
function Form() {
  const token = useSearchParams().get("token") || "";
  const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  useEffect(() => {
    fetch("/api/auth/verify-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) })
      .then(async (r) => { const d = await r.json().catch(() => ({}));
        if (!r.ok) setErr(d.error || "This verification link is not valid."); else setMsg(d.message || "Email verified."); })
      .catch(() => setErr("Something went wrong. Please try the link again."));
  }, [token]);
  return (<div className="mx-auto max-w-md py-16">
    <p className="eyebrow"><Icon name="fox" /> DeuFra</p>
    <h1 className="display mb-8 text-[1.65rem] font-extrabold leading-tight sm:text-4xl">Verify your email</h1>
    <div className="card space-y-4">
      {!msg && !err && <p className="text-sm">Verifying…</p>}
      {err && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{err}</p>}
      {msg && <p className="rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-800">{msg}</p>}
    </div>
    <p className="mt-6 text-center text-sm text-ink/60"><Link className="font-semibold text-brand" href="/login">Go to log in</Link></p>
  </div>); }
export default function Page() { return <Suspense><Form /></Suspense>; }
