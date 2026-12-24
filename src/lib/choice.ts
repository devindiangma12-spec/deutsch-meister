import type { LangCode } from "./content";

/**
 * Language choice, settled 2026-12-25: after login the learner picks
 * German only, French only, or Both side by side. The choice is saved on
 * the user record; progress for each language is fully independent, so one
 * language never disturbs the other. `null` = not chosen yet (new users
 * and accounts created before this feature) — they are asked once.
 */
export type LanguageChoice = "de" | "fr" | "both";

export function isLanguageChoice(v: unknown): v is LanguageChoice {
  return v === "de" || v === "fr" || v === "both";
}

/** Languages to show/study for a choice. Unchosen accounts see both until
 *  they pick (the dashboard sends them to the choice step first). */
export function chosenLangs(choice: LanguageChoice | null | undefined): LangCode[] {
  if (choice === "de") return ["de"];
  if (choice === "fr") return ["fr"];
  return ["de", "fr"];
}

export const LANG_LABEL: Record<LangCode, { flag: string; name: string }> = {
  de: { flag: "🇩🇪", name: "German" },
  fr: { flag: "🇫🇷", name: "French" },
};
