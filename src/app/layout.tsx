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
    "Learn German or French with Pip: serial A1 + A2 + B1 lessons taught through English, real native speech, fun activities, voice speaking practice and honest progress tracking.",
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
        <footer className="border-t-2 border-dashed border-ink/10 py-10 text-center">
          <p className="font-display text-lg font-bold">
            Deu<span className="text-brand">Fra</span> <span aria-hidden="true"><Icon name="fox" /> </span>
          </p>
          <p className="mt-1 text-sm font-semibold text-ink/45">
            German &amp; French, one honest lesson at a time.
          </p>
        </footer>
      </body>
    </html>
  );
}
