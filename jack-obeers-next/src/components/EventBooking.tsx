"use client";

import { useEffect, useState } from "react";
import { AddToBasket } from "@/components/AddToBasket";

/**
 * One booking box for every event, in place of a stack of cards: pick the event from the dropdown, see its date and price,
 * then choose how many tickets and add them to the basket (or, once checkout is on, buy straight away).
 * Everything shown comes from the same data the cards used. Events that are not Shopify products yet only link to their own page.
 */
export type BookableEvent = {
  id: string;
  title: string;
  when: string;
  description: string;
  /** Pounds per ticket, 0 or less when there is no price. */
  price: number;
  /** A Shopify product that can go in the basket. */
  handle: string | null;
  available: boolean;
  stock: number | null;
  canBuy: boolean;
  /** Events that are not on Shopify yet: where the button goes. */
  href: string;
  cta: string;
  image?: string;
  imageAlt?: string;
};

export function EventBooking({ events }: { events: BookableEvent[] }) {
  // Open on the first event that can be bought, so a ticket is one tap from the box; otherwise the first in the list.
  const [id, setId] = useState((events.find((e) => e.handle && e.available) ?? events[0])?.id ?? "");

  // Links like /events#santa or /events#some-event choose that event.
  useEffect(() => {
    const h = decodeURIComponent(window.location.hash.slice(1));
    if (h && events.some((e) => e.id === h)) setId(h);
  }, [events]);

  const ev = events.find((e) => e.id === id) ?? events[0];
  if (!ev) return null;

  return (
    <div className="hcard event event-book" id="book-an-event">
      <p className="mono">Book an event</p>
      <div className="own-form">
        <label htmlFor="ev-pick">Choose an event</label>
        <select id="ev-pick" value={ev.id} onChange={(e) => setId(e.target.value)}>
          {events.map((e) => (
            <option key={e.id} value={e.id}>{events.filter((x) => x.title === e.title).length > 1 && e.when ? `${e.title}, ${e.when}` : e.title}</option>
          ))}
        </select>
      </div>
      <div className="event-detail" aria-live="polite">
        {ev.image && /* eslint-disable-next-line @next/next/no-img-element */ <img className="event-photo" src={ev.image} alt={ev.imageAlt || ""} width={621} height={657} loading="lazy" decoding="async" />}
        <h2 className="h3">{ev.title}</h2>
        {ev.when && <p className="when">{ev.when}</p>}
        {ev.description && <p>{ev.description}</p>}
        {ev.price > 0 && <p className="price">{`£${ev.price.toFixed(2)} a ticket`}</p>}
        <p className="hamper-btns">
          {ev.handle && ev.available && <AddToBasket key={ev.id} handle={ev.handle} name={ev.title} stock={ev.stock} />}
          {ev.handle && ev.available && ev.canBuy ? <button type="button" className="btn dk" data-buy={ev.handle}>Buy tickets</button> : null}
          {ev.handle && !ev.available ? <span>Sold out</span> : null}
          {!ev.handle && ev.href ? <a className="btn dk" href={ev.href}>{ev.cta || "Find out more"}</a> : null}
        </p>
      </div>
    </div>
  );
}
