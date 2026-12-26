"use client";
import Link from "next/link";
import Icon from "@/components/Icon";
import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import type { LanguageChoice } from "@/lib/choice";
import TtsSpeedToggle, { VoicePicker } from "@/components/TtsSpeedToggle";

type NavUser = { name: string; languageChoice: LanguageChoice | null; isAdmin?: boolean };
type Item = { href: string; icon: string; label: string; sub: string; tint: string };

/**
 * Top bar + clean professional menu (Dev, 2026-12-25; menu cleanup same
 * day — "kachra" full-menu made professional): slim header with quick
 * pills on desktop, menu = tidy 2-column tiles (icon + label only, no
 * clutter subtitles), voice controls folded away, one footer row.
 * Logged-out front
 * page stays simple (Translator · Log in · Start free). After login the
 * top bar is just the logo + menu button, and the menu keeps only the
 * everyday things up front (Learn: dashboard, lesson path, speaking,
 * flashcards, quiz). Reading, World news, Translator and What you
 * learned live under "More" — still one tap away, just not crowding the
 * top. There is ONE main language and NO top-corner switcher: switching
 * language happens only in Menu → Settings → Learning. Voice speed
 * (Slow/Normal) also lives in the menu and applies to every .
 */
export default function Nav() {
  const [user, setUser] = useState<NavUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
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
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") setMenuOpen(false); }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, []);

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
  const firstName = user?.name.split(" ")[0] ?? "";
  const initial = (firstName[0] ?? "D").toUpperCase();

  const groups: { title: string; items: Item[] }[] = [
    {
      title: "Learn",
      items: [
        { href: "/dashboard", icon: "home", label: "Dashboard", sub: "Continue where you left off", tint: "bg-brand/10" },
        { href: `/learn/lessons?lang=${primaryLang}`, icon: "route", label: "Lesson path", sub: "Your serial A1 → C2 journey", tint: "bg-sky-100" },
        { href: `/learn/speaking?lang=${primaryLang}`, icon: "fox", label: "Speaking with Pip", sub: "Voice call — hold the mic & talk", tint: "bg-red-100" },
        { href: `/learn/review?lang=${primaryLang}`, icon: "star", label: "Daily review", sub: "2-minute memory check", tint: "bg-amber-100" },
        { href: `/learn/flashcards?lang=${primaryLang}`, icon: "cards", label: "Flashcards", sub: "Words due for review", tint: "bg-sky-100" },
        { href: `/learn/quiz?lang=${primaryLang}`, icon: "help", label: "Quiz", sub: "Mixed exercises, instant score", tint: "bg-red-100" },
      ],
    },
    {
      title: "More",
      items: [
        { href: `/learn/reading?lang=${primaryLang}`, icon: "book", label: "Reading", sub: "Jokes, stories & fun facts", tint: "bg-sky-100" },
        { href: `/learn/reading?lang=${primaryLang}&tab=news`, icon: "globe", label: "World news", sub: "Trending headlines, your language", tint: "bg-sky-100" },
        { href: "/translate", icon: "globe", label: "Translator", sub: "Dictionary + AI sentences", tint: "bg-sky-100" },
        { href: "/learn/progress", icon: "books", label: "What you learned", sub: "Things you can do now", tint: "bg-red-100" },
      ],
    },
    {
      title: "Account",
      items: [
        { href: "/settings", icon: "gear", label: "Settings", sub: "Account & learning language", tint: "bg-ink/5" },
        // Admin link ONLY for the admin account (server sets isAdmin in
        // /api/auth/me; /admin itself re-checks on the server).
        ...(user?.isAdmin
          ? [{ href: "/admin", icon: "key", label: "Admin", sub: "Users & progress overview", tint: "bg-red-100" }]
          : []),
      ],
    },
  ];

  const isActive = (href: string) => {
    const path = href.split("?")[0];
    if (path === "/learn/reading") return pathname === path; // news shares the page
    return pathname === path;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ink/[0.06] bg-white/85 shadow-[0_1px_12px_rgba(20,22,31,0.04)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href={user ? "/dashboard" : "/"} className="font-display text-2xl font-extrabold tracking-tight">
          Deu<span className="text-brand">Fra</span>
        </Link>
        {user && (
          <nav aria-label="Quick links" className="hidden items-center gap-1 lg:flex">
            {[
              { href: "/dashboard", label: " Home" },
              { href: `/learn/lessons?lang=${primaryLang}`, label: " Path" },
              { href: `/learn/speaking?lang=${primaryLang}`, label: " Speaking" },
              { href: `/learn/review?lang=${primaryLang}`, label: " Review" },
            ].map((q) => (
              <Link key={q.label} href={q.href}
                aria-current={pathname === q.href.split("?")[0] ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                  pathname === q.href.split("?")[0]
                    ? "bg-brand/10 text-brand" : "text-ink/60 hover:bg-paper hover:text-ink"}`}>
                {q.label}
              </Link>
            ))}
          </nav>
        )}
        <nav className="flex items-center gap-3 sm:gap-5">
          {!user && <Link className={`${link} hidden sm:inline`} href="/translate">Translator</Link>}
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Menu"
                className={`flex items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-3.5 transition-all duration-150 ${
                  menuOpen
                    ? "border-brand/40 bg-white shadow-md"
                    : "border-ink/10 bg-white/80 shadow-sm hover:border-ink/20 hover:shadow"
                }`}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-extrabold text-white">
                  {initial}
                </span>
                <span className="hidden max-w-[9rem] break-words text-sm font-bold leading-tight sm:inline">{firstName}</span>
                <span className="menu-burger" data-open={menuOpen} aria-hidden="true">
                  <span /><span /><span />
                </span>
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="menu-sheet pop-origin absolute right-0 top-full z-50 mt-2.5 w-[min(94vw,22rem)] overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-2xl"
                >
                  {/* User header */}
                  <div className="flex items-center gap-3 bg-sky-50 px-4 py-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-lg font-extrabold text-white">
                      {initial}
                    </span>
                    <div className="min-w-0">
                      <p className="break-words font-extrabold leading-snug">{user.name}</p>
                      <p className="text-[0.8rem] font-semibold leading-snug text-ink/55">
                        {choice
                          ? `Learning ${choice === "de" ? " German" : " French"} — your main language`
                          : "Pick your main language to start"}
                      </p>
                    </div>
                  </div>

                  <div className="max-h-[75dvh] overflow-y-auto px-3 py-2">
                    {groups.map((g) => (
                      <div key={g.title} className="mb-1">
                        <p className="px-1 pb-1.5 pt-2.5 text-[0.65rem] font-extrabold uppercase tracking-[0.14em] text-ink/35">
                          {g.title}
                        </p>
                        {/* Serial order, one item per row: full label +
                            description always visible, never clipped. */}
                        <div className="flex flex-col gap-1">
                          {g.items.map((it) => {
                            const active = isActive(it.href);
                            return (
                              <Link
                                key={it.label}
                                href={it.href}
                                role="menuitem"
                                aria-current={active ? "page" : undefined}
                                title={it.sub}
                                className={`flex min-h-[52px] items-center gap-3 rounded-2xl px-3 py-2 transition-colors ${
                                  active ? "bg-brand/[0.08] ring-1 ring-brand/25" : "bg-paper/70 hover:bg-paper"
                                }`}
                              >
                                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base ${it.tint}`}>
                                  <Icon name={it.icon} className="h-6 w-6" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className={`block break-words text-[0.95rem] font-extrabold leading-snug ${active ? "text-brand" : ""}`}>
                                    {it.label}
                                  </span>
                                  <span className="block break-words text-[0.8rem] font-semibold leading-snug text-ink/50">
                                    {it.sub}
                                  </span>
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <details className="border-t border-ink/10 px-4 py-2.5">
                    <summary className="cursor-pointer text-sm font-bold text-ink/60">
                      <Icon name="volume" /> Voice settings
                    </summary>
                    <div className="pb-1 pt-2">
                      <TtsSpeedToggle />
                      <VoicePicker lang={primaryLang} />
                    </div>
                  </details>
                  <div className="border-t border-ink/10 px-3 py-2.5">
                    <button
                      onClick={logout}
                      role="menuitem"
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red-50 px-3 py-2.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-100"
                    >
                      ↩ Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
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
