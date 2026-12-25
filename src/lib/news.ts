import { cardsFor, type LangCode } from "./content";

/**
 * Daily news = WORLD trending/top stories, presented in the learning
 * language (Dev's rule: not Germany-only or France-only domestic news —
 * the biggest stories in the world, in German for German learners and
 * French for French learners). Free public WORLD-section RSS feeds:
 *  - German: tagesschau "Ausland" (world) + DW "Themen des Tages" (top
 *    stories), merged, de-duplicated, newest first.
 *  - French: France 24 "Monde" + RFI "Monde" + Le Monde "International"
 *    + franceinfo "Monde", merged the same way.
 * Verified live on production 2026-12-25: all four French world feeds
 * and both German feeds return fresh headlines. If every feed is
 * unreachable we
 * return clearly-labelled seeded headlines with live:false — never fake
 * "live" dates. English glosses use words from the course deck.
 */
export type NewsItem = {
  title: string; summary: string; link: string; publishedAt: string | null;
  /** English translation/gloss of the headline + summary, when known
   *  (seeded starter headlines; live RSS items rely on word glosses). */
  englishGloss?: string;
  gloss: { word: string; english: string }[];
};
export type NewsFeed = {
  lang: LangCode; live: boolean; source: string; fetchedAt: string;
  note: string; items: NewsItem[];
};

const FEEDS: Record<LangCode, { name: string; url: string }[]> = {
  de: [
    { name: "tagesschau.de — World", url: "https://www.tagesschau.de/ausland/index~rss2.xml" },
    { name: "Deutsche Welle — Top stories", url: "https://rss.dw.com/rdf/rss-de-top" },
  ],
  fr: [
    { name: "France 24 — World", url: "https://www.france24.com/fr/monde/rss" },
    { name: "RFI — World", url: "https://www.rfi.fr/fr/monde/rss" },
    { name: "Le Monde — International", url: "https://www.lemonde.fr/international/rss_full.xml" },
    { name: "franceinfo — World", url: "https://www.francetvinfo.fr/monde.rss" },
  ],
};

const SEEDED: Record<LangCode, { title: string; summary: string; englishGloss: string }[]> = {
  de: [
    { title: "Willkommen bei den DeuFra-Nachrichten", summary: "Die Live-Nachrichten sind gerade nicht erreichbar. Hier sind Start-Schlagzeilen zum Üben — versuch es später noch einmal für echte, aktuelle Nachrichten.", englishGloss: "Welcome to the DeuFra news — live news is unreachable right now; these are starter headlines for practice, try again later for real, current news." },
    { title: "Wetter: Sonne und Wolken am Wochenende", summary: "Am Wochenende wird es in vielen Städten freundlich. Die Temperaturen liegen zwischen 15 und 22 Grad.", englishGloss: "Weather: sun and clouds at the weekend — pleasant in many cities, temperatures between 15 and 22 degrees." },
    { title: "Die Welt übt: Start-Schlagzeilen aus aller Welt", summary: "Das sind Übungs-Schlagzeilen über die Welt, keine echten Nachrichten von heute.", englishGloss: "The world practises: starter headlines from around the world — practice headlines, not real news from today." },
  ],
  fr: [
    { title: "Bienvenue aux infos DeuFra", summary: "Les infos en direct ne sont pas joignables pour le moment. Voici des titres de démarrage pour t'entraîner — réessaie plus tard pour de vraies infos du jour.", englishGloss: "Welcome to the DeuFra news — live news is unreachable right now; these are starter headlines for practice, try again later for real news of the day." },
    { title: "Météo : soleil et nuages ce week-end", summary: "Ce week-end, le temps sera agréable dans beaucoup de villes. Les températures seront entre 15 et 22 degrés.", englishGloss: "Weather: sun and clouds this weekend — pleasant in many cities, temperatures between 15 and 22 degrees." },
    { title: "Le monde s'entraîne : titres de démarrage du monde entier", summary: "Ce sont des titres d'entraînement sur le monde, pas de vraies infos d'aujourd'hui.", englishGloss: "The world practises: starter headlines from around the world — practice headlines, not real news from today." },
  ],
};

const cache = new Map<LangCode, { at: number; feed: NewsFeed }>();
const CACHE_MS = 60 * 60 * 1000; // refresh hourly → daily live feed

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, " ").trim();
}
function tag(block: string, name: string): string {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decode(m[1]) : "";
}

/** English glosses: course words that appear in the headline/summary. */
function glossFor(lang: LangCode, text: string) {
  const lower = ` ${text.toLowerCase()} `;
  const seen = new Set<string>();
  const out: { word: string; english: string }[] = [];
  for (const card of cardsFor(lang)) {
    if (out.length >= 6) break;
    const bare = card.word.replace(/^(der|die|das|le|la|les|l')\s+/i, "").toLowerCase();
    if (bare.length < 4 || seen.has(bare)) continue;
    if (lower.includes(bare)) { seen.add(bare); out.push({ word: card.word, english: card.english }); }
  }
  return out;
}

function parseFeed(xml: string, lang: LangCode): NewsItem[] {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  const items: NewsItem[] = [];
  for (const block of blocks.slice(0, 12)) {
    const title = tag(block, "title");
    if (!title) continue;
    const summary = tag(block, "description").slice(0, 320);
    const link = tag(block, "link");
    const dateRaw = tag(block, "pubDate") || tag(block, "dc:date");
    const d = dateRaw ? new Date(dateRaw) : null;
    items.push({
      title, summary, link,
      publishedAt: d && !isNaN(+d) ? d.toISOString() : null,
      gloss: glossFor(lang, `${title} ${summary}`),
    });
  }
  return items;
}

export async function getNews(lang: LangCode): Promise<NewsFeed> {
  const hit = cache.get(lang);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.feed;
  const results = await Promise.all(FEEDS[lang].map(async (feed) => {
    try {
      const res = await fetch(feed.url, {
        headers: { "user-agent": "DeuFra/1.0 (language learning app; RSS reader)" },
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 3600 },
      } as any);
      if (!res.ok) return null;
      const items = parseFeed(await res.text(), lang);
      return items.length ? { name: feed.name, items } : null;
    } catch { return null; }
  }));
  const ok = results.filter(Boolean) as { name: string; items: NewsItem[] }[];
  if (ok.length) {
    const seen = new Set<string>();
    const items = ok.flatMap((r) => r.items)
      .filter((i) => { const k = i.title.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
      .slice(0, 12);
    const out: NewsFeed = {
      lang, live: true,
      source: ok.map((r) => r.name).join(" + "),
      fetchedAt: new Date().toISOString(),
      note: `The biggest stories in the world — in ${lang === "de" ? "German" : "French"}. Real news is B1+ reading: use the English glosses and open the original when you're ready.`,
      items,
    };
    cache.set(lang, { at: Date.now(), feed: out });
    return out;
  }
  const out: NewsFeed = {
    lang, live: false, source: "DeuFra starter headlines (seeded)", fetchedAt: new Date().toISOString(),
    note: "Live world-news feeds are unreachable right now, so these are seeded practice headlines — not today's news. Try again later for the live feed.",
    items: SEEDED[lang].map((s) => ({ ...s, link: "", publishedAt: null, gloss: glossFor(lang, `${s.title} ${s.summary}`) })),
  };
  cache.set(lang, { at: Date.now(), feed: out });
  return out;
}
