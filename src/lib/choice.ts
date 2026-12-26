import type { LangCode } from "./content";

/**
 * ONE main language (Dev, 2026-12-25): after login the learner picks ONE
 * language and that is their main language — no "Both", no side-by-side,
 * no second language running in the background, no top-corner switcher.
 * To learn another language they go to Menu → Settings → Learning and
 * switch there; that becomes the main language. Progress is still saved
 * separately per language, so switching back resumes exactly.
 *
 * Extensible: future languages are added to AVAILABLE_LANGUAGES and then
 * appear automatically in choose-language and Settings → Learning.
 */
export type LanguageChoice = LangCode;

export const AVAILABLE_LANGUAGES: { code: LangCode; flag: string; name: string }[] = [
  { code: "de", flag: "flag-de", name: "German" },
  { code: "fr", flag: "flag-fr", name: "French" },
];

export function isLanguageChoice(v: unknown): v is LanguageChoice {
  return AVAILABLE_LANGUAGES.some((l) => l.code === v);
}

/** The single main language for a choice (null = not chosen yet). */
export function mainLanguage(choice: LanguageChoice | null | undefined): LangCode | null {
  return isLanguageChoice(choice) ? choice : null;
}

/** Kept for API compatibility: always exactly the one main language. */
export function chosenLangs(choice: LanguageChoice | null | undefined): LangCode[] {
  const main = mainLanguage(choice);
  return main ? [main] : [];
}

/**
 * Legacy migration: accounts saved with languageChoice "both" (removed
 * 2026-12-25) migrate to their most recently active language, else the
 * one with more XP, else their last targetLang, else German.
 */
export function migrateLegacyChoice(user: any): LanguageChoice | null {
  if (isLanguageChoice(user?.languageChoice)) return user.languageChoice;
  if (user?.languageChoice !== "both") return null;
  const de = user?.perLang?.de ?? {}, fr = user?.perLang?.fr ?? {};
  if ((fr.lastActiveDay ?? "") > (de.lastActiveDay ?? "")) return "fr";
  if ((de.lastActiveDay ?? "") > (fr.lastActiveDay ?? "")) return "de";
  if ((fr.xp ?? 0) > (de.xp ?? 0)) return "fr";
  if ((de.xp ?? 0) > (fr.xp ?? 0)) return "de";
  return isLanguageChoice(user?.targetLang) ? user.targetLang : "de";
}

export const LANG_LABEL: Record<LangCode, { flag: string; name: string }> =
  Object.fromEntries(AVAILABLE_LANGUAGES.map((l) => [l.code, { flag: l.flag, name: l.name }])) as any;
