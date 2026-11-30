import { BasketBehaviour } from "@/components/BasketBehaviour";
import { getCatalogue, memberProductsFor } from "@/lib/catalogue";
import { MerchCard } from "@/components/MerchCard";
import { getOffers, membersLive } from "@/lib/member-store";
import { audienceOf } from "@/lib/offers";
import { MemberClaimForm, MemberLoginForm } from "./forms";
import { sizeLabel } from "@/lib/variants";
import { memberTierOf, tierAllows } from "@/lib/categories";
import { demoOn, getMember } from "@/lib/members";
import { SpamGuard } from "@/components/SpamGuard";
import { MESSAGES, turnstileSiteKey } from "@/lib/turnstile";
import { demoSignIn, memberSignOut } from "./actions";

export const metadata = { title: "Members", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";


export default async function Page({ searchParams }: { searchParams: Promise<{ check?: string }> }) {
  const check = (await searchParams).check === "failed";
  const catalogue = await getCatalogue();
  const member = await getMember();
  const offers = (await getOffers()).filter((o) => o.on);
  const mine = member ? memberProductsFor(catalogue.members, member.tier) : [];
  const locked = member ? catalogue.members.filter((p) => { const t = memberTierOf(p.tags); return t && !tierAllows(member.tier, t); }).length : 0;
  return (
    <>
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Draught Club</p>
            <h1 className="h2">Members. <em>Your side of the bar.</em></h1>
          </div>
        </section>
        <section className="cream" style={{ background: "var(--cream)", paddingTop: "4rem" }}>
          <div className="wrap own">
            {!member ? (
              <>
                <h2 className="h3">Sign in</h2>
                <p className="lede">This is the members&rsquo; area for the Draught Club.</p>
                {membersLive() && (
                  <>
                    <MemberLoginForm siteKey={turnstileSiteKey()} />
                    <h2 className="h3" style={{ marginTop: "2rem" }}>First time here?</h2>
                    <p>When you join, the shop gives you a sign-up code. Use it here once, choose a password, and you are in. Lost your password? Ask the shop for a new code.</p>
                    <MemberClaimForm siteKey={turnstileSiteKey()} />
                  </>
                )}
                <p>Not a member yet? <a href="/draught-club">See the two memberships</a>.</p>
                {demoOn() && (
                  <form action={demoSignIn} className="own-warn">
                    <p><b>Preview only.</b> Try the page as a member:</p>
                    <SpamGuard siteKey={turnstileSiteKey()} />
                    {check && <p role="alert" className="own-err">{MESSAGES.failed}</p>}
                    <button className="btn ghost on-cream sm" style={{ color: "var(--ink)" }} name="tier" value="regular">As The Regular</button>{" "}
                    <button className="btn ghost on-cream sm" style={{ color: "var(--ink)" }} name="tier" value="legend">As The Legend</button>
                  </form>
                )}
              </>
            ) : (
              <>
                <div className="own-bar">
                  Welcome, <b>{member.name}</b> <b>{member.tier === "legend" ? "The Legend" : "The Regular"}</b>
                  <form action={memberSignOut} style={{ display: "inline" }}><button className="btn ghost on-cream sm" style={{ color: "var(--ink)" }} type="submit">Sign out</button></form>
                </div>
                <h2 className="h3" style={{ marginTop: "1.6rem" }}>Your offers</h2>
                <ul className="mem-grid">
                  {offers.filter((o) => { const a = audienceOf(o); return a.includes(member.tier) || a.includes("legend"); }).map((o) => {
                    const open = audienceOf(o).includes(member.tier);
                    return (
                      <li key={o.title} className={"hcard " + (open ? "" : "locked")}>
                        <h3 className="h3">{o.title}</h3>
                        {open ? (
                          <>
                            <p>{o.text}</p>
                            <p className="note-s">{o.how}</p>
                          </>
                        ) : (
                          <p>Included with <b>The Legend</b>. <a href="/draught-club">See what it adds</a>.</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <h2 className="h3" style={{ marginTop: "2.2rem" }}>Members-only products</h2>
                {mine.length === 0 ? (
                  <p>Nothing here right now. When the shop adds members-only beers they appear here, and only you and other members can see them.</p>
                ) : (
                  <ul className="merch-list">
                    {mine.map((p) => (
                      <MerchCard key={p.handle} handle={p.handle} name={p.title} credit={p.brewery} image={p.image} description={p.blurb || ""} variants={p.variants.map((v) => ({ id: v.id, label: sizeLabel(v, p.variants) || v.title, price: v.price, available: v.available, stock: typeof v.stock === "number" ? v.stock : null }))} />
                    ))}
                  </ul>
                )}
                {locked > 0 && <p className="note-s">{locked} more {locked === 1 ? "product is" : "products are"} included with The Legend.</p>}
              </>
            )}
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} extra={mine} />
    </>
  );
}
