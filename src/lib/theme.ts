/**
 * Appearance (Dev, 2026-12-27): Light / Dark / System, chosen in
 * Menu → Settings. Device-level persistence (localStorage + cookie);
 * default is Light for new users. The inline script in layout.tsx
 * applies the class before first paint, so there is no theme flash.
 */
export type ThemeChoice = "light" | "dark" | "system";
export const THEME_KEY = "deufra-theme";

export function storedTheme(): ThemeChoice {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "dark" || t === "system" ? t : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(choice: ThemeChoice) {
  const dark =
    choice === "dark" ||
    (choice === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export function saveTheme(choice: ThemeChoice) {
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {}
  document.cookie = `${THEME_KEY}=${choice}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  applyTheme(choice);
}

/** Runs in <head> before paint — keep in sync with storedTheme/applyTheme. */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;
