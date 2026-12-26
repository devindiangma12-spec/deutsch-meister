import type { Metadata } from "next";
import Icon from "@/components/Icon";
import "./globals.css";
import Nav from "@/components/Nav";

/* DeuFra type system (Dev, 2026-12-25): Baloo 2 — chunky, rounded,
   playful display face for headings/buttons; Nunito — warm, highly
   readable body face. Loaded via Google Fonts stylesheet (OFL) with
   system fallbacks; CSS variables in globals.css. No boring defaults. */
export const metadata: Metadata = {
  title: "DeuFra — Learn German & French",
  description:
    "DeuFra is a complete German and French course from Pre-A1 to C2, taught through English: serial lessons, real spoken language, speaking practice with Pip, spaced review and honest progress tracking.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Nunito:wght@400;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Nav />
        <main className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6">{children}</main>
        <footer className="border-t border-ink/10 bg-white/60">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
            <div>
              <p className="font-display text-xl font-extrabold">
                Deu<span className="text-brand">Fra</span>
              </p>
              <p className="mt-2 max-w-xs text-sm font-semibold leading-relaxed text-ink/55">
                German and French from Pre-A1 to C2, taught through English —
                one clear, serial lesson at a time.
              </p>
            </div>
            <nav aria-label="Product" className="text-sm font-semibold text-ink/60">
              <p className="font-extrabold uppercase tracking-wider text-ink/40">Product</p>
              <ul className="mt-3 space-y-2">
                <li><a className="hover:text-brand" href="/register">Start learning</a></li>
                <li><a className="hover:text-brand" href="/translate">Translator</a></li>
                <li><a className="hover:text-brand" href="/login">Log in</a></li>
              </ul>
            </nav>
            <div className="text-sm font-semibold leading-relaxed text-ink/55">
              <p className="font-extrabold uppercase tracking-wider text-ink/40">Our promise</p>
              <p className="mt-3">
                Nothing is tested before it is taught. Progress is tracked
                honestly — no inflated numbers, no guaranteed-fluency claims.
              </p>
            </div>
          </div>
          <div className="border-t border-ink/[0.06] py-4 text-center text-xs font-semibold text-ink/40">
            © {new Date().getFullYear()} DeuFra. Learn German. Learn French. One lesson at a time.
          </div>
        </footer>
      </body>
    </html>
  );
}
