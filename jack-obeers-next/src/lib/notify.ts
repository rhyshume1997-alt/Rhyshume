/**
 * Tells the shop by email when something needs them (a keezer hire request). Server only.
 *
 * Uses Resend's HTTP API, which has a free tier. It does nothing unless ALL of these are set, so it can never cost money by accident:
 *   RESEND_API_KEY      from the Resend account
 *   NOTIFY_FROM         an address on a domain verified in Resend, e.g. "Jack O'Beers website <website@jackobeers.com>"
 *   OWNER_NOTIFY_EMAIL  where alerts go (the shop's inbox)
 * A failure is logged and never stops the customer's request from being saved.
 */
export function notifyReady(): boolean {
  return !!(process.env.RESEND_API_KEY && process.env.NOTIFY_FROM && process.env.OWNER_NOTIFY_EMAIL);
}

export async function notifyOwners(subject: string, body: string, replyTo?: string): Promise<boolean> {
  if (!notifyReady()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.NOTIFY_FROM, to: [process.env.OWNER_NOTIFY_EMAIL], subject: subject.replace(/[\r\n]+/g, " ").slice(0, 150), text: body.slice(0, 4000), ...(replyTo ? { reply_to: replyTo } : {}) }),
      cache: "no-store",
    });
    if (!res.ok) console.error("notify failed", res.status);
    return res.ok;
  } catch (e) {
    console.error("notify failed", e);
    return false;
  }
}

/** Sends one email to one person (password reset). Same switches as notifyOwners, but the address is passed in. */
export function mailReady(): boolean {
  return !!(process.env.RESEND_API_KEY && process.env.NOTIFY_FROM);
}

export async function sendMail(to: string, subject: string, body: string): Promise<boolean> {
  if (!mailReady()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.NOTIFY_FROM, to: [to], subject: subject.replace(/[\r\n]+/g, " ").slice(0, 150), text: body.slice(0, 4000) }),
      cache: "no-store",
    });
    if (!res.ok) console.error("mail failed", res.status);
    return res.ok;
  } catch (e) {
    console.error("mail failed", e);
    return false;
  }
}
