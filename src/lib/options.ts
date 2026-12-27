/**
 * Answer-option hygiene (bug, 2026-12-27): "water" appeared twice in
 * one lesson question. Distractors were picked by distinct card/slug,
 * but different cards can share the same English gloss (or target
 * word), so the same option text could be drawn twice — or drawn
 * again as a distractor next to the correct answer.
 *
 * Every choice question must show each option once (compared
 * trimmed + case-insensitively), with the correct answer present
 * exactly once. When deduping shrinks the list, refill from the
 * caller's pool so the option count stays the same.
 */
export const normOption = (v: string) =>
  String(v ?? "").trim().toLowerCase().replace(/\s+/g, " ");

/** Unique option texts, first occurrence wins. If `answer` is given it
 *  is kept in its exact form and any case/space variant of it among
 *  the other options is dropped. */
export function uniqueOptions(options: string[], answer?: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const opt of options) {
    const key = normOption(opt);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(answer !== undefined && key === normOption(answer) ? answer : opt);
  }
  if (answer !== undefined && normOption(answer) && !seen.has(normOption(answer))) {
    out.push(answer);
  }
  return out;
}

/**
 * Build `count` options: the answer once + unique distractors.
 * Distractors equal to the answer (trimmed/case-insensitive) or to
 * each other are skipped; `refill` tops the list back up to `count`
 * when the first distractors contained duplicates.
 */
export function dedupeOptions(
  answer: string,
  distractors: string[],
  count = distractors.length + 1,
  refill: string[] = [],
): string[] {
  const seen = new Set([normOption(answer)]);
  const out = [answer];
  for (const cand of [...distractors, ...refill]) {
    if (out.length >= count) break;
    const key = normOption(cand);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(cand);
  }
  return out;
}

/**
 * Pick up to `n` values from `values` (already in the caller's
 * shuffled/seeded order) that are unique and differ from `exclude`.
 * This is the refill-safe distractor picker: duplicates in the pool
 * are skipped and later pool entries take their place.
 */
export function pickUniqueOptions(
  values: string[], n: number, exclude?: string,
): string[] {
  const seen = new Set<string>(exclude !== undefined ? [normOption(exclude)] : []);
  const out: string[] = [];
  for (const v of values) {
    if (out.length >= n) break;
    const key = normOption(v);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(v);
  }
  return out;
}
