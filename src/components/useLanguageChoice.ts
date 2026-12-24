"use client";
import { useEffect, useState } from "react";
import type { Lang } from "./LangToggle";

/**
 * Reads the saved ONE main language. Learn pages always show only that
 * language (no toggle, lang forced); switching happens in Settings →
 * Learning, never on the learn pages.
 */
export function useLanguageChoice(initial: Lang) {
  const [lang, setLang] = useState<Lang>(initial);
  const [choice, setChoice] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => {
      const c = d.user?.languageChoice ?? null;
      setChoice(c);
      if (c === "de" || c === "fr") setLang(c);
    }).catch(() => {});
  }, []);
  return { lang, setLang, choice, single: choice === "de" || choice === "fr" };
}
