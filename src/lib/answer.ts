/**
 * Tolerant typed-answer matching (Dev, 2027-01-01): a learner who knows
 * the sentence must never be blocked by capital letters, a missing full
 * stop, extra spaces, or typing ä/ö/ü/ß as ae/oe/ue/ss (French accents
 * likewise). Used by every typing/order/translate question.
 */
export function normalizeAnswer(v: unknown): string {
  return String(v ?? "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
    .replace(/œ/g, "oe").replace(/æ/g, "ae")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘`´]/g, "'")
    .replace(/[^a-z0-9']+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function answersMatch(given: unknown, expected: unknown): boolean {
  const g = normalizeAnswer(given);
  return g.length > 0 && g === normalizeAnswer(expected);
}

/** Speech garble: recognisers write English-looking words for German/
 *  French sounds (Dev: "ich" heard as "each"). Map common ones back. */
const GARBLE: Record<string, string> = {
  each: "ich", isch: "ich", ish: "ich", hello: "hallo", halo: "hallo",
  vee: "wie", wee: "wie", mine: "meine", myne: "meine", name: "name",
  bonjoor: "bonjour", bonjur: "bonjour", mercy: "merci", je: "je",
  mapel: "m'appelle", appelle: "appelle",
};
function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  return d[a.length][b.length];
}
export interface SpeechResult { ok: boolean; score: number; words: { word: string; heard: boolean }[] }
/** Fuzzy speaking check: most key words heard (exact, garble-mapped or
 *  near-miss spelling) = pass with gentle correction, never perfection. */
export function speechMatch(heard: string, target: string): SpeechResult {
  const said = normalizeAnswer(heard).split(" ").filter(Boolean).map((w) => GARBLE[w] ?? w);
  const want = String(target).split(/\s+/).filter(Boolean);
  const words = want.map((word) => {
    const w = normalizeAnswer(word);
    const hit = said.some((s) => s === w || (w.length >= 4 && editDistance(s, w) <= 1)
      || (w.length >= 5 && (s.startsWith(w.slice(0, 4)) || w.startsWith(s.slice(0, 4)))));
    return { word, heard: hit };
  });
  const score = words.length ? words.filter((w) => w.heard).length / words.length : 0;
  return { ok: score >= (words.length <= 2 ? 0.5 : 0.6), score, words };
}
