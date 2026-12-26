"use client";
import { useCallback, useEffect, useState } from "react";
import Icon from "@/components/Icon";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LANG_LABEL } from "@/lib/choice";
import type { LangCode } from "@/lib/content";
import Mascot from "@/components/Mascot";

/**
 * "What you learned" (Dev, 2026-12-25): Progress no longer repeats the
 * Dashboard's XP / streak / lesson stats. This page is the can-do
 * portfolio — the real things you can now do in your one main language,
 * unit by unit, plus what is still ahead — with the unit-wise map
 * (level → unit tiles, current unit card) so every can-do sits in its
 * unit. XP/streak numbers live on the Dashboard.
 */
const LEVEL_ORDER = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];
const unitLabel = (n: number) => (n === 0 ? "Start unit" : `Unit ${n}`);

function UnitMapCard({ lang, s }: { lang: LangCode; s: any }) {
  const units: any[] = s.units ?? [];
  const levels: any[] = s.levels ?? [];
  const cur = s.currentUnit;
  if (!units.length) return null;
  return (
    <div className="card mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title"><Icon name="map" /> Your units</h2>
        <p className="text-xs font-semibold text-ink/50"><Icon name="check" /> done · <Icon name="play" /> you are here · <Icon name="lock" /> locked</p>
      </div>
      {cur && (
        <div className="mt-3 rounded-3xl border border-red-200 bg-red-50/60 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip chip-on"><Icon name="play" /> You are here</span>
            <span className="chip">{cur.level}</span>
            <p className="font-display text-xl font-extrabold">{unitLabel(cur.unitNumber)}</p>
          </div>
          <p className="mt-1 font-bold">{cur.unitTitle}</p>
          <div className="mt-3 flex items-center gap-3">
            <div className="progress flex-1">
              <div style={{ width: `${cur.total ? Math.round((cur.done / cur.total) * 100) : 0}%` }} />
            </div>
            <p className="shrink-0 text-sm font-extrabold">{cur.done}/{cur.total} lessons</p>
          </div>
          {s.nextLesson && (
            <p className="mt-2 text-sm text-ink/60">
              Next lesson: <b className="text-ink">{s.nextLesson.role}</b>
            </p>
          )}
          <Link href={cur.href} className="btn-ghost mt-3 min-h-[48px] w-full px-4">
            <Icon name="map" /> See this unit on my path
          </Link>
        </div>
      )}
      <div className="mt-4 space-y-2">
        {levels.map((lv: any) => (
          <div key={lv.level} className="flex items-center gap-2">
            <Link href={lv.href}
              className="w-14 shrink-0 text-sm font-extrabold text-ink/70 hover:text-brand"
              aria-label={`${lv.label}: ${lv.done} of ${lv.total} lessons done — see on the path`}>
              {lv.level}
              <span className="block text-[11px] font-bold text-ink/40">{lv.done}/{lv.total}</span>
            </Link>
            <div className="flex flex-1 gap-1.5">
              {units.filter((u) => u.level === lv.level).map((u) => (
                <Link key={u.unitNumber} href={u.href}
                  className={`unit-tile unit-tile-${u.state}`}
                  title={`${unitLabel(u.unitNumber)}: ${u.unitTitle} — ${u.done}/${u.total} lessons`}
                  aria-label={`${unitLabel(u.unitNumber)}: ${u.unitTitle}, ${u.done} of ${u.total} lessons done${u.state === "locked" ? ", locked" : u.state === "current" ? ", you are here" : ", done"}`}>
                  {u.state === "done" ? <Icon name="check" /> : u.unitNumber === 0 ? <Icon name="sprout" /> : u.unitNumber}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Link href={`/learn/lessons?lang=${lang}`} className="mt-3 inline-block text-sm font-semibold text-brand">
        See the full unit path
      </Link>
    </div>
  );
}

function CanDoGroups({ items, done }: { items: any[]; done: boolean }) {
  return (
    <div className="space-y-5">
      {LEVEL_ORDER.map((level) => {
        const rows = items.filter((c) => (c.level ?? "A1") === level);
        if (!rows.length) return null;
        return (
          <div key={level}>
            <p className="mb-2 text-sm font-black uppercase tracking-wide text-ink/45">{level}</p>
            <ul className="space-y-3">
              {rows.map((c) => (
                <li key={c.unit} className={`flex gap-3 ${done ? "" : "text-ink/60"}`}>
                  <span aria-hidden="true">{done ? <Icon name="check" /> : ""}</span>
                  <span>
                    {done ? <b>{c.canDo}</b> : c.canDo}
                    <span className={`block text-sm ${done ? "text-ink/50" : "text-ink/40"}`}>
                      {c.href ? (
                        <Link href={c.href} className="font-semibold text-brand hover:underline">
                          {unitLabel(c.unitNumber)} · {c.unitTitle}
                        </Link>
                      ) : c.unit}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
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

  if (!data) return <p className="py-16 text-center text-ink/50">Loading what you learned… <Icon name="fox" /> </p>;
  const lang: LangCode = data.chosenLangs?.[0] ?? data.languageChoice;
  const s = data[lang];
  const canDos: { unit: string; canDo: string; achieved: boolean }[] = s.canDos ?? [];
  const achieved = canDos.filter((c) => c.achieved);
  const ahead = canDos.filter((c) => !c.achieved);

  return (
    <div className="mx-auto max-w-2xl py-12">
      <p className="eyebrow"><Icon name="books" /> <Icon name={LANG_LABEL[lang].flag} /> {LANG_LABEL[lang].name} · what you learned</p>
      <h1 className="display text-[1.65rem] font-extrabold leading-tight sm:text-4xl">Things you can do now</h1>
      <p className="mt-1 text-sm text-ink/50">
        Real things you can say and do — not points. Your XP, streak and
        next lesson live on the <Link href="/dashboard" className="font-semibold text-brand">Dashboard</Link>.
      </p>

      <div className="card card-tint mt-6 flex flex-wrap items-center gap-5">
        <Mascot size={104} lang={lang}
          mood={achieved.length ? "celebrate" : "encourage"}
          message={achieved.length
            ? `You can do ${achieved.length} new thing${achieved.length === 1 ? "" : "s"}! `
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
              <Icon name="play" /> Continue — {s.nextLesson.unit}
            </Link>
          )}
        </div>
      </div>

      <div className="card mt-6">
        <h2 className="section-title mb-2"><Icon name="crown" /> Mastery — proven, not just clicked</h2>
        <p className="text-sm font-semibold text-ink/60">
          Mastery = lessons done + Boss beaten + memory reviews passed over
          1/3/7/14/30 days. <Icon name="star" /> {s.review?.mastered ?? 0} items truly learned
          (30-day check passed) · <Icon name="crown" /> {s.bossPassed ?? 0} Boss levels beaten.
          {s.review?.due > 0 && (
            <> <Link href={`/learn/review?lang=${lang}`} className="font-extrabold text-brand">
              <Icon name="star" /> {s.review.due} due today — 2-minute review</Link></>
          )}
        </p>
        <div className="mt-3 space-y-1.5">
          {(s.levels ?? []).map((lv: any) => (
            <div key={lv.level} className="flex items-center gap-3 text-sm font-bold">
              <span className="w-14 shrink-0">{lv.level}</span>
              <div className="progress flex-1"><div style={{ width: `${lv.masteryPct ?? 0}%` }} /></div>
              <span className="w-12 shrink-0 text-right">{lv.masteryPct ?? 0}%</span>
            </div>
          ))}
        </div>
      </div>

      <UnitMapCard lang={lang} s={s} />

      {achieved.length > 0 && (
        <div className="card mt-6">
          <h2 className="section-title mb-3"><Icon name="check" /> I can…</h2>
          <CanDoGroups items={achieved} done />
        </div>
      )}

      {ahead.length > 0 && (
        <div className="card mt-6">
          <h2 className="section-title mb-3"> Coming next — you will be able to…</h2>
          <CanDoGroups items={ahead} done={false} />
        </div>
      )}
    </div>
  );
}
