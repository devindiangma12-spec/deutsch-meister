import { cardsFor, type LangCode } from "./content";

/**
 * Daily news, live from free public RSS feeds (no API key):
 *  - German: Deutsche Welle (verified reachable) → tagesschau fallback.
 *  - French: France 24 → franceinfo → RFI → Le Monde fallbacks.
 * Fetched server-side, cached in memory for 1 hour, so headlines update
 * through the day. If every feed is unreachable we return clearly-labelled
 * seeded starter headlines with live:false — never fake "live" dates.
 * Real headlines are B1+ reading; we add English glosses for words the
 * learner already knows from the course deck, plus the original link.
 */
export type NewsItem = {
  title: string; summary: string; link: string; publishedAt: string | null;
  gloss: { word: string; english: string }[];
};
export type NewsFeed = {
  lang: LangCode; live: boolean; source: string; fetchedAt: string;
  note: string; items: NewsItem[];
};

const FEEDS: Record<LangCode, { name: string; url: string }[]> = {
  de: [
    { name: "Deutsche Welle (DW Deutsch)", url: "https://rss.dw.com/rdf/rss-de-all" },
    { name: "tagesschau.de (ARD)", url: "https://www.tagesschau.de/infoservices/alle-meldungen-100~rss2.xml" },
  ],
  fr: [
    { name: "France 24", url: "https://www.france24.com/fr/rss" },
    { name: "franceinfo", url: "https://www.francetvinfo.fr/titres.rss" },
    { name: "RFI", url: "https://www.rfi.fr/fr/rss" },
    { name: "Le Monde", url: "https://www.lemonde.fr/rss/une.xml" },
  ],
};

const SEEDED: Record<LangCode, { title: string; summary: string }[]> = {
  de: [
    { title: "Willkommen bei den DeuFra-Nachrichten", summary: "Die Live-Nachrichten sind gerade nicht erreichbar. Hier sind Start-Schlagzeilen zum Üben — versuch es später noch einmal für echte, aktuelle Nachrichten." },
    { title: "Wetter: Sonne und Wolken am Wochenende", summary: "Am Wochenende wird es in vielen Städten freundlich. Die Temperaturen liegen zwischen 15 und 22 Grad." },
    { title: "Neue Züge für die Deutsche Bahn", summary: "Die Deutsche Bahn kauft neue, schnellere Züge. Die ersten Züge fahren ab nächstem Jahr." },
  ],
  fr: [
    { title: "Bienvenue aux infos DeuFra", summary: "Les infos en direct ne sont pas joignables pour le moment. Voici des titres de démarrage pour t'entraîner — réessaie plus tard pour de vraies infos du jour." },
    { title: "Météo : soleil et nuages ce week-end", summary: "Ce week-end, le temps sera agréable dans beaucoup de villes. Les températures seront entre 15 et 22 degrés." },
    { title: "De nouveaux trains pour la SNCF", summary: "La SNCF achète de nouveaux trains plus rapides. Les premiers trains circuleront dès l'année prochaine." },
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
  for (const feed of FEEDS[lang]) {
    try {
      const res = await fetch(feed.url, {
        headers: { "user-agent": "DeuFra/1.0 (language learning app; RSS reader)" },
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 3600 },
      } as any);
      if (!res.ok) continue;
      const items = parseFeed(await res.text(), lang);
      if (!items.length) continue;
      const out: NewsFeed = {
        lang, live: true, source: feed.name, fetchedAt: new Date().toISOString(),
        note: "Real headlines, updated through the day. Real news is B1+ reading — use the English glosses and open the original when you are ready.",
        items,
      };
      cache.set(lang, { at: Date.now(), feed: out });
      return out;
    } catch { /* try next feed */ }
  }
  const out: NewsFeed = {
    lang, live: false, source: "DeuFra starter headlines (seeded)", fetchedAt: new Date().toISOString(),
    note: "Live feeds are unreachable right now, so these are seeded practice headlines — not today's news. Try again later for the live feed.",
    items: SEEDED[lang].map((s) => ({ ...s, link: "", publishedAt: null, gloss: glossFor(lang, `${s.title} ${s.summary}`) })),
  };
  cache.set(lang, { at: Date.now(), feed: out });
  return out;
}
