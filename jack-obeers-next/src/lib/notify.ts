/**
 * Sends the site's emails (keezer hire alerts, password resets). Server only.
 *
 * Two ways to send. Nothing is sent unless one of them is fully set, so it can never cost money by accident.
 *
 * 1) SMTP (preferred, no new account needed): use the shop's own mailbox, e.g. sales@jackobeers.com
 *      SMTP_HOST   the mailbox provider's outgoing server
 *      SMTP_PORT   optional, defaults to 465 (secure) or 587
 *      SMTP_USER   the mailbox login, e.g. sales@jackobeers.com
 *      SMTP_PASS   the mailbox password (or app password)
 *      NOTIFY_FROM e.g. "Jack O'Beers <sales@jackobeers.com>"
 * 2) Resend's HTTP API (free tier), only used when SMTP is not set:
 *      RESEND_API_KEY, NOTIFY_FROM (an address on a domain verified in Resend)
 *
 *   OWNER_NOTIFY_EMAIL  where alerts go (the shop's inbox)
 * A failure is logged and never stops the customer's request from being saved.
 */
import nodemailer from "nodemailer";
import { getContact } from "@/lib/settings-store";

function smtpReady(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.NOTIFY_FROM);
}

function resendReady(): boolean {
  return !!(process.env.RESEND_API_KEY && process.env.NOTIFY_FROM);
}

const clean = (s: string) => s.replace(/[\r\n]+/g, " ").slice(0, 150);

async function deliver(to: string, subject: string, body: string, replyTo?: string): Promise<boolean> {
  try {
    if (smtpReady()) {
      const port = Number(process.env.SMTP_PORT) || 465;
      const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transport.sendMail({ from: process.env.NOTIFY_FROM, to, subject: clean(subject), text: body.slice(0, 4000), ...(replyTo ? { replyTo } : {}) });
      return true;
    }
    if (!resendReady()) return false;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.NOTIFY_FROM, to: [to], subject: clean(subject), text: body.slice(0, 4000), ...(replyTo ? { reply_to: replyTo } : {}) }),
      cache: "no-store",
    });
    if (!res.ok) console.error("mail failed", res.status);
    return res.ok;
  } catch (e) {
    console.error("mail failed", e);
    return false;
  }
}

export function notifyReady(): boolean {
  return !!process.env.OWNER_NOTIFY_EMAIL && (smtpReady() || resendReady());
}

export async function notifyOwners(subject: string, body: string, replyTo?: string): Promise<boolean> {
  if (!notifyReady()) return false;
  const to = (await getContact().catch(() => null))?.alertEmail || (process.env.OWNER_NOTIFY_EMAIL as string);
  return deliver(to, subject, body, replyTo);
}

/** Sends one email to one person (password reset). Same switches as notifyOwners, but the address is passed in. */
export function mailReady(): boolean {
  return smtpReady() || resendReady();
}

export async function sendMail(to: string, subject: string, body: string, replyTo?: string): Promise<boolean> {
  if (!mailReady()) return false;
  return deliver(to, subject, body, replyTo);
}

/** How the site sends email, for the owners page status panel. */
export function mailRoute(): "mailbox" | "resend" | "off" {
  return smtpReady() ? "mailbox" : resendReady() ? "resend" : "off";
}
