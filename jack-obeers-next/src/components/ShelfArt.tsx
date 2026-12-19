import { Glass } from "@/components/Glass";

type Kind = "beer" | "cider" | "wine" | "events" | "subs" | "vouchers";

const BEER = { colour: "#E0A030", head: "#FFF3D6", haze: false, foam: true };
const CIDER = { colour: "#EBC85A", head: "#FFF8E0", haze: false, foam: false };
const WINE = { colour: "#8A1F33", head: "#fff", haze: false, shape: "wine" as const, foam: false };

/**
 * The little cartoon on each shelf item. Beer: an empty glass that fills while the amber bottle tips over it and
 * Jack pops up above, stamping. Hover, keyboard focus and an opened shelf all trigger it. Jack stands on the far side and
 * pushes the glass, which leans toward the cursor. Reduced motion shows it finished. The other items are simple drawings; the cider glass fills the same way.
 * Everything here is decoration, so it is hidden from screen readers. The label under it carries the meaning.
 */
export function ShelfArt({ kind }: { kind: Kind }) {
  if (kind === "beer") {
    return (
      <span className="art art-beer" aria-hidden="true">
        <span className="sh-push" />
        <Glass spec={BEER} className="sh-glass" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" className="sh-bottle" src="/media/bottle-amber.webp" alt="" width={225} height={720} />
      </span>
    );
  }
  if (kind === "cider") {
    return (
      <span className="art art-cider" aria-hidden="true">
        <span className="sh-push" />
        <Glass spec={CIDER} className="sh-glass" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" className="sh-bottle" src="/media/cider-bottle.webp" alt="" width={144} height={520} />
      </span>
    );
  }
  if (kind === "wine") {
    return (
      <span className="art art-wine" aria-hidden="true">
        <span className="sh-push" />
        <Glass spec={WINE} className="sh-glass" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" className="sh-bottle" src="/media/wine-bottle.webp" alt="" width={133} height={520} />
      </span>
    );
  }
  if (kind === "events") {
    return (
      <span className="art art-tickets" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" className="sh-photo" src="/media/tickets.webp" alt="" width={520} height={350} />
      </span>
    );
  }
  if (kind === "vouchers") {
    // A gift voucher: a cream card with a red ribbon and bow, drawn here so it needs no photo.
    return (
      <span className="art art-vouchers" aria-hidden="true">
        <svg className="sh-photo" viewBox="0 0 520 350" width={520} height={350} role="presentation">
          <g transform="rotate(-8 260 175)">
            <rect x="70" y="70" width="380" height="230" rx="18" fill="#f3e6c8" stroke="#b9925a" strokeWidth="6" />
            <rect x="70" y="160" width="380" height="34" fill="#a3262d" />
            <rect x="214" y="70" width="34" height="230" fill="#a3262d" />
            <path d="M231 160 C 180 95, 120 120, 160 160 Z M231 160 C 282 95, 342 120, 302 160 Z" fill="#c03a3f" stroke="#7f1c22" strokeWidth="4" />
            <circle cx="231" cy="160" r="16" fill="#7f1c22" />
            <text x="365" y="268" textAnchor="middle" fontFamily="Georgia, serif" fontSize="74" fontWeight="700" fill="#5a3a1e">£</text>
          </g>
        </svg>
      </span>
    );
  }
  return (
    <span className="art art-subs" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img loading="lazy" className="sh-photo" src="/media/card.webp" alt="" width={520} height={343} />
    </span>
  );
}
