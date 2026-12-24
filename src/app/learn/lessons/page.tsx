"use client";
import { useCallback, useEffect, useState } from "react";
import LangToggle, { type Lang } from "@/components/LangToggle";

export default function Lessons() {
  const [lang, setLang] = useState<Lang>("de");
  const [lessons, setLessons] = useState<any[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/lessons?lang=${lang}`);
    const d = await r.json();
    setLessons(d.lessons);
  }, [lang]);
  useEffect(() => { load(); }, [load]);

  async function complete(id: string) {
    const r = await fetch("/api/lessons", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: id }),
    });
    if (r.status === 401) { window.location.href = "/login"; return; }
    load();
  }

  const doneCount = lessons.filter((l) => l.completed).length;
  return (
    <div className="mx-auto max-w-3xl py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Lessons</h1>
        <LangToggle lang={lang} setLang={setLang} />
      </div>
      <p className="mb-6 text-sm text-ink/50">{doneCount} of {lessons.length} lessons completed</p>
      <div className="space-y-3">
        {lessons.map((l, idx) => (
          <div key={l.id}>
          {(idx === 0 || lessons[idx - 1].module !== l.module) && (
            <div className="mb-1 mt-6 flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand font-extrabold text-white">
                {lessons.slice(0, idx + 1).filter((x, i, a) => i === 0 || a[i - 1].module !== x.module).length}
              </span>
              <div>
                <p className="font-extrabold">Unit: {l.module}</p>
                <p className="text-xs text-ink/50">
                  {lessons.filter((x) => x.module === l.module && x.completed).length}/
                  {lessons.filter((x) => x.module === l.module).length} lessons done · {l.level}
                </p>
              </div>
            </div>
          )}
          <div className="card !p-0 overflow-hidden">
            <button className="flex w-full items-center justify-between px-6 py-4 text-left"
              onClick={() => setOpen(open === l.id ? null : l.id)}>
              <span>
                <span className="mr-2 rounded-full bg-ink/5 px-2 py-0.5 text-xs font-bold">{l.level}</span>
                <span className="font-bold">{l.title}</span>
                <span className="block text-sm text-ink/50">{l.module}</span>
              </span>
              <span>{l.completed ? "✅" : open === l.id ? "▲" : "▼"}</span>
            </button>
            {open === l.id && (
              <div className="border-t border-ink/10 px-6 py-5">
                {l.body && <p className="mb-4 text-ink/80">{l.body}</p>}
                {l.rules?.length > 0 && (
                  <ul className="mb-4 list-disc space-y-1 pl-5 text-sm text-ink/70">
                    {l.rules.map((r: string, i: number) => <li key={i}>{r}</li>)}
                  </ul>
                )}
                {l.examples?.length > 0 && (
                  <div className="mb-5 space-y-2">
                    {l.examples.map((ex: any, i: number) => (
                      <p key={i} className="rounded-xl bg-paper px-4 py-2 text-sm">
                        <span className="font-semibold">{ex.german || ex.french}</span>
                        <span className="text-ink/50"> — {ex.english}</span>
                      </p>
                    ))}
                  </div>
                )}
                <button className={l.completed ? "btn-ghost" : "btn-primary"}
                  onClick={() => complete(l.id)} disabled={!!l.completed}>
                  {l.completed ? "Completed ✓" : "Mark complete (+20 XP)"}
                </button>
              </div>
            )}
          </div>
          </div>
        ))}
      </div>
    </div>
  );
}
