import { BasketBehaviour } from "@/components/BasketBehaviour";
import { getCatalogue } from "@/lib/catalogue";
import { authStatus, getOwner, hasOwnPassword } from "@/lib/auth";
import { eventsBackend, listOwnerEvents } from "@/lib/events-store";
import { toggleProduct, addSponsor, deleteEvent, logout, logPints, removeSponsor, savePrices, setHireStatus } from "./actions";
import { getSettings } from "@/lib/settings-store";
import { notifyReady } from "@/lib/notify";
import { hireBackend, listBookings, refOf } from "@/lib/hire-store";
import { HIRE, STATUS_LABEL, HOLDING, settle, type HireStatus } from "@/lib/hire";
import { prettyDate } from "@/lib/london";
import { turnstileSiteKey } from "@/lib/turnstile";
import { EventForm, LoginForm, MemberForm, MemberRowActions, OfferForm, PasswordForm, PriceRowForm, ProductForm, NewsletterSendForm, ContactForm, TapForm, HoursForm, DeliveryForm, ResetButton, BannerForm, AskRhysForm } from "./forms";
import { listSubscribers, newsletterLive, type Subscriber } from "@/lib/newsletter-store";
import { mailRoute } from "@/lib/notify";
import { getContact, getDeliveryPostcodes, getHours, getTaps } from "@/lib/settings-store";
import { getOffers, listMembers, membersLive, type LiveOffer, type MemberRow } from "@/lib/member-store";
import { listPriceRows, priceEditorReady, PRODUCT_TYPES } from "@/lib/product-prices";
import { customerReport, type Bucket, type CustomerReport } from "@/lib/customer-report";

