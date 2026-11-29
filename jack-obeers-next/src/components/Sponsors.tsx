import { SPONSOR_HEADING, SPONSOR_LEDE } from "@/lib/sponsors";
import { getSettings } from "@/lib/settings-store";

/** The sponsors list. Names only until a sponsor's logo or link is added in src/lib/sponsors.ts. Renders nothing for an empty list. */
export async function Sponsors({ heading = true }: { heading?: boolean }) {
  const SPONSORS = (await getSettings()).sponsors;
  if (!SPONSORS.length) return null;
  return (
    <section className="sponsors" aria-labelledby={heading ? "sp-h" : undefined}>
      {heading && <h2 className="h3" id="sp-h">{SPONSOR_HEADING}</h2>}
      <p>{SPONSOR_LEDE}</p>
      <ul className="sp-list">
        {SPONSORS.map((s) => {
          const inner = (
            <>
              {s.logo ? <img src={s.logo} alt={s.logoAlt || s.name} loading="lazy" decoding="async" /> : <b>{s.name}</b>}
              {s.logo && <span className="vh">{s.name}</span>}
              {s.note && <small>{s.note}</small>}
            </>
          );
          return <li key={s.name} className="hcard sp-card">{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{inner}<span className="vh"> (opens in a new tab)</span></a> : inner}</li>;
        })}
      </ul>
    </section>
  );
}
