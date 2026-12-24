"use client";
export type Lang = "de" | "fr";
export default function LangToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="inline-flex rounded-full border border-ink/15 bg-white p-1">
      {([["de", "🇩🇪 German"], ["fr", "🇫🇷 French"]] as [Lang, string][]).map(([l, label]) => (
        <button key={l} onClick={() => setLang(l)}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold ${lang === l ? "bg-brand text-white" : "text-ink/60"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}