export const metadata = { title: "Owners", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function when(date: string, time: string): string {
  const d = new Date(date + "T12:00:00");
  const day = Number.isNaN(d.getTime()) ? date : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  return time ? `${day}, ${time}` : day;
}

const BucketTable = ({ title, rows }: { title: string; rows: Bucket[] }) => (
  <table className="own-table" style={{ width: "100%", borderCollapse: "collapse", marginBottom: "1.25rem" }}>
    <caption style={{ textAlign: "left", fontWeight: 700, padding: ".25rem 0" }}>{title}</caption>
    <thead><tr><th scope="col" style={{ textAlign: "left" }}>Area</th><th scope="col" style={{ textAlign: "right" }}>Customers</th><th scope="col" style={{ textAlign: "right" }}>Orders</th></tr></thead>
    <tbody>{rows.map((r) => <tr key={r.label}><td>{r.label}</td><td style={{ textAlign: "right" }}>{r.customers}</td><td style={{ textAlign: "right" }}>{r.orders}</td></tr>)}</tbody>
  </table>
);

export default async function Page() {
  const catalogue = await getCatalogue();
  const owner = await getOwner();
  const status = authStatus();
  const backend = eventsBackend();
  const mustChange = !!owner && !owner.demo && !(await hasOwnPassword(owner.name));
  const events = owner && !mustChange ? await listOwnerEvents() : [];
  const settings = owner ? await getSettings() : null;
  let report: CustomerReport | null = null;
  let reportError = false;
  if (owner && priceEditorReady()) {
    try { report = await customerReport(); } catch (e) { console.error("customer report failed", e); reportError = true; }
  }
  const contact = await getContact().catch(() => null);
  const hoursList = await getHours().catch(() => []);
  const deliveryList = await getDeliveryPostcodes().catch(() => []);
  const banner = settings?.banner ?? null;
  const changeLog = owner && !owner.demo ? settings?.log ?? [] : [];
  const route = mailRoute();
  const lights: { name: string; ok: boolean; note: string }[] = [
    { name: "Shopify", ok: hireBackend() === "shopify", note: hireBackend() === "shopify" ? "Connected" : "Not connected, changes are not saved for real" },
    { name: "Email", ok: route !== "off", note: route === "mailbox" ? "Sending from the shop mailbox" : route === "resend" ? "Sending through Resend" : "Not switched on, emails will not send" },
    { name: "Alert emails", ok: !!(contact?.alertEmail || process.env.OWNER_NOTIFY_EMAIL), note: contact?.alertEmail || process.env.OWNER_NOTIFY_EMAIL ? "Booking alerts have somewhere to go" : "No alert address set" },
    { name: "Online checkout", ok: process.env.CHECKOUT_ENABLED === "true", note: process.env.CHECKOUT_ENABLED === "true" ? "On, customers can pay online" : "Off, customers pop in or call" },
  ];
  const tapList = await getTaps().catch(() => []);
  let subs: Subscriber[] = [];
  let members: MemberRow[] = [];
  let membersError = false;
  let offers: LiveOffer[] = [];
  if (owner && !owner.demo && !mustChange && membersLive()) {
    try { subs = await listSubscribers(); } catch (e) { console.error("subscribers load failed", e); }
    try { [members, offers] = await Promise.all([listMembers(), getOffers()]); } catch (e) { console.error("members load failed", e); membersError = true; }
  }
  let priceRows: Awaited<ReturnType<typeof listPriceRows>> = [];
  let priceError = false;
  if (owner && !owner.demo && !mustChange && priceEditorReady()) { try { priceRows = await listPriceRows(); } catch (e) { console.error("price list failed", e); priceError = true; } }
  const hires = owner && !mustChange ? (await listBookings()).filter((b) => HOLDING.includes(b.status) || b.status === "completed").reverse() : [];
  return (
    <>
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">For Michael and Tanya</p>
            <h1 className="h2">Owners. <em>Add and remove events.</em></h1>
          </div>
        </section>
        <section className="cream" style={{ background: "var(--cream)", paddingTop: "4rem" }}>
          <div className="wrap own">
            {!owner ? (
              status.ready ? (
                <>
                  <h2 className="h3">Sign in</h2>
                  <LoginForm siteKey={turnstileSiteKey()} />
                </>
              ) : (
                <p className="lede">Owner sign-in is not set up yet. <span className="tbc">Logins to be created</span></p>
              )
            ) : (
              <>
                <div className="own-bar">
                  Signed in as <b>{owner.name}</b>
                  {owner.demo && <span className="tbc">demo login</span>}
                  <form action={logout} style={{ display: "inline" }}><button className="btn ghost on-cream sm" style={{ color: "var(--ink)" }} type="submit">Sign out</button></form>
                </div>
                {mustChange ? (
                  <>
                    <h2 className="h3">Choose your own password</h2>
                    <p>You signed in with a starter password. Pick one only you know, then everything else on this page opens up.</p>
                    <PasswordForm />
                  </>
                ) : (
                <>
                {backend === "mock" && (
                  <p className="own-warn"><b>Practice mode.</b> Events added here are not in Shopify and disappear when the site restarts. They do show on the Events page so you can see how it looks.</p>
                )}
                <h2 className="h3">Add an event</h2>
                <EventForm siteKey={turnstileSiteKey()} />
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Events now</h2>
                {events.length === 0 ? (
                  <p>No events yet.</p>
                ) : (
                  <ul className="own-list">
                    {events.map((e) => (
                      <li key={e.id}>
                        <div>
                          <b>{e.title}</b>
                          <br />
                          <small>{when(e.date, e.time)} · {e.price > 0 ? `£${e.price.toFixed(2)} a ticket` : "free"}</small>
                        </div>
                        <details>
                          <summary>Delete</summary>
                          <form action={deleteEvent}>
                            <input type="hidden" name="id" value={e.id} />
                            <p>Delete &ldquo;{e.title}&rdquo;? It comes off the website straight away.</p>
                            <button className="btn dk sm" type="submit">Yes, delete it</button>
                          </form>
                        </details>
                      </li>
                    ))}
                  </ul>
                )}
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Keezer hire</h2>
                {hireBackend() === "mock" && <p className="own-warn"><b>Practice mode.</b> Hire requests are kept in memory only and disappear when the site restarts. Nobody is told about a new request, so check here.</p>}
                {!notifyReady() && <p className="own-warn"><b>Email alerts are off.</b> Nobody is emailed when a request comes in, so check this page.</p>}
                <form action={savePrices} className="own-form" style={{ marginBottom: "1.5rem" }}>
                  <h3 className="h3">Prices, in pounds</h3>
                  <div className="own-row">
                    <div><label htmlFor="pr-day">Per day</label><input id="pr-day" name="pricePerDay" inputMode="decimal" defaultValue={settings!.hire.pricePerDay ?? ""} /></div>
                    <div><label htmlFor="pr-dep">Deposit</label><input id="pr-dep" name="deposit" inputMode="decimal" defaultValue={settings!.hire.deposit ?? ""} /></div>
                    <div><label htmlFor="pr-pint">Per pint poured</label><input id="pr-pint" name="pricePerPint" inputMode="decimal" defaultValue={settings!.hire.pricePerPint ?? ""} /></div>
                    <div><label htmlFor="pr-del">Delivery and collection</label><input id="pr-del" name="deliveryFee" inputMode="decimal" defaultValue={settings!.hire.deliveryFee ?? ""} /></div>
                  </div>
                  <label htmlFor="pr-com">Commission note (only for you, never shown to customers)</label>
                  <input id="pr-com" name="commissionNote" defaultValue={settings!.hire.commissionNote ?? ""} />
                  <button className="btn" type="submit">Save prices</button>
                  <p className="note-s">Leave a box empty if the price is not decided. The website then says it is agreed when we reply.</p>
                </form>
                {hires.length === 0 ? <p>No hire requests yet.</p> : (
                  <ul className="own-list">
                    {hires.map((b) => {
                      const next: Record<string, [HireStatus, string][]> = { requested: [["confirmed", "Confirm"], ["declined", "Decline"]], confirmed: [["collected", "Mark as out with customer"], ["cancelled", "Cancel"]], collected: [["completed", "Mark as returned and done"]] };
                      const bill = b.pints != null ? settle(b, b.pints, { ...HIRE, ...settings!.hire }) : null;
                      return (
                        <li key={b.id}>
                          <div>
                            <b>{b.name}</b> <span className="tbc">{STATUS_LABEL[b.status]}</span>
                            <br />
                            <small>{prettyDate(b.start)} to {prettyDate(b.end)} · {b.mode === "deliver" ? `deliver to ${b.address}` : "collects from shop"} · ref {refOf(b.id)}</small>
                            <br />
                            <small><a href={`mailto:${b.email}`}>{b.email}</a> · <a href={`tel:${b.phone}`}>{b.phone}</a>{b.notes ? ` · ${b.notes}` : ""}</small>
                            {bill && (
                              <small style={{ display: "block", marginTop: ".4rem" }}>
                                {bill.lines.map((l) => `${l.label}: ${l.amount === null ? "price not set" : `£${l.amount.toFixed(2)}`}`).join(" · ")}
                                {" · "}{bill.due === null ? "Total due not worked out until every price is set" : `Due after deposit: £${bill.due.toFixed(2)}`}
                              </small>
                            )}
                          </div>
                          <div>
                            {(next[b.status] || []).map(([to, text]) => (
                              <form key={to} action={setHireStatus} style={{ display: "inline-block", marginRight: ".4rem" }}>
                                <input type="hidden" name="id" value={b.id} /><input type="hidden" name="from" value={b.status} /><input type="hidden" name="to" value={to} />
                                <button className="btn dk sm" type="submit">{text}</button>
                              </form>
                            ))}
                            {(b.status === "collected" || b.status === "completed") && (
                              <form action={logPints} style={{ marginTop: ".4rem" }}>
                                <input type="hidden" name="id" value={b.id} />
                                <label className="vh" htmlFor={`p-${b.id}`}>Pints poured</label>
                                <input id={`p-${b.id}`} name="pints" type="number" min="0" max="4999" step="1" defaultValue={b.pints ?? ""} placeholder="Pints poured" />
                                <button className="btn ghost on-cream sm" type="submit">Save pints</button>
                              </form>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Sponsors</h2>
                <ul className="own-list">
                  {settings!.sponsors.map((sp) => (
                    <li key={sp.name}>
                      <div><b>{sp.name}</b>{sp.note ? <><br /><small>{sp.note}</small></> : null}</div>
                      <form action={removeSponsor}><input type="hidden" name="name" value={sp.name} /><button className="btn dk sm" type="submit">Remove</button></form>
                    </li>
                  ))}
                </ul>
                <form action={addSponsor} className="own-form">
                  <label htmlFor="sp-n">Add a sponsor</label>
                  <input id="sp-n" name="name" maxLength={80} required />
                  <label htmlFor="sp-note">One line about them (optional)</label>
                  <input id="sp-note" name="note" maxLength={140} />
                  <label htmlFor="sp-u">Their website, starting https:// (optional)</label>
                  <input id="sp-u" name="url" type="url" />
                  <button className="btn" type="submit">Add sponsor</button>
                </form>
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Is everything working?</h2>
                <ul className="own-list">
                  {lights.map((l) => (<li key={l.name}><div><b>{l.ok ? "OK" : "Needs attention"}: {l.name}</b><small>{l.note}</small></div></li>))}
                </ul>
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Message across the top of the site</h2>
                <BannerForm banner={banner} />
                {contact && (<>
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Contact details and links</h2>
                <p className="note-s">Change the email, phone and social links shown on the website, and where the alerts go. Leave a box empty to use the original.</p>
                <ContactForm values={{ email: contact.email, phone: contact.phone, instagram: contact.instagram, facebook: contact.facebook, alertEmail: contact.alertEmail || "" }} />
                <ResetButton section="contact" />
                </>)}
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Opening hours</h2>
                <p className="note-s">These show on the website and decide the &ldquo;Open now&rdquo; badge. Tick Closed for a day the shop is shut. Change them for Christmas or bank holidays, then change them back.</p>
                <HoursForm hours={hoursList} />
                <ResetButton section="hours" />
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Delivery areas</h2>
                <p className="note-s">Customers can type their postcode in the basket to see if you deliver. Write G62 for a whole area, G62 8 for part of it, or a full postcode. This is a guide: Shopify&rsquo;s own delivery settings decide what checkout accepts, so keep them matching.</p>
                <DeliveryForm postcodes={deliveryList} />
                <ResetButton section="delivery" />
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>What is on tap</h2>
                <p className="note-s">This is the list on the On tap page. Change a name, price or description and press Save. Leave a price empty to hide it. Use Remove for a keg that has finished.</p>
                <ul className="own-list">
                  {tapList.map((t, i) => (<li key={`${i}-${t.name}`}><TapForm tap={t} index={i} /></li>))}
                </ul>
                <h3 className="h3" style={{ marginTop: "1.5rem" }}>Add a tap</h3>
                <TapForm />
                <ResetButton section="taps" />
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Newsletter</h2>
                {!newsletterLive() ? <p className="note-s">The newsletter works once the shop is connected.</p> : (
                  <>
                    <p className="note-s">{subs.length} {subs.length === 1 ? "person is" : "people are"} signed up. Type your message, press &ldquo;Send a test to me&rdquo; first, then &ldquo;Send to everyone&rdquo;. Every email gets an unsubscribe link automatically.</p>
                    <NewsletterSendForm siteKey={turnstileSiteKey()} />
                    {subs.length > 0 && (<details><summary>Who is signed up</summary><ul className="own-list">{subs.map((s) => (<li key={s.id}><div><small>{s.email}</small></div></li>))}</ul></details>)}
                  </>
                )}
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Draught Club members</h2>
                {!membersLive() ? <p className="note-s">Members work once the shop is connected.</p> : membersError ? <p className="note-s">Could not load the members just now. Try again in a minute.</p> : (
                  <>
                    <p className="note-s">Add a member, then give them the sign-up code. They use it once at jackobeers.com/members to choose their own password. Lost a password? Press &ldquo;New sign-up code&rdquo; and give them the new one.</p>
                    <MemberForm siteKey={turnstileSiteKey()} />
                    {members.length === 0 ? <p className="note-s">No members yet.</p> : (
                      <ul className="own-list">
                        {members.map((m) => (
                          <li key={m.id}>
                            <div><b>{m.name}</b><small>{m.email} · {m.tier === "legend" ? "The Legend" : "The Regular"} · {m.claimed ? "signed up" : "waiting for their code"}</small></div>
                            <MemberRowActions id={m.id} tier={m.tier} />
                          </li>
                        ))}
                      </ul>
                    )}
                    <h2 className="h3" style={{ marginTop: "2.5rem" }}>Member offers</h2>
                    <p className="note-s">What members see on their page. Switch one off to hide it without deleting it.</p>
                    <ul className="own-list">
                      {offers.map((o) => (<li key={o.id}><OfferForm offer={o} /></li>))}
                    </ul>
                    <h3 className="h3" style={{ marginTop: "1.5rem" }}>Add an offer</h3>
                    <OfferForm />
                  </>
                )}
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Add a product</h2>
                {priceEditorReady() ? <ProductForm siteKey={turnstileSiteKey()} types={PRODUCT_TYPES} /> : <p className="note-s">Adding products works once the shop is connected.</p>}
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Product prices</h2>
                {priceError ? <p className="note-s">Could not load the products just now. Try again in a minute, or use Shopify.</p> : !priceRows.length ? <p className="note-s">Product prices appear here once the shop is connected.</p> : (
                  <ul className="own-list">
                    {priceRows.map((r) => (
                      <li key={r.variantId}>
                        <div><b>{r.title}</b>{r.variant ? ` (${r.variant})` : ""}<small>{r.type || "No type"}{r.status !== "ACTIVE" ? ` · ${r.status.toLowerCase()}` : ""}</small></div>
                        <div style={{ display: "grid", gap: ".4rem", justifyItems: "end" }}>
                          <PriceRowForm productId={r.productId} variantId={r.variantId} price={r.price} />
                          <form action={toggleProduct}><input type="hidden" name="productId" value={r.productId} /><input type="hidden" name="active" value={r.status === "ACTIVE" ? "0" : "1"} /><button className="btn dk sm" type="submit">{r.status === "ACTIVE" ? "Hide from the shop" : "Show on the shop"}</button></form>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="note-s">This changes the real price in Shopify. Descriptions, photos of existing products and stock levels are done in Shopify itself.</p>
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Where your customers live</h2>
                {reportError ? <p className="note-s">Could not load the customer report just now. Try again in a few minutes.</p> : report ? (
                  <>
                    <p>{report.total} customers in Shopify. {report.withAddress} have an address, {report.inDeliveryArea} of those are in your delivery area, and {report.subscribed} have joined the newsletter.{report.truncated ? " (Showing the first 5,000 only.)" : ""}</p>
                    {report.withAddress === 0 ? <p className="note-s">No customers have an address saved yet. This fills in as people order and sign up with a delivery address.</p> : (
                      <>
                        <BucketTable title="By postcode area" rows={report.districts} />
                        <BucketTable title="By postcode sector (the delivery area is made of these)" rows={report.sectors} />
                        <BucketTable title="By town" rows={report.towns} />
                      </>
                    )}
                    <p className="note-s">Counts only. No names, emails or street addresses are shown here.</p>
                  </>
                ) : <p className="note-s">The customer report appears once the shop is connected.</p>}
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Ask Rhys for a change</h2>
                <p className="note-s">Want something changed that you cannot do here, like new wording, a new page or a fix? Write it here and it goes to Rhys by email.</p>
                <AskRhysForm siteKey={turnstileSiteKey()} />
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>What has been changed</h2>
                {changeLog.length === 0 ? <p className="note-s">Nothing yet. Changes you make on this page will be listed here.</p> : (
                  <ul className="own-list">
                    {changeLog.slice(0, 30).map((c, i) => (<li key={i}><div><b>{c.what}</b><small>{c.who} · {new Date(c.at).toLocaleString("en-GB", { timeZone: "Europe/London", dateStyle: "medium", timeStyle: "short" })}</small></div></li>))}
                  </ul>
                )}
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Where to change things</h2>
                <ul className="own-help">
                  <li><b>On this page:</b> new products, product prices, hiding products, events, keezer hire requests and prices, sponsors, your password.</li>
                  <li><b>In your Shopify admin:</b> descriptions, photos of existing products, stock levels, orders and delivery settings. <a href="https://admin.shopify.com/store/jack-o-beers/products" target="_blank" rel="noopener noreferrer">Open Shopify products<span className="vh"> (opens in a new tab)</span></a></li>
                  <li><b>Changes to wording, layout or new pages:</b> ask Rhys.</li>
                </ul>
                <h2 className="h3" style={{ marginTop: "2.5rem" }}>Change my password</h2>
                <PasswordForm />
                </>
                )}
              </>
            )}
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
