import { LUNCH_DEAL } from "@/lib/menu";

/** The homepage band that says what the place is: a specialist beer shop and deli with a small sit-in area. Michael's wording, 2 Dec 2026. */
export function SitIn() {
  return (
    <section className="sitin" id="sit-in" aria-labelledby="sitin-h">
      <div className="wrap">
        <h2 className="h2" id="sitin-h">A beer shop and deli, <em>with a place to sit.</em></h2>
        <div className="sitin-cols">
          <div>
            <h3>Sit in or take away</h3>
            <p>We are a specialist beer shop and deli, with a small sit-in area for food and drinks alongside the shop. Pop in for lunch and a drink, or order food to take away. The food menu is for both.</p>
            <p><a className="btn" href="/menu">View menu</a></p>
          </div>
          <div>
            <h3>{LUNCH_DEAL.price} lunch deal</h3>
            <p>{LUNCH_DEAL.what[0].toUpperCase() + LUNCH_DEAL.what.slice(1)} for {LUNCH_DEAL.price}. Sit in or take away.</p>
            <p><a className="btn ghost on-cream" href="/menu#lunch-deal">See the lunch deal</a></p>
          </div>
          <div>
            <h3>Christmas functions</h3>
            <p>£35 per person: a charcuterie board, a Christmas pie and three drinks.</p>
            <p><a className="btn dk" href="/christmas-functions">Book a Christmas function</a></p>
          </div>
        </div>
      </div>
    </section>
  );
}
