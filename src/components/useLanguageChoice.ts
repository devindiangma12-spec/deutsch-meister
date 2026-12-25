"use client";
import { useCallback, useEffect, useState } from "react";
import type { Lang } from "./LangToggle";

const GUEST_KEY = "deufra-main-language";

/**
 * ONE main language for everyone (Dev, 2026-12-25):
 * - Logged in: the account's saved main language. Switch only in
 *   Menu -> Settings -> Learning. No toggle on learn pages.
 * - Guest: picks ONE main language once in the picker; it is saved on
 *   this device (localStorage) and every page shows only that language.
 *   Changing it is an explicit switch through the same picker.
 * - Logged in but no choice saved yet: the picker saves it to the account.
 * `ready` is false until we know which case applies, so pages never flash
 * the wrong language or the old side-by-side toggle.
 */
export function useLanguageChoice(initial: Lang = "de") {
  const [lang, setLang] = useState<Lang>(initial);
  const [ready, setReady] = useState(false);
  const [needsPick, setNeedsPick] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const [loggedInNoChoice, setLoggedInNoChoice] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        const c = d.user?.languageChoice ?? null;
        if (c === "de" || c === "fr") {
          setLang(c);
          setIsGuest(false);
          setNeedsPick(false);
        } else if (d.user) {
          setIsGuest(false);
          setLoggedInNoChoice(true);
          setNeedsPick(true);
        } else {
          setIsGuest(true);
          const saved = window.localStorage.getItem(GUEST_KEY);
          if (saved === "de" || saved === "fr") {
            setLang(saved);
            setNeedsPick(false);
          } else {
            setNeedsPick(true);
          }
        }
        setReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setIsGuest(true);
        const saved = window.localStorage.getItem(GUEST_KEY);
        if (saved === "de" || saved === "fr") {
          setLang(saved);
          setNeedsPick(false);
        } else setNeedsPick(true);
        setReady(true);
      });
    return () => { cancelled = true; };
  }, []);

  const pick = useCallback(async (l: Lang) => {
    setLang(l);
    setNeedsPick(false);
    if (loggedInNoChoice) {
      setLoggedInNoChoice(false);
      await fetch("/api/profile/language-choice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ choice: l }),
      }).catch(() => {});
    } else {
      try { window.localStorage.setItem(GUEST_KEY, l); } catch { /* private mode */ }
    }
  }, [loggedInNoChoice]);

  /** Guest-only explicit switch: reopen the one-language picker. */
  const reopenPicker = useCallback(() => { if (isGuest) setNeedsPick(true); }, [isGuest]);

  return { lang, ready, needsPick, isGuest, pick, reopenPicker, single: true as const };
}
