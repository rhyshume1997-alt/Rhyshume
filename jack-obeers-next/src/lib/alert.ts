/**
 * A short instant alert to the shop's phone when a food order comes in, on top of the email. Best effort: it never throws and never blocks an order.
 * Two optional routes, each only active when its settings exist in Vercel:
 *  - Text message through Twilio: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM (a Twilio number or sender name), KITCHEN_SMS_TO (the mobile, like +447...).
 *  - Free phone push through ntfy.sh: NTFY_TOPIC (a long random topic name; install the ntfy app and subscribe to it).
 */
export async function alertShop(message: string): Promise<void> {
  const text = message.slice(0, 300);
  const jobs: Promise<unknown>[] = [];
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_FROM: from, KITCHEN_SMS_TO: to, NTFY_TOPIC: topic } = process.env;
  if (sid && token && from && to) {
    jobs.push(
      fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
        method: "POST",
        headers: { Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ To: to, From: from, Body: text }),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }).then((r) => { if (!r.ok) console.error("sms failed", r.status); }),
    );
  }
  if (topic) {
    jobs.push(
      fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, { method: "POST", body: text, headers: { Title: "Jack O'Beers food order" }, cache: "no-store", signal: AbortSignal.timeout(5000) })
        .then((r) => { if (!r.ok) console.error("ntfy failed", r.status); }),
    );
  }
  await Promise.allSettled(jobs);
}
