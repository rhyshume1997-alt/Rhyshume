import { getMenuContent } from "@/lib/settings-store";

/** The homepage band that says what the place is: a specialist beer shop and deli with a small sit-in area. Michael's wording, 2 Dec 2026. */
export async function SitIn() {
  const lunch = (await getMenuContent()).lunch;
  return (
    <section className="sitin" id="sit-in" aria-labelledby="sitin-h">
      <div className="wrap">
        <h2 className="h2" id="sitin-h">We're an independent British beer shop and deli.</h2>
        <p className="lede">Options to sit in or take away.</p>
        <div className="sitin-cols">
          <div>
            <h3>Sit in or take away</h3>
            <p>There's a small sit-in area next to the shop. Come in for your lunch and a drink, or order food to take away. The menu's the same either way.</p>
            <p><a className="btn" href="/menu">View menu</a></p>
          </div>
          {lunch.on && <div>
            <h3>{lunch.price} lunch deal</h3>
            <p>{lunch.what.charAt(0).toUpperCase() + lunch.what.slice(1)} for {lunch.price}. Every day. Have it here or take it away.</p>
            <p><a className="btn ghost on-cream" href="/menu#lunch-deal">See the lunch deal</a></p>
          </div>}
          <div>
            <h3>Christmas functions</h3>
            <p>It's £35 a head. You get a charcuterie board, a Christmas pie and three drinks.</p>
            <p><a className="btn dk" href="/christmas-functions">Book a Christmas function</a></p>
          </div>
        </div>
      </div>
    </section>
  );
}
