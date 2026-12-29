import { BasketBehaviour } from "@/components/BasketBehaviour";
import { categoryOf } from "@/lib/categories";
import { depositOf } from "@/lib/keezer-sale";
import { getCatalogue } from "@/lib/catalogue";
import { authStatus, getOwner, hasOwnPassword } from "@/lib/auth";
import { eventsBackend, listOwnerEvents } from "@/lib/events-store";
import { deleteEvent, deleteHire, deleteMealBooking, markFoodReady, deleteSantaBooking, logout, logPints, removeBlocked, removeSpecial, savePrices, setHireStatus } from "./actions";
import { getSettings } from "@/lib/settings-store";
import { notifyReady } from "@/lib/notify";
import { hireBackend, listBookings, refOf } from "@/lib/hire-store";
import { HIRE, STATUS_LABEL, HOLDING, settle, type HireStatus } from "@/lib/hire";
import { londonDate, prettyDate } from "@/lib/london";
import { listMeals } from "@/lib/meal-store";
import { listFood } from "@/lib/food-store";
import { clock } from "@/lib/food";
import { listSanta } from "@/lib/santa-store";
import { SANTA, santaSlotLabel, santaTotal } from "@/lib/santa";
import { slotLabel } from "@/lib/meal";
import { turnstileSiteKey } from "@/lib/turnstile";
import { EventForm, LoginForm, MemberForm, MemberRowActions, OfferForm, PasswordForm, PriceRowForm, ProductForm, ProductEditForm, SponsorForm, NewsletterSendForm, TapsEmailForm, ContactForm, TapForm, VoucherSetupForm, VoucherAmountForm, KeezerSaleForm, HoursForm, ZonesForm, ResetButton, BannerForm, AskRhysForm, EventEditForm, BlockedForm, SpecialForm, ChangeDatesForm, PhoneBookingForm } from "./forms";
import { AboutForm, MenuEditor, OfferForm as DeliveryOfferForm, ProductStateButtons, ShelvesForm } from "./content-forms";
import { OwnersDesk } from "./owners-desk";
import { listSubscribers, newsletterLive, type Subscriber } from "@/lib/newsletter-store";
import { mailRoute } from "@/lib/notify";
import { getAbout, getBlocked, getContact, getKeezerSale, getDeliveryPostcodes, getMenuContent, getOffer, getShelves, getSpecial, getTaps, getWeeklyHours, getZones } from "@/lib/settings-store";
import { getOffers, listMembers, membersLive, type LiveOffer, type MemberRow } from "@/lib/member-store";
import { listProducts, priceEditorReady, PRODUCT_TYPES, shelfTagOf, shopStateOf } from "@/lib/product-prices";
import { audienceOf } from "@/lib/offers";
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
  const hoursList = await getWeeklyHours().catch(() => []);
  const blockedList = owner && !mustChange ? await getBlocked().catch(() => []) : [];
  const specialList = owner && !mustChange ? await getSpecial().catch(() => []) : [];
  const deliveryList = await getDeliveryPostcodes().catch(() => []);
  const zoneList = await getZones().catch(() => []);
  const santa = (await listSanta().catch(() => [])).filter((m) => m.date >= londonDate());
  const meals = (await listMeals().catch(() => [])).filter((m) => m.date >= londonDate());
  const foods = (await listFood().catch(() => [])).filter((f) => f.date >= londonDate());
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
  const keezerSale = await getKeezerSale();
  const aboutCopy = owner && !mustChange ? await getAbout().catch(() => null) : null;
  const menuCopy = owner && !mustChange ? await getMenuContent().catch(() => null) : null;
  const shelfList = owner && !mustChange ? await getShelves().catch(() => []) : [];
  const deliveryOffer = owner && !mustChange ? await getOffer().catch(() => null) : null;
  let subs: Subscriber[] = [];
  let members: MemberRow[] = [];
  let membersError = false;
  let offers: LiveOffer[] = [];
  if (owner && !owner.demo && !mustChange && membersLive()) {
    try { subs = await listSubscribers(); } catch (e) { console.error("subscribers load failed", e); }
    try { [members, offers] = await Promise.all([listMembers(), getOffers()]); } catch (e) { console.error("members load failed", e); membersError = true; }
  }
  let productRows: Awaited<ReturnType<typeof listProducts>> = [];
  let priceError = false;
  if (owner && !owner.demo && !mustChange && priceEditorReady()) { try { productRows = await listProducts(); } catch (e) { console.error("price list failed", e); priceError = true; } }
  const hires = owner && !mustChange ? (await listBookings()).filter((b) => HOLDING.includes(b.status) || b.status === "completed").reverse() : [];
  return (
    <>
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">For Michael and Tanya</p>
            <h1 className="h2">Owners. <em>Change anything on the website.</em></h1>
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
                <p className="lede">Pick a section from the menu. What you change is on the website straight away.</p>
                <OwnersDesk>
                {aboutCopy && menuCopy && deliveryOffer && (<>
                <div className="own-pane" data-own="about-us">
                <h2 className="h3 own-first" id="about-us">About us</h2>
                <p className="note-s">This is the welcome on the home page and the About page. Write it in your own words.</p>
                <AboutForm about={aboutCopy} />
                </div>
                <div className="own-pane" data-own="shop-sections">
                <h2 className="h3" id="shop-sections">Shop sections</h2>
                <p className="note-s">Deli, fridge, taps and takeaway are separate. Add another whenever you need one, for gin or anything else. Hide a section to take it off the website without deleting it. Tick delivery where customers can have it sent.</p>
                <ShelvesForm shelves={shelfList} />
                </div>
                <div className="own-pane" data-own="the-menu">
                <h2 className="h3" id="the-menu">The menu</h2>
                <p className="note-s">Dishes, prices and the lunch deal. Tick “customers can order this” for anything that should be on the order form. Leave wine and warmers unticked. Press Save menu when you are done.</p>
                <MenuEditor key={menuCopy.sections.map((s) => s.id + s.lines.length + s.title).join("|")} menu={menuCopy} shelves={shelfList} />
                </div>
                </>)}
                <div className="own-pane" data-own="events">
                <h2 className="h3" id="add-an-event">Add an event</h2>
                <EventForm siteKey={turnstileSiteKey()} />
                <h2 className="h3" id="events-now">Events now</h2>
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
                          <summary>Edit</summary>
                          <EventEditForm ev={e} />
                        </details>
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
                </div>
                <div className="own-pane" data-own="food-orders">
                <h2 className="h3" id="food-orders">Food orders</h2>
                {foods.length === 0 ? <p className="note-s">No food orders coming up.</p> : (
                  <ul className="own-list">
                    {foods.map((f) => (
                      <li key={f.id}>
                        <b>{prettyDate(f.date)}, {clock(f.time)}</b>, {f.mode === "sit-in" ? "SIT IN" : f.mode === "deliver" ? "DELIVERY" : "COLLECT"}, {f.total}, {f.pay === "online" ? (f.paid ? "PAID ONLINE" : "ONLINE PAYMENT NOT YET MADE") : "PAYS ON ARRIVAL"}{f.mode === "deliver" && f.address ? <><br />{f.address}{f.postcode ? `, ${f.postcode}` : ""}</> : null}<br />
                        {f.items}<br />
                        {f.name}, {f.email}, {f.phone}{f.notes ? <><br />Notes: {f.notes}</> : null}
                        {f.email ? (f.tags.includes("ready") ? <><br /><span className="note-s">Customer told it is ready.</span></> : (
                          <form action={markFoodReady}><input type="hidden" name="id" value={f.id} /><button className="btn dk sm" type="submit">Food is ready: email the customer</button></form>
                        )) : null}
                      </li>
                    ))}
                  </ul>
                )}
                </div>
                <div className="own-pane" data-own="meal-deal">
                <h2 className="h3" id="meal-deal">Meal deal tables</h2>
                {meals.length === 0 ? <p className="note-s">No meal deal tables booked yet.</p> : (
                  <ul className="own-list">
                    {meals.map((m) => (
                      <li key={m.id}>
                        <b>{prettyDate(m.date)}, {slotLabel(m.slot)}</b>, {m.people} {m.people === 1 ? "person" : "people"}<br />
                        {m.name}, {m.email}, {m.phone}{m.notes ? <><br />Notes: {m.notes}</> : null}
                        <details style={{ marginTop: ".4rem" }}>
                          <summary>Cancel this table</summary>
                          <form action={deleteMealBooking}>
                            <input type="hidden" name="id" value={m.id} />
                            <p>Cancel it for good? The customer is not told, so ring or email them.</p>
                            <button className="btn dk sm" type="submit">Yes, cancel it</button>
                          </form>
                        </details>
                      </li>
                    ))}
                  </ul>
                )}
                </div>
                <div className="own-pane" data-own="santa-lunch">
                <h2 className="h3" id="santa-lunch">Santa lunch bookings</h2>
                {santa.length === 0 ? <p className="note-s">No Santa lunch requests yet.</p> : (
                  <ul className="own-list">
                    {santa.map((m) => (
                      <li key={m.id}>
                        <b>{prettyDate(m.date)}, {santaSlotLabel(m.slot)}</b>, £{santaTotal(m.qty).toFixed(2)} NOT YET PAID<br />
                        {SANTA.tickets.filter((t) => m.qty[t.key] > 0).map((t) => `${m.qty[t.key]} x ${t.name}`).join(", ")}<br />
                        {m.name}, {m.email}, {m.phone}{m.notes ? <><br />Notes: {m.notes}</> : null}
                        <details style={{ marginTop: ".4rem" }}>
                          <summary>Cancel this booking</summary>
                          <form action={deleteSantaBooking}>
                            <input type="hidden" name="id" value={m.id} />
                            <p>Cancel it for good? The customer is not told, so ring or email them.</p>
                            <button className="btn dk sm" type="submit">Yes, cancel it</button>
                          </form>
                        </details>
                      </li>
                    ))}
                  </ul>
                )}
                </div>
                <div className="own-pane" data-own="keezer">
                <h2 className="h3" id="keezer-hire">Keezer hire</h2>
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
                <h3 className="h4" id="days-we-cannot-hire">Days we cannot hire</h3>
                <p className="note-s">Holiday, away, or the keezer is needed for something else. These days are crossed out on the website calendar and nobody can ask for them.</p>
                {blockedList.length > 0 && (
                  <ul className="own-list">
                    {blockedList.map((b) => (
                      <li key={b.from + b.to}>
                        <div><b>{b.from === b.to ? prettyDate(b.from) : `${prettyDate(b.from)} to ${prettyDate(b.to)}`}</b>{b.note ? <><br /><small>{b.note}</small></> : null}</div>
                        <form action={removeBlocked}>
                          <input type="hidden" name="from" value={b.from} /><input type="hidden" name="to" value={b.to} />
                          <button className="btn dk sm" type="submit">Open these days again</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                )}
                <BlockedForm />
                <h3 className="h4" id="add-a-phone-booking">Add a booking taken by phone</h3>
                <p className="note-s">For someone who rang or came in. It is confirmed straight away and holds the dates so nobody else can book them.</p>
                <PhoneBookingForm />
                <h3 className="h4">Hire requests and bookings</h3>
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
                            <small>{b.email ? <a href={`mailto:${b.email}`}>{b.email}</a> : "no email"} · {b.phone ? <a href={`tel:${b.phone}`}>{b.phone}</a> : "no phone"}{b.notes ? ` · ${b.notes}` : ""}</small>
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
                            {(b.status === "requested" || b.status === "confirmed") && (
                              <details style={{ marginTop: ".4rem" }}>
                                <summary>Change the dates</summary>
                                <ChangeDatesForm id={b.id} start={b.start} end={b.end} hasEmail={!!b.email} />
                              </details>
                            )}
                            <details style={{ marginTop: ".4rem" }}>
                              <summary>Delete this booking</summary>
                              <form action={deleteHire}>
                                <input type="hidden" name="id" value={b.id} />
                                <p>Delete it for good? The customer is not told. To tell them, use Decline or Cancel instead.</p>
                                <button className="btn dk sm" type="submit">Yes, delete it</button>
                              </form>
                            </details>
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
                </div>
                <div className="own-pane" data-own="sponsors">
                <h2 className="h3" id="sponsors">Sponsors</h2>
                <p className="note-s">These show on the Sponsors page and the About page. Open one to change its wording, website or logo. Only add a logo once the sponsor has said yes.</p>
                <ul className="own-list own-cards">
                  {settings!.sponsors.map((sp) => (
                    <li key={sp.name}>
                      <details>
                        <summary>{sp.logo && <img src={sp.logo} alt="" width={48} height={24} style={{ objectFit: "contain" }} />} {sp.name}{sp.note ? <small> {sp.note}</small> : null}</summary>
                        <SponsorForm sponsor={sp} />
                      </details>
                    </li>
                  ))}
                </ul>
                <h3 className="h3" style={{ marginTop: "1.5rem" }}>Add a sponsor</h3>
                <SponsorForm />
                </div>
                <div className="own-pane" data-own="status">
                <h2 className="h3" id="is-everything-working">Is everything working?</h2>
                <ul className="own-list">
                  {lights.map((l) => (<li key={l.name}><div><b>{l.ok ? "OK" : "Needs attention"}: {l.name}</b><small>{l.note}</small></div></li>))}
                </ul>
                </div>
                <div className="own-pane" data-own="banner">
                <h2 className="h3" id="message-across-the-top-of-the-site">Message across the top of the site</h2>
                <BannerForm banner={banner} />
                </div>
                <div className="own-pane" data-own="contact">
                {contact && (<>
                <h2 className="h3" id="contact-details-and-links">Contact details and links</h2>
                <p className="note-s">Change the email, phone and social links shown on the website, and where the alerts go. Leave a box empty to use the original.</p>
                <ContactForm values={{ email: contact.email, phone: contact.phone, street: contact.street, town: contact.town, postcode: contact.postcode, instagram: contact.instagram, facebook: contact.facebook, alertEmail: contact.alertEmail || "", socials: contact.socials }} />
                <ResetButton section="contact" />
                </>)}
                </div>
                <div className="own-pane" data-own="hours">
                <h2 className="h3" id="opening-hours">Opening hours</h2>
                <p className="note-s">These show on the website and decide the &ldquo;Open now&rdquo; badge. Tick Closed for a day the shop is shut. Change them for Christmas or bank holidays, then change them back.</p>
                <HoursForm hours={hoursList} />
                <ResetButton section="hours" />
                <h3 className="h4" id="special-days">Christmas, bank holidays and one-off days</h3>
                <p className="note-s">Add a day that is different from the usual week. The website shows it in the 7 days before, and it drops off by itself afterwards, so there is nothing to change back.</p>
                {specialList.length > 0 && (
                  <ul className="own-list">
                    {specialList.map((x) => (
                      <li key={x.date}>
                        <div><b>{prettyDate(x.date)}</b><br /><small>{x.from && x.to ? `${x.from} to ${x.to}` : "Closed"}{x.note ? ` · ${x.note}` : ""}</small></div>
                        <form action={removeSpecial}>
                          <input type="hidden" name="date" value={x.date} />
                          <button className="btn dk sm" type="submit">Remove</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                )}
                <SpecialForm />
                </div>
                <div className="own-pane" data-own="delivery">
                <h2 className="h3" id="delivery-areas">Delivery areas</h2>
                <p className="note-s">Customers can type their postcode in the basket to see if you deliver. Write G62 for a whole area, G62 8 for part of it, or a full postcode. This is a guide: Shopify&rsquo;s own delivery settings decide what checkout accepts, so keep them matching.</p>
                <ZonesForm zones={zoneList} fallback={deliveryList} />
                <ResetButton section="delivery" />
                {deliveryOffer && (<>
                <h3 className="h4">Delivery on or off</h3>
                <p className="note-s">This is the delivery customers see, including tap beer and food. Switch it off to pause delivery. Collection stays on. The charge here is what the order form adds. Shopify still decides the charge on a normal basket checkout, so keep the two matching.</p>
                <DeliveryOfferForm offer={deliveryOffer} />
                </>)}
                </div>
                <div className="own-pane" data-own="taps">
                <h2 className="h3" id="what-is-on-tap">What is on tap</h2>
                <p className="note-s">This is the list on the On tap page and on its own page (Beers, Ciders or Wines), so a tap you add, change or delete here changes in both places. It also decides which beers customers can order to collect or have delivered: tick those boxes on each tap. Leave a price empty to hide that size. Use Delete for a keg that has finished.</p>
                <ul className="own-list own-cards">
                  {tapList.map((t, i) => (
                    <li key={`${i}-${t.name}`}>
                      <details>
                        <summary>{t.name}<small>{[t.brewery, t.style, t.abv ? `${t.abv}%` : ""].filter(Boolean).join(" · ")}</small></summary>
                        <TapForm tap={t} index={i} />
                      </details>
                    </li>
                  ))}
                </ul>
                <details className="own-add">
                  <summary>+ Add a tap</summary>
                  <TapForm />
                </details>
                <ResetButton section="taps" />
                </div>
                <div className="own-pane" data-own="newsletter">
                <h2 className="h3" id="newsletter">Newsletter</h2>
                {!newsletterLive() ? <p className="note-s">The newsletter works once the shop is connected.</p> : (
                  <>
                    <p className="note-s">{subs.length} {subs.length === 1 ? "person is" : "people are"} signed up. Type your message, press &ldquo;Send a test to me&rdquo; first, then &ldquo;Send to everyone&rdquo;. Every email gets an unsubscribe link automatically.</p>
                    <NewsletterSendForm siteKey={turnstileSiteKey()} />
                    <h3 className="h3">Weekly taps email</h3>
                    <TapsEmailForm />
                    {subs.length > 0 && (<details><summary>Who is signed up</summary><ul className="own-list">{subs.map((s) => (<li key={s.id}><div><small>{s.email}</small></div></li>))}</ul></details>)}
                  </>
                )}
                </div>
                <div className="own-pane" data-own="members">
                <h2 className="h3" id="draught-club-members">Draught Club members</h2>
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
                    <h2 className="h3" id="member-offers">Member offers</h2>
                    <p className="note-s">What members see on their page. Switch one off to hide it without deleting it.</p>
                    <ul className="own-list">
                      {offers.map((o) => (<li key={o.id}><OfferForm offer={{ ...o, for: audienceOf(o) }} /></li>))}
                    </ul>
                    <h3 className="h3" style={{ marginTop: "1.5rem" }}>Add an offer</h3>
                    <OfferForm />
                  </>
                )}
                </div>
                <div className="own-pane" data-own="keezer-sales">
                <h2 className="h3" id="keezer-sales">Keezer sales</h2>
                <p className="note-s">Everything customers see on the <a href="/keezers">Buy a keezer</a> page. Customers pay the deposit online: 50% of the keezer and of the delivery, installation and plan they choose (delivery is priced from their postcode). You invoice the rest from Shopify before delivery. Change the full price or the deposit and the prices in Shopify follow, extras included.</p>
                <p className="note-s"><b>Each keezer order: press Capture payment in Shopify within 7 days</b> (card payments are only held for about a week). Then mark the order fulfilled on the day of delivery or collection: that starts any Keezer Care plan, and the website emails the customer their renewal and Premium service reminders.</p>
                {(() => {
                  const onSale = productRows.some((r) => categoryOf(r.type) === "keezers");
                  return (
                    <>
                      <p className="note-s"><b>{onSale ? `On sale: customers pay £${depositOf(keezerSale).toFixed(2)} now.` : "Not on sale online yet. Check the details, then press Save and put it on sale."}</b></p>
                      <KeezerSaleForm values={keezerSale} onSale={onSale} />
                    </>
                  );
                })()}
                </div>
                <div className="own-pane" data-own="gift-vouchers">
                <h2 className="h3" id="gift-vouchers">Gift vouchers</h2>
                <p className="note-s">Gift vouchers are Shopify gift cards. Each amount below is one you sell. Customers pick one on the Gift vouchers page, and once they have paid Shopify emails them a code to spend at the checkout. Change an amount and the website updates within a few minutes.</p>
                {!priceEditorReady() ? <p className="note-s">This works once the shop is connected.</p> : priceError ? <p className="note-s">Could not load the vouchers just now. Try again in a minute.</p> : (() => {
                  const voucher = productRows.find((r) => categoryOf(r.type) === "vouchers");
                  if (!voucher) return <VoucherSetupForm />;
                  return (
                    <>
                      <ul className="own-list own-cards">
                        {[...voucher.variants].sort((a, b) => Number(a.price) - Number(b.price)).map((v) => (
                          <li key={v.id}><VoucherAmountForm productId={voucher.id} variantId={v.id} price={v.price} /></li>
                        ))}
                      </ul>
                      <VoucherAmountForm productId={voucher.id} />
                      <p className="note-s">To stop selling vouchers for a while, set the Gift Voucher to <b>Not live</b> in Products.</p>
                    </>
                  );
                })()}
                </div>
                <div className="own-pane" data-own="products">
                <h2 className="h3" id="add-a-product">Add a product</h2>
                {priceEditorReady() ? <ProductForm siteKey={turnstileSiteKey()} types={PRODUCT_TYPES} /> : <p className="note-s">Adding products works once the shop is connected.</p>}
                <h2 className="h3" id="your-products">Your products</h2>
                <p className="note-s">Use the buttons on each product. <b>Live</b> means customers can buy it. <b>Coming soon</b> stays on the website and cannot be bought yet. <b>Out of stock</b> stays on the website as sold out. <b>Not live</b> takes it off the website. The old stock count is put back when you press Live. Open a product to change its name, price, photo or which section it sits in.</p>
                {priceError ? <p className="note-s">Could not load the products just now. Try again in a minute, or use Shopify.</p> : !productRows.length ? <p className="note-s">Your products appear here once the shop is connected.</p> : (
                  <ul className="own-list own-cards">
                    {productRows.map((r) => (
                      <li key={r.id}>
                        <ProductStateButtons id={r.id} title={r.title} state={shopStateOf(r.status, r.tags, r.stock)} />
                        <details>
                          <summary>
                            {r.image && <img src={r.image} alt="" width={40} height={40} style={{ objectFit: "cover", borderRadius: ".4rem" }} />}
                            {" "}{r.title}
                            <small> {r.variants.length === 1 ? `£${r.variants[0].price}` : `${r.variants.length} sizes`} · {r.type || "No type"} · {shopStateOf(r.status, r.tags, r.stock) === "live" ? "Live" : shopStateOf(r.status, r.tags, r.stock) === "soon" ? "Coming soon" : shopStateOf(r.status, r.tags, r.stock) === "out" ? "Out of stock" : "Not live"}</small>
                          </summary>
                          {categoryOf(r.type) === "other" && <p className="own-err" role="alert">Not shown on the website: {r.type ? `the type "${r.type}" is not one the website lists` : "it has no type"}. Pick Beer, Cider, Wine, Deli, Hamper, Artwork or Merchandise below and save, and it appears on the right page.</p>}
                          <ProductEditForm product={r} types={PRODUCT_TYPES} shelves={shelfList} shelf={shelfTagOf(r.tags)} />
                          {r.variants.length > 1 && (
                            <div className="own-sizes">
                              <b>Prices for each size</b>
                              {r.variants.map((v) => (<div key={v.id} className="own-size"><span>{v.title || "Standard"}</span><PriceRowForm productId={r.id} variantId={v.id} price={v.price} /></div>))}
                            </div>
                          )}
                        </details>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="note-s">Prices, names, photos and stock are saved straight to the shop. A change can take about 5 minutes to show. The delivery charge on a normal basket is still set in Shopify, so keep it the same as the delivery charge on this page.</p>
                </div>
                <div className="own-pane" data-own="customers">
                <h2 className="h3" id="where-your-customers-live">Where your customers live</h2>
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
                </div>
                <div className="own-pane" data-own="help">
                <h2 className="h3" id="ask-rhys-for-a-change">Ask Rhys for a change</h2>
                <p className="note-s">Want something changed that you cannot do here, like new wording, a new page or a fix? Write it here and it goes to Rhys by email.</p>
                <AskRhysForm siteKey={turnstileSiteKey()} />
                <h2 className="h3" id="what-has-been-changed">What has been changed</h2>
                {changeLog.length === 0 ? <p className="note-s">Nothing yet. Changes you make on this page will be listed here.</p> : (
                  <ul className="own-list">
                    {changeLog.slice(0, 30).map((c, i) => (<li key={i}><div><b>{c.what}</b><small>{c.who} · {new Date(c.at).toLocaleString("en-GB", { timeZone: "Europe/London", dateStyle: "medium", timeStyle: "short" })}</small></div></li>))}
                  </ul>
                )}
                <h2 className="h3" id="where-to-change-things">Where to change things</h2>
                <ul className="own-help">
                  <li><b>On this page:</b> whether each product is live, coming soon, out of stock or hidden, which section it sits in, the deli, fridge, taps and takeaway sections, the menu, about us, delivery, events, keezer hire, sponsors, members, the newsletter, opening hours, what is on tap, the banner, contact details and your password.</li>
                  <li><b>In your Shopify admin:</b> orders, refunds and discounts. <a href="https://admin.shopify.com/store/jack-o-beers/products" target="_blank" rel="noopener noreferrer">Open Shopify<span className="vh"> (opens in a new tab)</span></a></li>
                  <li><b>A brand new kind of page, or a change to the layout:</b> ask Rhys.</li>
                </ul>
                </div>
                <div className="own-pane" data-own="password">
                <h2 className="h3" id="change-my-password">Change my password</h2>
                <PasswordForm />
                </div>
                </OwnersDesk>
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
