import { pageMeta } from "@/lib/seo";
import { tapsFor } from "@/lib/taps-for";
import { GoogleReviews } from "@/components/GoogleReviews";
import { OpenNow } from "@/components/OpenNow";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { getCatalogue } from "@/lib/catalogue";
import { BRAND } from "@/lib/brand";
import { AboutSection } from "@/components/AboutSection";
import { BgVideo } from "@/components/BgVideo";
import { TapsSection } from "@/components/TapsSection";
import { MEDIA } from "@/lib/media";
import { DeliSection, HampersSection } from "@/components/HomeSections";
import { ShopTiles } from "@/components/ShopTiles";
import { rangeOf } from "@/lib/cards";
import { BestSellers } from "@/components/BestSellers";
import { checkoutOn, getBestSellers } from "@/lib/catalogue";
import { FEATURED } from "@/lib/featured-events";
import { SitIn } from "@/components/SitIn";
import { BackBarHero, CinematicScenes } from "@/components/LookHeroes";
import { isIndexable } from "@/lib/site";
import { BehindHero } from "@/components/BehindHero";
import { ThisWeek, EventsSection, type HomeEvent } from "@/components/HomeLive";
import { getWeeklyUpdates } from "@/lib/weekly";
import { getPublicEvents } from "@/lib/events-store";
import { addDays, londonDate } from "@/lib/london";
import { XmasDecor, XmasKicker } from "@/components/XmasDecor";
import { getAbout, getOffer } from "@/lib/settings-store";
import { pounds } from "@/lib/site-content";

export const metadata = pageMeta({
  title: "Craft beer shop in Milngavie | Jack O’Beers and Deli",
  absoluteTitle: true,
  description: "British craft beer shop and deli in Milngavie. Fresh draught beer to take away, pies, cheese and charcuterie. Open Wednesday to Monday, 11am to 7pm.",
  path: "/",
});

