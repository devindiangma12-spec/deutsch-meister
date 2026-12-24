import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";

export const metadata: Metadata = {
  title: "DeutschMeister — Learn German & French",
  description:
    "Learn German and French with spaced-repetition flashcards, structured lessons, quizzes and a German–French translator. Real content, honest progress tracking.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className="mx-auto max-w-6xl px-4 pb-20">{children}</main>
        <footer className="border-t border-ink/10 py-8 text-center text-sm text-ink/50">
          DeutschMeister — German &amp; French, one honest lesson at a time.
        </footer>
      </body>
    </html>
  );
}
