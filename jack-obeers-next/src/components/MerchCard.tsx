"use client";

import { useState } from "react";
import { AddToBasket } from "@/components/AddToBasket";

export type MerchVariant = { id: string; label: string; price: number; available: boolean; stock: number | null };

/**
 * One artwork or merchandise item. When Shopify gives it several variants (a size, a colour, a print size) a plain select picks one; the
 * chosen variant id travels with the basket line. Prices and stock are Shopify's, per variant. A one-variant item shows no select.
 */
export function MerchCard({ handle, name, credit, image, description, variants }: { handle: string; name: string; credit: string; image: string | null; description: string; variants: MerchVariant[] }) {
  const firstOn = variants.find((v) => v.available) || variants[0];
  const [vid, setVid] = useState(firstOn?.id);
  const v = variants.find((x) => x.id === vid) || firstOn;
  const many = variants.length > 1;
  const low = v && typeof v.stock === "number" && v.stock >= 1 && v.stock <= 5 ? v.stock : null;
  return (
    <li className="hcard merch-card">
      {image && /* eslint-disable-next-line @next/next/no-img-element */ <img className="merch-img" src={image} alt={name} width={320} height={320} loading="lazy" decoding="async" />}
      <h3>{name}</h3>
      {credit && <p className="merch-credit">{credit}</p>}
      {description && <p className="merch-desc">{description}</p>}
      {many && (
        <label className="merch-pick">Choose
          <select value={vid} onChange={(e) => setVid(e.target.value)}>
            {variants.map((x) => <option key={x.id} value={x.id} disabled={!x.available}>{x.label} £{x.price.toFixed(2)}{x.available ? "" : ", sold out"}</option>)}
          </select>
        </label>
      )}
      {v && <p className="price">£{v.price.toFixed(2)}{low !== null && <span className="pg-low"> Only {low} left</span>}</p>}
      <p className="hamper-btns">
        {v && v.available ? <AddToBasket key={v.id} handle={handle} name={name} stock={v.stock} variant={many ? v.id : undefined} /> : <span>Sold out</span>}
      </p>
    </li>
  );
}
