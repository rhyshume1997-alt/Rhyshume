"use client";

import { startTransition, useActionState, useState } from "react";
import { saveProduct, type FormState } from "./actions";
import { saveAbout, saveMenuContent, saveOffer, saveShelves } from "./content-actions";
import { SHELF_CATEGORIES, SHELF_KINDS, type AboutCopy, type DeliveryOffer, type MenuContent, type Shelf } from "@/lib/site-content";
import type { ShopState } from "@/lib/product-prices";

function keep(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const sub = (e.nativeEvent as SubmitEvent).submitter;
    const fd = new FormData(e.currentTarget, sub instanceof HTMLButtonElement || sub instanceof HTMLInputElement ? sub : null);
    startTransition(() => action(fd));
  };
}

const STATES: { id: ShopState; label: string }[] = [
  { id: "live", label: "Live" },
  { id: "soon", label: "Coming soon" },
  { id: "out", label: "Out of stock" },
  { id: "off", label: "Not live" },
];

/** One press puts a product on sale, marks it coming soon or out of stock, or takes it off the shop. */
export function ProductStateButtons({ id, title, state }: { id: string; title: string; state: ShopState }) {
  const [res, action, pending] = useActionState<FormState, FormData>(saveProduct, undefined);
  return (
    <form action={action} className="own-state">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="title" value={title} />
      {STATES.map((s) => (
        <button key={s.id} className={state === s.id ? "btn sm" : "btn dk sm"} name="intent" value={s.id} type="submit" disabled={pending} aria-pressed={state === s.id}>{s.label}</button>
      ))}
      {res?.error && <p role="alert" className="own-err">{res.error}</p>}
      {res?.message && <p role="status"><b>{res.message}</b></p>}
    </form>
  );
}

