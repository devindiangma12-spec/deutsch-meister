/**
 * In-process rate limiter (fixed window). Honest limits: state lives in
 * one serverless instance's memory, so on Vercel each warm instance counts
 * separately and cold starts reset it. That still blunts brute-force and
 * spam bursts cheaply with no paid service; a shared store (e.g. Upstash
 * Redis free tier) would be the upgrade if abuse ever becomes real.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    }
    return true;
  }
  b.count += 1;
  return b.count <= limit;
}

export function clientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export const tooMany = () =>
  Response.json(
    { error: "Too many tries. Wait a little and try again." },
    { status: 429, headers: { "Cache-Control": "no-store" } },
  );
