"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LANG_LABEL } from "@/lib/choice";
import type { LangCode } from "@/lib/content";
import Mascot from "@/components/Mascot";

/**
 * "What you learned" (Dev, 2026-12-25): Progress no longer repeats the
 * Dashboard's XP / streak / lesson stats. This page is ONLY the can-do
 * portfolio — the real things you can now do in your one main language,
 * unit by unit, plus what is still ahead. Numbers live on the Dashboard.
 */
export default function Progress() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/dashboard");
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json();
    if (!d.languageChoice) { router.replace("/choose-language"); return; }
    setData(d);
  }, [router]);
  useEffect(() => { load(); }, [load]);

  if (!data) return <p className="py-16 text-center text-ink/50">Loading what you learned… 🦊</p>;
  const lang: LangCode = data.chosenLangs?.[0] ?? data.languageChoice;
  const s = data[lang];
  const canDos: { unit: string; canDo: string; achieved: boolean }[] = s.canDos ?? [];
  const achieved = canDos.filter((c) => c.achieved);
  const ahead = canDos.filter((c) => !c.achieved);

  return (
    <div className="mx-auto max-w-2xl py-12">
      <p className="eyebrow">📚 {LANG_LABEL[lang].flag} {LANG_LABEL[lang].name} · what you learned</p>
      <h1 className="display text-3xl font-extrabold sm:text-4xl">Things you can do now</h1>
      <p className="mt-1 text-sm text-ink/50">
        Real things you can say and do — not points. Your XP, streak and
        next lesson live on the <Link href="/dashboard" className="font-semibold text-brand">Dashboard</Link>.
      </p>

      <div className="card card-tint mt-6 flex flex-wrap items-center gap-5">
        <Mascot size={104} lang={lang}
          mood={achieved.length ? "celebrate" : "encourage"}
          message={achieved.length
            ? `You can do ${achieved.length} new thing${achieved.length === 1 ? "" : "s"}! 🎉`
            : "Finish a unit and your first can-do appears here!"} />
        <div className="min-w-[200px] flex-1">
          <p className="font-display text-xl font-extrabold">
            {achieved.length} of {canDos.length} can-dos achieved
          </p>
          <div className="progress mt-2">
            <div style={{ width: `${canDos.length ? Math.round((achieved.length / canDos.length) * 100) : 0}%` }} />
          </div>
          {s.nextLesson && (
            <Link href={s.nextLesson.href} className="btn-primary mt-3">
              ▶ Continue — {s.nextLesson.unit}
            </Link>
          )}
        </div>
      </div>

      {achieved.length > 0 && (
        <div className="card mt-6">
          <h2 className="section-title mb-3">✅ I can…</h2>
          <ul className="space-y-3">
            {achieved.map((c) => (
              <li key={c.unit} className="flex gap-3">
                <span aria-hidden="true">✅</span>
                <span>
                  <b>{c.canDo}</b>
                  <span className="block text-sm text-ink/50">{c.unit}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {ahead.length > 0 && (
        <div className="card mt-6">
          <h2 className="section-title mb-3">🔜 Coming next — you will be able to…</h2>
          <ul className="space-y-3">
            {ahead.map((c) => (
              <li key={c.unit} className="flex gap-3 text-ink/60">
                <span aria-hidden="true">⬜</span>
                <span>
                  {c.canDo}
                  <span className="block text-sm text-ink/40">{c.unit}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