export function AboutForm({ about }: { about: AboutCopy }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveAbout, undefined);
  return (
    <form onSubmit={keep(action)} className="own-form">
      <label htmlFor="ab-lede">Opening line</label>
      <textarea id="ab-lede" name="lede" rows={2} maxLength={400} defaultValue={about.lede} required />
      <label htmlFor="ab-body">The rest. Put a blank line between paragraphs.</label>
      <textarea id="ab-body" name="body" rows={10} maxLength={4000} defaultValue={about.paragraphs.join("\n\n")} required />
      <label htmlFor="ab-why-t">Second heading</label>
      <input id="ab-why-t" name="whyTitle" maxLength={80} defaultValue={about.whyTitle} />
      <label htmlFor="ab-why">Why you are here</label>
      <textarea id="ab-why" name="why" rows={5} maxLength={1200} defaultValue={about.why} />
      <div className="own-actions">
        <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save about us"}</button>
        <button className="btn dk sm" name="intent" value="reset" type="submit" disabled={pending} onClick={(e) => { if (!window.confirm("Put the about us wording back to the original?")) e.preventDefault(); }}>Put back to the original</button>
      </div>
      {state?.error && <p role="alert" className="own-err">{state.error}</p>}
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

type DraftLine = { k: string; name: string; note: string; label: string; price: string; label2: string; price2: string };
type DraftSection = { id: string; title: string; intro: string; after: string; shelf: string; orderable: boolean; lines: DraftLine[] };

let keyN = 0;
const key = () => `k${++keyN}`;

function toDraft(menu: MenuContent): DraftSection[] {
  return menu.sections.map((s) => ({
    id: s.id,
    title: s.title,
    intro: s.intro,
    after: s.after,
    shelf: s.shelf,
    orderable: s.orderable,
    lines: s.lines.map((l) => ({ k: key(), name: l.name, note: l.note, label: l.prices[0]?.label || "", price: l.prices[0]?.price || "", label2: l.prices[1]?.label || "", price2: l.prices[1]?.price || "" })),
  }));
}

export function MenuEditor({ menu, shelves }: { menu: MenuContent; shelves: Shelf[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveMenuContent, undefined);
  const [sections, setSections] = useState<DraftSection[]>(() => toDraft(menu));
  const blank = (): DraftLine => ({ k: key(), name: "", note: "", label: "", price: "", label2: "", price2: "" });
  return (
    <form onSubmit={keep(action)} className="own-form">
      <input type="hidden" name="count" value={sections.length} />
      <fieldset>
        <legend>Lunch deal</legend>
        <label className="own-check"><input type="checkbox" name="lunchOn" defaultChecked={menu.lunch.on} /> Show the lunch deal</label>
        <div className="own-row">
          <div><label htmlFor="lu-p">Price</label><input id="lu-p" name="lunchPrice" defaultValue={menu.lunch.price} /></div>
          <div><label htmlFor="lu-w">What is in it</label><input id="lu-w" name="lunchWhat" defaultValue={menu.lunch.what} maxLength={240} /></div>
        </div>
      </fieldset>
      {sections.map((s, i) => (
        <fieldset key={s.id}>
          <legend>{s.title || "Section"}</legend>
          <input type="hidden" name={`id${i}`} value={s.id} />
          <input type="hidden" name={`lines${i}`} value={s.lines.length} />
          <div className="own-row">
            <div><label htmlFor={`mt${i}`}>Section name</label><input id={`mt${i}`} name={`title${i}`} defaultValue={s.title} maxLength={80} required /></div>
            <div>
              <label htmlFor={`ms${i}`}>Shows under</label>
              <select id={`ms${i}`} name={`shelf${i}`} defaultValue={s.shelf}>
                {shelves.map((sh) => <option key={sh.id} value={sh.id}>{sh.title}</option>)}
                <option value="drinks">On the menu only</option>
              </select>
            </div>
          </div>
          <label htmlFor={`mi${i}`}>Introduction (optional)</label>
          <input id={`mi${i}`} name={`intro${i}`} defaultValue={s.intro} maxLength={400} />
          <label className="own-check"><input type="checkbox" name={`order${i}`} defaultChecked={s.orderable} /> Customers can order this section online</label>
          {s.lines.map((l, j) => (
            <div className="own-row" key={l.k}>
              <div><label htmlFor={`n${i}_${j}`}>Dish</label><input id={`n${i}_${j}`} name={`n${i}_${j}`} defaultValue={l.name} maxLength={80} /></div>
              <div><label htmlFor={`o${i}_${j}`}>Note (optional)</label><input id={`o${i}_${j}`} name={`o${i}_${j}`} defaultValue={l.note} maxLength={240} /></div>
              <div><label htmlFor={`a${i}_${j}`}>Size (optional)</label><input id={`a${i}_${j}`} name={`a${i}_${j}`} defaultValue={l.label} maxLength={30} placeholder="8 pieces" /></div>
              <div><label htmlFor={`p${i}_${j}`}>Price</label><input id={`p${i}_${j}`} name={`p${i}_${j}`} defaultValue={l.price} placeholder="6.95" /></div>
              <div><label htmlFor={`b${i}_${j}`}>Second size</label><input id={`b${i}_${j}`} name={`b${i}_${j}`} defaultValue={l.label2} maxLength={30} /></div>
              <div><label htmlFor={`q${i}_${j}`}>Second price</label><input id={`q${i}_${j}`} name={`q${i}_${j}`} defaultValue={l.price2} placeholder="Leave empty if one price" /></div>
            </div>
          ))}
          <button type="button" className="btn dk sm" onClick={() => setSections((all) => all.map((x) => x.id === s.id ? { ...x, lines: [...x.lines, blank()] } : x))}>Add a dish</button>
          <label htmlFor={`ma${i}`}>Line under the list (optional)</label>
          <input id={`ma${i}`} name={`after${i}`} defaultValue={s.after} maxLength={200} />
          <button type="button" className="btn dk sm" onClick={() => { if (window.confirm(`Remove “${s.title}”? Press Save menu afterwards.`)) setSections((all) => all.filter((x) => x.id !== s.id)); }}>Remove this section</button>
        </fieldset>
      ))}
      <button type="button" className="btn dk sm" onClick={() => setSections((all) => [...all, { id: `section-${key()}`, title: "", intro: "", after: "", shelf: "deli", orderable: true, lines: [blank()] }])}>Add a section</button>
      <div className="own-actions">
        <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save menu"}</button>
        <button className="btn dk sm" name="intent" value="reset" type="submit" disabled={pending} onClick={(e) => { if (!window.confirm("Put the menu back to the original?")) e.preventDefault(); }}>Put back to the original</button>
      </div>
      {state?.error && <p role="alert" className="own-err">{state.error}</p>}
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function ShelvesForm({ shelves }: { shelves: Shelf[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveShelves, undefined);
  return (
    <form onSubmit={keep(action)} className="own-form">
      <input type="hidden" name="count" value={shelves.length} />
      <button className="btn" name="intent" value="save" type="submit" disabled={pending}>{pending ? "Saving…" : "Save sections"}</button>
      {shelves.map((s, i) => (
        <fieldset key={s.id}>
          <legend>{s.title}</legend>
          <input type="hidden" name={`id${i}`} value={s.id} />
          <div className="own-row">
            <div><label htmlFor={`sh-t-${i}`}>Name</label><input id={`sh-t-${i}`} name={`title${i}`} defaultValue={s.title} maxLength={60} required /></div>
            <div>
              <label htmlFor={`sh-k-${i}`}>What it shows</label>
              <select id={`sh-k-${i}`} name={`kind${i}`} defaultValue={s.kind}>
                {SHELF_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
            </div>
          </div>
          <label htmlFor={`sh-i-${i}`}>Introduction</label>
          <textarea id={`sh-i-${i}`} name={`intro${i}`} rows={3} maxLength={600} defaultValue={s.intro} />
          <fieldset className="own-ticks">
            <legend>For a products section, which kinds appear here until you assign a product by hand</legend>
            {SHELF_CATEGORIES.map((c) => (
              <label key={c.id} className="own-check"><input type="checkbox" name={`cat${i}-${c.id}`} defaultChecked={s.categories.includes(c.id)} /> {c.label}</label>
            ))}
          </fieldset>
          <label className="own-check"><input type="checkbox" name={`vis${i}`} defaultChecked={s.visible} /> Show this section on the website</label>
          <label className="own-check"><input type="checkbox" name={`del${i}`} defaultChecked={s.delivery} /> Customers can have this delivered</label>
          <button className="btn dk sm" name="intent" value={`delete:${s.id}`} type="submit" disabled={pending} onClick={(e) => { if (!window.confirm(`Remove “${s.title}” from the website?`)) e.preventDefault(); }}>Remove this section</button>
        </fieldset>
      ))}
      <fieldset>
        <legend>Add a section</legend>
        <div className="own-row">
          <div><label htmlFor="sh-new">Name</label><input id="sh-new" name="newTitle" maxLength={60} placeholder="For example, Gin" /></div>
          <div>
            <label htmlFor="sh-new-k">What it shows</label>
            <select id="sh-new-k" name="newKind" defaultValue="words">
              {SHELF_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
            </select>
          </div>
        </div>
        <button className="btn dk sm" name="intent" value="add" type="submit" disabled={pending}>Add the section</button>
      </fieldset>
      <div className="own-actions">
        <button className="btn" name="intent" value="save" type="submit" disabled={pending}>{pending ? "Saving…" : "Save sections"}</button>
        <button className="btn dk sm" name="intent" value="reset" type="submit" disabled={pending} onClick={(e) => { if (!window.confirm("Put the sections back to deli, fridge, taps and takeaway?")) e.preventDefault(); }}>Put back to the original</button>
      </div>
      {state?.error && <p role="alert" className="own-err">{state.error}</p>}
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function OfferForm({ offer }: { offer: DeliveryOffer }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveOffer, undefined);
  return (
    <form onSubmit={keep(action)} className="own-form">
      <label className="own-check"><input type="checkbox" name="on" defaultChecked={offer.on} /> Offer delivery. Customers can have food and tap beer delivered.</label>
      <label htmlFor="of-n">What customers are told</label>
      <textarea id="of-n" name="note" rows={3} maxLength={400} defaultValue={offer.note} />
      <div className="own-row">
        <div><label htmlFor="of-f">Delivery charge, in pounds. Empty means no charge shown.</label><input id="of-f" name="fee" inputMode="decimal" defaultValue={offer.fee ?? ""} /></div>
        <div><label htmlFor="of-m">Minimum order, in pounds. Empty means no minimum.</label><input id="of-m" name="minimum" inputMode="decimal" defaultValue={offer.minimum ?? ""} /></div>
        <div><label htmlFor="of-w">Delivery hours</label><input id="of-w" name="window" maxLength={40} defaultValue={offer.window} /></div>
        <div><label htmlFor="of-l">Last orders</label><input id="of-l" name="lastOrder" maxLength={40} defaultValue={offer.lastOrder} /></div>
      </div>
      <div className="own-actions">
        <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save delivery"}</button>
        <button className="btn dk sm" name="intent" value="reset" type="submit" disabled={pending} onClick={(e) => { if (!window.confirm("Put delivery back to the original?")) e.preventDefault(); }}>Put back to the original</button>
      </div>
      {state?.error && <p role="alert" className="own-err">{state.error}</p>}
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}
