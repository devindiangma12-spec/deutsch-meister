"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import type { LanguageChoice } from "@/lib/choice";

type NavUser = { name: string; languageChoice: LanguageChoice | null };

/**
 * Top bar. Logged-out front page stays simple (Translator · Log in · Start
 * free). After login: a language switcher in the top corner (DE / FR /
 * Both) to switch/choose anytime without losing either progress, plus a
 * Menu with Switch language, Lessons progress, Reading, World news,
 * Speaking practice and the rest.
 */
export default function Nav() {
  const [user, setUser] = useState<NavUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUser(d.user)).catch(() => {});
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function switchLanguage(choice: LanguageChoice) {
    if (busy || user?.languageChoice === choice) { setMenuOpen(false); return; }
    setBusy(true);
    const res = await fetch("/api/profile/language-choice", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ choice }),
    });
    setBusy(false);
    setMenuOpen(false);
    if (!res.ok) return;
    setUser((u) => (u ? { ...u, languageChoice: choice } : u));
    // On a learn page, jump straight into the newly chosen language
    // (its own resume point); elsewhere just refresh in place.
    if (pathname.startsWith("/learn/") && choice !== "both") {
      router.push(`${pathname}?lang=${choice}`);
    } else if (pathname === "/choose-language") {
      router.push("/dashboard");
    }
    router.refresh();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  const link = "text-sm font-medium text-ink/70 hover:text-ink";
  const choice = user?.languageChoice ?? null;
  const primaryLang = choice === "fr" ? "fr" : "de";
  const switcher = (inMenu = false) => (
    <div className={`inline-flex rounded-full border border-ink/15 bg-white p-0.5 ${inMenu ? "w-full justify-between" : ""}`}
      role="group" aria-label="Switch language">
      {([["de", "🇩🇪 DE"], ["fr", "🇫🇷 FR"], ["both", "🇩🇪🇫🇷 Both"]] as [LanguageChoice, string][]).map(([c, label]) => (
        <button key={c} disabled={busy} onClick={() => switchLanguage(c)}
          title={c === "both" ? "German and French side by side" : `Study ${c === "de" ? "German" : "French"} only`}
          className={`rounded-full px-2.5 py-1 text-xs font-bold sm:px-3 ${choice === c ? "bg-brand text-white" : "text-ink/60 hover:text-ink"}`}>
          {label}
        </button>
      ))}
    </div>
  );
  const menuItem = "block rounded-lg px-3 py-2 text-sm font-medium text-ink/80 hover:bg-paper";

  return (
    <header className="sticky top-0 z-20 border-b border-ink/10 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href={user ? "/dashboard" : "/"} className="text-lg font-extrabold tracking-tight">
          Deu<span className="text-brand">Fra</span>
          <span className="ml-2 hidden text-xs font-semibold text-bleu sm:inline">DE · FR</span>
        </Link>
        <nav className="flex items-center gap-3 sm:gap-5">
          <Link className={`${link} hidden sm:inline`} href="/translate">Translator</Link>
          {user ? (
            <>
              {/* Top-corner language switch: change anytime, progress is kept */}
              <div className="hidden md:block">{switcher()}</div>
              <div className="relative" ref={menuRef}>
                <button onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen}
                  className="btn-ghost !px-4 !py-1.5 text-sm">
                  ☰ Menu
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl border border-ink/10 bg-white p-3 shadow-xl">
                    <p className="px-3 pb-1 text-xs font-bold uppercase tracking-wide text-ink/40">Switch language</p>
                    <div className="px-1 pb-2">{switcher(true)}</div>
                    <p className="px-3 pb-2 text-xs text-ink/50">
                      {choice === "both" ? "Both side by side — each keeps its own progress."
                        : choice ? `Studying ${choice === "de" ? "German" : "French"} only. Switching never loses progress.`
                        : "Pick what to study — you can change anytime."}
                    </p>
                    <div className="border-t border-ink/10 pt-2">
                      <Link className={menuItem} href="/dashboard">🏠 Dashboard — continue where you left off</Link>
                      <Link className={menuItem} href="/learn/progress">📚 Lessons — how many done, what&apos;s done</Link>
                      <Link className={menuItem} href={`/learn/lessons?lang=${primaryLang}`}>🛤️ Lesson path</Link>
                      <Link className={menuItem} href={`/learn/today?lang=${primaryLang}`}>📅 Today&apos;s serial flow</Link>
                      <Link className={menuItem} href={`/learn/reading?lang=${primaryLang}`}>📖 Reading — jokes, stories &amp; fun</Link>
                      <Link className={menuItem} href={`/learn/reading?lang=${primaryLang}&tab=news`}>🌍 World news — trending headlines</Link>
                      <Link className={menuItem} href={`/learn/speaking?lang=${primaryLang}`}>🗣️ Speaking practice — chat tutor</Link>
                      <Link className={menuItem} href={`/learn/flashcards?lang=${primaryLang}`}>🃏 Flashcards</Link>
                      <Link className={menuItem} href={`/learn/quiz?lang=${primaryLang}`}>❓ Quiz</Link>
                      <Link className={menuItem} href="/translate">🌐 Translator</Link>
                      {choice === "both" && (
                        <>
                          <Link className={menuItem} href="/learn/lessons?lang=de">🇩🇪 German path</Link>
                          <Link className={menuItem} href="/learn/lessons?lang=fr">🇫🇷 French path</Link>
                        </>
                      )}
                    </div>
                    <div className="border-t border-ink/10 pt-2">
                      <button onClick={logout} className={`${menuItem} w-full text-left`}>
                        Log out ({user.name.split(" ")[0]})
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link className={link} href="/login">Log in</Link>
              <Link href="/register" className="btn-primary !px-4 !py-1.5 text-sm">Start free</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