export default async function Page() {
  const catalogue = await getCatalogue();
  const best = await getBestSellers(catalogue.all);
  const preview = true; // the Behind the Counter design is the site on every deployment; only the look switch and notes are preview tools
  // On the live site the opening is the only hero and its title is the page's h1. On previews every look's hero is in the page, so only the default
  // (Behind the Counter) is a real h1 and the others are paragraphs that the look script promotes when they are the one in use (lib/look-script.ts).
  const Hero1 = preview ? "p" : "h1";
  // The two permanent sections (all year, not tied to Christmas). Dates are judged in the browser in London time, see HomeLive.tsx.
  const [weekly, ev, about, offer] = await Promise.all([getWeeklyUpdates(), getPublicEvents(), getAbout(), getOffer()]);
  const serverToday = londonDate();
  const homeEvents: HomeEvent[] = ev.events
    .filter((e): e is typeof e & { date: string } => !e.sample && !!e.date && e.date >= addDays(serverToday, -1))
    .map((e) => ({ handle: e.handle, title: e.title, description: e.description, image: e.image, price: e.price, date: e.date, time: e.time }));
  for (const f of FEATURED) homeEvents.push({ handle: f.id, title: f.title, description: f.text, image: f.image || null, price: 0, date: f.start, end: f.end, when: f.when, href: f.href || "/events#" + f.id, time: null });
  const WEEK = <ThisWeek updates={weekly} events={homeEvents} serverToday={serverToday} />;
  const EVENTS = <EventsSection events={homeEvents} serverToday={serverToday} />;
  const STAGE = (
    <section className="stage" aria-label="Opening"><div className="stage-in"><XmasDecor /><div className="arch logo-arch" aria-hidden="true"><div className="interior"><BgVideo loop={MEDIA.landing} className="enter" priority /><div className="interior-shade" /></div><div className="arch-logo"><div className="jack-charge" /></div><div className="doors"><div className="door l"><span /></div><div className="door r"><span /></div></div></div><div className="hero-copy"><XmasKicker /><p className="mono">Craft beer &middot; cider &middot; wine &middot; deli &middot; gifts</p><Hero1 className="big"><span className="w">Welcome,</span>{" "}<span className="acc"><span className="w">come</span>{" "}<span className="w">on</span>{" "}<span className="w">in.</span></span></Hero1><p className="lede">We're an independent British beer shop and Deli.<br />Options to sit in or take away.</p><div className="btns"><a className="btn" href="#shelf" data-come-in="">Come in</a><a className="btn ghost" href="/drinks?c=beers">Shop beers</a><a className="btn ghost" href="/menu">View menu</a></div><OpenNow variant="hero" /></div><aside className="hero-card" aria-label="Where we are"><OpenNow variant="card" /><p className="hc-addr"><b>13 Station Road</b>, Milngavie</p><ul><li>2 minutes from Milngavie station</li><li>200 m from the West Highland Way start</li></ul></aside><div className="counter" aria-hidden="true"></div><button type="button" className="open-skip">Skip</button><p className="scrollcue" aria-hidden="true">Scroll</p></div></section>
  );
  const tapTitles = (r: "beer" | "cider" | "wine") => catalogue.all.filter((p) => p.category === r).map((p) => p.title);
  const [tapBeer, tapCider, tapWine] = await Promise.all((["beer", "cider", "wine"] as const).map((r) => tapsFor(r, tapTitles(r))));
  const TILES = <ShopTiles ranges={{ beer: { ...rangeOf(catalogue.all, "beer"), tapList: tapBeer }, cider: { ...rangeOf(catalogue.all, "cider"), tapList: tapCider }, wine: { ...rangeOf(catalogue.all, "wine"), tapList: tapWine } }} vouchers={catalogue.all.filter((p) => p.category === "vouchers").reduce((n, p) => n + p.variants.filter((v) => v.available).length, 0)} events={catalogue.all.filter((p) => p.category === "events").length} subs={catalogue.all.filter((p) => p.category === "subscriptions").length} checkoutOn={checkoutOn()} fancy={preview} />;
  const BEST = <BestSellers products={best} />;
  const TAPS = <TapsSection />;
  const DELI = <DeliSection products={catalogue.all} />;
  const HAMP = <HampersSection products={catalogue.all} checkoutOn={checkoutOn()} />;
  const SERV = (
    <section className="services" id="services" aria-labelledby="s-h"><div className="wrap"><p className="mono">Getting your order</p><h2 className="h2" id="s-h">Collect it, or we'll deliver it.</h2><div className="svc"><details><summary><span className="no">01</span><span className="nm">Click &amp; collect</span><span className="ar" aria-hidden="true">&rarr;</span></summary><div className="body"><p>Order online and pick it up from the shop at 13 Station Road, Wednesday to Monday, 11am to 7pm. The shop is closed on Tuesday.</p><p>Photo ID may be asked for when you collect alcohol.</p></div></details><details><summary><span className="no">02</span><span className="nm">Local delivery</span><span className="ar" aria-hidden="true">&rarr;</span></summary><div className="body">{offer.on ? <><p>{offer.note}</p><p>Delivery runs Wednesday to Monday, {offer.window}, with last orders at {offer.lastOrder}{offer.fee === null ? "" : `, and costs ${pounds(offer.fee)}`}, or £5 for a £30 hamper.{offer.minimum ? ` The minimum order is ${pounds(offer.minimum)}, but a £30 hamper has none.` : ""} <a href="/order-food">Order for delivery</a></p></> : <p>Delivery is paused just now. You can still order and collect from the shop.</p>}</div></details><details><summary><span className="no">03</span><span className="nm">Meal deal</span><span className="ar" aria-hidden="true">&rarr;</span></summary><div className="body"><p>A pie, charcuterie and any 3 drinks for &pound;35 each. We seat up to 8 inside, in two hour windows.</p><p><a href="/meal-deal">Book a table</a></p></div></details><details><summary><span className="no">04</span><span className="nm">Members</span><span className="ar" aria-hidden="true">&rarr;</span></summary><div className="body"><p>Members have their own area, and there is a beer club if you want to join. <a href="/draught-club">See the Draught Club</a> or <a href="/members">go to the members&rsquo; area</a>.</p></div></details></div></div></section>
  );
  return (
    <>
      {/* The hero picture is the first thing the visitor sees, so it is requested first, at the right size for the screen. */}
      <link rel="preload" as="image" href={MEDIA.landing.posterTall} media="(max-width: 832px)" fetchPriority="high" />
      <link rel="preload" as="image" href={MEDIA.landing.posterWide} media="(min-width: 833px)" fetchPriority="high" />
<main id="main">
      {!isIndexable() && <><BackBarHero /><CinematicScenes /></>}<BehindHero />
      {preview ? (
        <>
          {!isIndexable() && STAGE}
          <SitIn />
          {TILES}
          {WEEK}
          {BEST}
          {EVENTS}
          <GoogleReviews />
          <AboutSection copy={about} />
          {TAPS}
          {DELI}
          {HAMP}
          {SERV}
        </>
      ) : (
        <>
          {STAGE}
          {WEEK}
          <GoogleReviews />
          <AboutSection copy={about} />
          {TILES}
          {BEST}
          {EVENTS}
          {TAPS}
          {DELI}
          {HAMP}
          {SERV}
        </>
      )}
    </main>
      <BasketBehaviour solid={false} />
    </>
  );
}
