import { LINKS } from "@/lib/brand";
import { getHours } from "@/lib/settings-store";
import { label } from "@/lib/hours";
import { DELIVERY_WINDOW, DELIVERY_LAST_ORDER } from "@/lib/shipping";

/**
 * The opening hours as a list, Tuesday shown as closed. The hours are the shop's own details; the link goes to the
 * shop's Google listing, which is where today's hours (and any bank holiday changes) should be checked.
 */
export async function Hours({ className = "" }: { className?: string }) {
  const HOURS = await getHours();
  return (
    <div className={`hours ${className}`.trim()}>
      <ul className="hours-list" aria-label="Opening hours">
        {HOURS.map((h) => (
          <li key={h.day} className={label(h) ? "" : "is-closed"}>
            <span>{h.day}</span>
            <b>{label(h) ?? "Closed"}</b>
          </li>
        ))}
      </ul>
      <p className="hours-note"><b>Local delivery:</b> Wednesday to Monday, {DELIVERY_WINDOW}. Last orders {DELIVERY_LAST_ORDER}. Closed on Tuesday.</p>
      <p className="hours-note">
        <a className="tap" href={LINKS.google} target="_blank" rel="noopener noreferrer">Check today&rsquo;s hours on Google<span className="vh"> (opens Google)</span></a>
      </p>
    </div>
  );
}
