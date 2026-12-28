/**
 * Transactional email via Resend's official API, only when configured:
 * RESEND_API_KEY + MAIL_FROM in Vercel env. No key = no send (returns
 * false); the forgot-password route still answers generically so it
 * never reveals whether an account exists. Set the env vars in Vercel
 * (Dev's own Resend account) to switch delivery on — no code change.
 *
 * Failures are logged server-side (status + Resend error body) so a
 * silent no-send can be diagnosed from Vercel logs. The API key, the
 * message body (which carries reset/verify tokens) and the full
 * recipient address are never logged.
 */
const cleanEnv = (v: string | undefined) =>
  v?.trim().replace(/^["']|["']$/g, "").trim() || undefined;

export async function sendMail(to: string, subject: string, text: string): Promise<boolean> {
  const key = cleanEnv(process.env.RESEND_API_KEY);
  const from = cleanEnv(process.env.MAIL_FROM);
  if (!key || !from) {
    console.error(
      `[mailer] not configured: RESEND_API_KEY ${key ? "set" : "MISSING"}, MAIL_FROM ${from ? "set" : "MISSING"} — email not sent`,
    );
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(
        `[mailer] Resend rejected send: HTTP ${res.status} to-domain=${to.split("@")[1] || "?"} body=${detail.slice(0, 300)}`,
      );
      return false;
    }
    console.log(`[mailer] sent ok: HTTP ${res.status} to-domain=${to.split("@")[1] || "?"}`);
    return true;
  } catch (err) {
    console.error(`[mailer] send threw: ${err instanceof Error ? err.message : String(err)}`);
    return false;
  }
}
export const mailConfigured = () =>
  !!(cleanEnv(process.env.RESEND_API_KEY) && cleanEnv(process.env.MAIL_FROM));
