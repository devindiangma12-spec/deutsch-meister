import { createHash } from "crypto";
import { connectDb, TtsCache } from "@/lib/db";

/**
 * Human-like neural voice — OFFICIAL provider only (Dev's safety rule,
 * 2026-12-25: totally safe and legal, no scraped/unofficial endpoints).
 *
 * Provider: Microsoft Azure AI Speech (official REST API), using Dev's own
 * Azure resource key from Vercel env vars:
 *   AZURE_SPEECH_KEY    — key from Azure Portal → Speech resource → Keys
 *   AZURE_SPEECH_REGION — e.g. "centralindia" / "eastus"
 * Free F0 tier: 0.5M neural characters/month (Microsoft pricing page,
 * checked 2026-12-25); paid Neural is $15 per 1M characters after that.
 *
 * Until those env vars are set this route answers 501 and the client
 * falls back to the browser's best neural voice — nothing breaks.
 * Groq's own TTS (Orpheus) was checked and rejected for this app: it only
 * offers English and Arabic voices, no German/French.
 *
 * Audio is cached in MongoDB by hash(lang+voice+rate+text): the same
 * sentence is never generated (or billed) twice. Per-IP rate limit on
 * uncached generation only; cached audio is free to serve.
 */

export const runtime = "nodejs";

// Warm, natural native neural voices (female, matching Lena/Camille).
const VOICES: Record<string, { voice: string; locale: string }> = {
  de: { voice: "de-DE-KatjaNeural", locale: "de-DE" },
  fr: { voice: "fr-FR-DeniseNeural", locale: "fr-FR" },
  en: { voice: "en-GB-SoniaNeural", locale: "en-GB" },
};

const GEN_LIMIT_PER_HOUR = 240; // uncached generations per IP
const hits = new Map<string, number[]>();
function genRateLimited(ip: string) {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  if (arr.length >= GEN_LIMIT_PER_HOUR) { hits.set(ip, arr); return true; }
  arr.push(now); hits.set(ip, arr); return false;
}

function escXml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function audioResponse(buf: Buffer, cache: "hit" | "miss") {
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Length": String(buf.length),
      // Same sentence = same audio forever; let browsers/CDN keep it.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-DeuFra-Tts-Cache": cache,
    },
  });
}

/** GET /api/tts?lang=de|fr|en&rate=0.85&text=... → mp3 (or 501 = use browser voice) */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const lang = (url.searchParams.get("lang") || "").slice(0, 2).toLowerCase();
  const text = (url.searchParams.get("text") || "").trim().slice(0, 600);
  const rateRaw = parseFloat(url.searchParams.get("rate") || "0.9");
  const rate = Math.min(1.15, Math.max(0.5, isNaN(rateRaw) ? 0.9 : rateRaw));
  const conf = VOICES[lang];
  if (!conf || !text) {
    return Response.json({ error: "Provide lang (de/fr/en) and text." }, { status: 400 });
  }

  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) {
    // Not configured yet — client uses the browser's best neural voice.
    return Response.json(
      { error: "Neural voice not configured", provider: null },
      { status: 501, headers: { "Cache-Control": "no-store" } },
    );
  }

  const ratePct = `${rate >= 1 ? "+" : ""}${Math.round((rate - 1) * 100)}%`;
  const hash = createHash("sha256")
    .update(`${lang}|${conf.voice}|${ratePct}|${text}`)
    .digest("hex");

  try {
    await connectDb();
    const cached = await TtsCache.findOne({ hash }).lean();
    if (cached?.audio?.length) {
      TtsCache.updateOne({ hash }, { $inc: { hits: 1 } }).catch(() => {});
      return audioResponse(Buffer.from(cached.audio), "hit");
    }
  } catch { /* cache is an optimisation; generation below still works */ }

  const ip = (req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  if (genRateLimited(ip)) {
    return Response.json({ error: "Voice limit reached for this hour." }, { status: 429 });
  }

  const ssml =
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${conf.locale}">` +
    `<voice name="${conf.voice}"><prosody rate="${ratePct}">${escXml(text)}</prosody></voice></speak>`;

  let res: Response;
  try {
    res = await fetch(
      `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": key,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
          "User-Agent": "DeuFra",
        },
        body: ssml,
        signal: AbortSignal.timeout(15000),
      },
    );
  } catch {
    return Response.json({ error: "Voice provider unreachable." }, { status: 502 });
  }
  if (!res.ok) {
    // Wrong key/region/quota — client falls back to browser voice.
    return Response.json(
      { error: `Voice provider error (${res.status}).` },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
  const audio = Buffer.from(await res.arrayBuffer());
  if (!audio.length) {
    return Response.json({ error: "Empty audio." }, { status: 502 });
  }
  try {
    await connectDb();
    await TtsCache.updateOne(
      { hash },
      { $setOnInsert: { hash, lang, voice: conf.voice, text, audio } },
      { upsert: true },
    );
  } catch { /* serving the audio matters more than caching it */ }
  return audioResponse(audio, "miss");
}
