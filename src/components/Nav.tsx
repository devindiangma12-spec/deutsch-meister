"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

export default function Nav() {
  const [user, setUser] = useState<{ name: string } | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUser(d.user)).catch(() => {});
  }, [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  const link = "text-sm font-medium text-ink/70 hover:text-ink";
  return (
    <header className="sticky top-0 z-10 border-b border-ink/10 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-extrabold tracking-tight">
          Deutsch<span className="text-brand">Meister</span>
          <span className="ml-2 hidden text-xs font-semibold text-bleu sm:inline">DE · FR</span>
        </Link>
        <nav className="flex items-center gap-5">
          <Link className={link} href="/translate">Translator</Link>
          <Link className={link} href="/learn/lessons">Lessons</Link>
          <Link className={link} href="/learn/flashcards">Flashcards</Link>
          <Link className={link} href="/learn/quiz">Quiz</Link>
          {user ? (
            <>
              <Link className={link} href="/dashboard">Dashboard</Link>
              <button onClick={logout} className="btn-ghost !px-4 !py-1.5 text-sm">
                Log out ({user.name.split(" ")[0]})
              </button>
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
