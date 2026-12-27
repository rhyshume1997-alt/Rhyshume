"use client";

import { useEffect, useState, type ReactNode } from "react";

const SECTIONS: { id: string; label: string }[] = [
  { id: "about-us", label: "About us" },
  { id: "shop-sections", label: "Shop sections" },
  { id: "the-menu", label: "Menu" },
  { id: "products", label: "Products" },
  { id: "gift-vouchers", label: "Gift vouchers" },
  { id: "keezer-sales", label: "Keezer sales" },
  { id: "taps", label: "On tap" },
  { id: "delivery", label: "Delivery" },
  { id: "food-orders", label: "Food orders" },
  { id: "events", label: "Events" },
  { id: "hours", label: "Opening hours" },
  { id: "meal-deal", label: "Meal deal" },
  { id: "santa-lunch", label: "Santa lunch" },
  { id: "keezer", label: "Keezer hire" },
  { id: "sponsors", label: "Sponsors" },
  { id: "banner", label: "Top banner" },
  { id: "contact", label: "Contact" },
  { id: "newsletter", label: "Newsletter" },
  { id: "members", label: "Members" },
  { id: "customers", label: "Customers" },
  { id: "status", label: "Is everything working?" },
  { id: "help", label: "Ask Rhys" },
  { id: "password", label: "Password" },
];

/** Older links and headings that belong inside a menu section. */
const ALIAS: Record<string, string> = {
  "add-an-event": "events",
  "events-now": "events",
  "add-a-product": "products",
  "your-products": "products",
  "member-offers": "members",
  "draught-club-members": "members",
  "message-across-the-top-of-the-site": "banner",
  "contact-details-and-links": "contact",
  "opening-hours": "hours",
  "special-days": "hours",
  "delivery-areas": "delivery",
  "what-is-on-tap": "taps",
  "where-your-customers-live": "customers",
  "ask-rhys-for-a-change": "help",
  "what-has-been-changed": "help",
  "where-to-change-things": "help",
  "change-my-password": "password",
  "is-everything-working": "status",
  "days-we-cannot-hire": "keezer",
  "add-a-phone-booking": "keezer",
  "keezer-hire": "keezer",
};

function resolve(hash: string): string | null {
  const id = hash.replace(/^#/, "");
  if (!id) return null;
  if (SECTIONS.some((s) => s.id === id)) return id;
  return ALIAS[id] ?? null;
}

/** Side menu. One section is open at a time, so the page is not one long scroll. */
export function OwnersDesk({ children }: { children: ReactNode }) {
  const [on, setOn] = useState("about-us");

  useEffect(() => {
    const apply = () => {
      const stage = document.querySelector(".own-stage");
      const ids = new Set(
        [...(stage?.querySelectorAll<HTMLElement>("[data-own]") ?? [])].map((el) => el.dataset.own).filter((id): id is string => !!id),
      );
      const wanted = resolve(location.hash);
      if (wanted && ids.has(wanted)) setOn(wanted);
      else if (!ids.has("about-us")) {
        const first = stage?.querySelector<HTMLElement>("[data-own]")?.dataset.own;
        if (first) setOn(first);
      }
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  function pick(id: string) {
    setOn(id);
    const url = new URL(window.location.href);
    url.hash = id;
    history.replaceState(null, "", url);
    const desk = document.querySelector(".own-desk");
    if (desk) {
      const y = desk.getBoundingClientRect().top + window.scrollY - 88;
      window.scrollTo({ top: Math.max(0, y), behavior: "auto" });
    }
  }

  return (
    <div className="own-desk">
      <label className="own-side-pick">
        <span>Owners menu</span>
        <select value={on} onChange={(e) => pick(e.target.value)} aria-label="Owners menu">
          {SECTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
      <nav className="own-side" aria-label="Owners menu">
        <p>Owners menu</p>
        <ul>
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <button type="button" aria-current={on === s.id ? "page" : undefined} onClick={() => pick(s.id)}>{s.label}</button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="own-stage" data-show={on}>{children}</div>
    </div>
  );
}
