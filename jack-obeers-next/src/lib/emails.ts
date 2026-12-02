/**
 * The emails the site sends to customers. Server only. Plain text on purpose: it always reads, never lands in a layout that breaks.
 * Every one is sent through sendMail (Resend or the shop mailbox) and a failure is logged, never thrown, so it can never stop a request,
 * a booking or a sign-up from being saved. Replies go to the shop's own address.
 *
 *   hire request received   sent when someone asks for the keezer
 *   hire confirmed          sent when Michael or Tanya press Confirm on the owners page
 *   hire declined or cancelled, and dates changed   sent when the shop changes a booking
 *   hire reminder           sent the day before the hire starts, by the daily job at /api/cron/hire-reminders
 *   Draught Club welcome    sent when an owner adds a member, with their sign-up code
 *   newsletter welcome      sent once when someone joins the newsletter, with an unsubscribe link
 */
import { SHOP } from "@/lib/brand";
import type { HireBooking } from "@/lib/hire";
import { sendMail } from "@/lib/notify";
import { unsubscribeLink } from "@/lib/newsletter-store";
import { refOf } from "@/lib/hire-store";

const SIGN_OFF = `Jack O'Beers and Deli\n${SHOP.address.join(", ")}\n${SHOP.phone}  ${SHOP.email}`;

const first = (name: string) => name.trim().split(/\s+/)[0] || "there";

/** 2026-12-29 to "Tue 29 Dec 2026". */
function nice(key: string): string {
  const d = new Date(`${key}T12:00:00Z`);
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
const when = (b: Pick<HireBooking, "start" | "end">) => (b.start === b.end ? nice(b.start) : `${nice(b.start)} to ${nice(b.end)}`);
const how = (b: Pick<HireBooking, "mode" | "address">) => (b.mode === "deliver" ? `We bring it to you at ${b.address}, before your first day, and collect it after your last.` : "You collect it from the shop and bring it back after your last day.");

async function send(to: string, subject: string, body: string): Promise<boolean> {
  try { return await sendMail(to, subject, body, SHOP.email); } catch (e) { console.error("customer email failed", e); return false; }
}

export function hireReceived(b: HireBooking, id: string): Promise<boolean> {
  return send(b.email, `We have your keezer hire request (${refOf(id)})`, [
    `Hi ${first(b.name)},`,
    "",
    "Thanks for asking about hiring our keezer. This is just to say we have your request.",
    "",
    `Dates: ${when(b)}`,
    how(b),
    `Your reference: ${refOf(id)}`,
    "",
    "This is a request, not a booking yet, and nothing has been charged. We will get back to you shortly to agree the price, the deposit and the times.",
    "",
    `If anything changes, reply to this email or call us on ${SHOP.phone}.`,
    "",
    SIGN_OFF,
  ].join("\n"));
}

export function hireConfirmed(b: HireBooking): Promise<boolean> {
  return send(b.email, `Your keezer hire is confirmed: ${when(b)}`, [
    `Hi ${first(b.name)},`,
    "",
    "Good news, your keezer hire is confirmed.",
    "",
    `Dates: ${when(b)}`,
    how(b),
    `Your reference: ${refOf(b.id)}`,
    "",
    "We will send you a reminder the day before. You pay for the beer you actually pour, counted when the keezer comes back.",
    "",
    `Need to change anything? Reply to this email or call us on ${SHOP.phone}.`,
    "",
    SIGN_OFF,
  ].join("\n"));
}

export function hireCancelled(b: HireBooking, why: "declined" | "cancelled"): Promise<boolean> {
  return send(b.email, why === "declined" ? `About your keezer hire request: ${when(b)}` : `Your keezer hire is cancelled: ${when(b)}`, [
    `Hi ${first(b.name)},`,
    "",
    why === "declined" ? "Thanks for asking about hiring our keezer. Sorry, we are not able to do it for the dates you asked for." : "This is to let you know your keezer hire has been cancelled.",
    "",
    `Dates: ${when(b)}`,
    `Your reference: ${refOf(b.id)}`,
    "",
    "Nothing has been charged. If you would like to try different dates, you can ask again on our website, or reply to this email or call us and we will see what we can do.",
    "",
    SIGN_OFF,
  ].join("\n"));
}

export function hireDatesChanged(b: HireBooking): Promise<boolean> {
  return send(b.email, `Your keezer hire dates have changed: ${when(b)}`, [
    `Hi ${first(b.name)},`,
    "",
    "The dates for your keezer hire have been changed. These are your dates now:",
    "",
    `Dates: ${when(b)}`,
    how(b),
    `Your reference: ${refOf(b.id)}`,
    "",
    `If that is not right, reply to this email or call us on ${SHOP.phone}.`,
    "",
    SIGN_OFF,
  ].join("\n"));
}

export function hireReminder(b: HireBooking): Promise<boolean> {
  return send(b.email, `Tomorrow: your keezer, ${when(b)}`, [
    `Hi ${first(b.name)},`,
    "",
    b.mode === "deliver" ? "Just a reminder that your keezer arrives tomorrow." : "Just a reminder that your keezer is ready for you to collect from tomorrow.",
    "",
    `Dates: ${when(b)}`,
    how(b),
    b.mode === "collect" ? `We are open ${SHOP.hours}` : "",
    "",
    `Anything you need to tell us, reply to this email or call ${SHOP.phone}.`,
    "",
    SIGN_OFF,
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n"));
}

export function clubWelcome(name: string, email: string, tier: "regular" | "legend", code: string): Promise<boolean> {
  const label = tier === "legend" ? "The Legend" : "The Regular";
  const base = process.env.SITE_URL || "https://jackobeers.com";
  return send(email, "Welcome to the Draught Club", [
    `Hi ${first(name)},`,
    "",
    `Welcome to the Draught Club. You are in as ${label}.`,
    "",
    "To switch on your member page:",
    `1. Go to ${base}/members`,
    `2. Under \"First time here?\", type this email address and this sign-up code: ${code}`,
    "3. Pick a password of your own (at least 10 characters)",
    "",
    "The code works for 14 days, so set it up soon. If it runs out, ask us and we will send a new one.",
    "",
    SIGN_OFF,
  ].join("\n"));
}

export function newsletterWelcome(email: string): Promise<boolean> {
  return send(email, "You're on the Jack O'Beers list", [
    "Hi,",
    "",
    "Thanks for joining the Jack O'Beers list. You will hear from us about new beers, events and offers, not too often.",
    "",
    `Pop in any time. We are at ${SHOP.address.join(", ")}, open ${SHOP.hours}`,
    "",
    SIGN_OFF,
    "",
    "--",
    `Changed your mind? Unsubscribe any time: ${unsubscribeLink(email)}`,
  ].join("\n"));
}
