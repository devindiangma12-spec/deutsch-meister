"use client";
import { useEffect, useState } from "react";
import type { Lang } from "./LangToggle";

/**
 * Reads the saved language choice. In single-language mode the learn pages
 * show only that language (no toggle, lang forced); in Both mode the toggle
 * switches between the two independent paths.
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
