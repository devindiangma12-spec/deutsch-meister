/**
 * Transactional email via Resend's official API, only when configured:
 * RESEND_API_KEY + MAIL_FROM in Vercel env. No key = no send (returns
 * false); the forgot-password route still answers generically so it
 * never reveals whether an account exists. Set the env vars in Vercel
 * (Dev's own Resend account) to switch delivery on — no code change.
 */
export async function sendMail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key || !from) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
    return res.ok;
  } catch { return false; }
}
export const mailConfigured = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
