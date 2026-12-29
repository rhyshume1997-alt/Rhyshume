import { HIGHLIGHTS, KEEZER_PAGES } from "@/lib/keezer-info";

const ICONS: Record<string, React.ReactNode> = {
  shield: <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z M9 12l2 2 4-4" />,
  truck: <path d="M3 7h11v8H3z M14 10h4l3 3v2h-7z M7 18a1.5 1.5 0 1 0 0-.01 M17 18a1.5 1.5 0 1 0 0-.01" />,
  shop: <path d="M4 10h16v10H4z M3 10l2-5h14l2 5 M10 20v-5h4v5" />,
  spanner: <path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z" />,
  calendar: <path d="M4 6h16v14H4z M4 10h16 M8 3v5 M16 3v5 M8 14h3" />,
  phone: <path d="M6 3h4l1.5 4.5-2.5 1.5a11 11 0 0 0 6 6l1.5-2.5L21 14v4a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z" />,
};

/** The six highlights Michael asked to show prominently, each with its own icon. */
export function KeezerHighlights() {
  return (
    <ul className="kz-hl" aria-label="Keezer highlights">
      {HIGHLIGHTS.map((h) => (
        <li key={h.text}>
          <svg viewBox="0 0 24 24" width={28} height={28} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">{ICONS[h.icon]}</svg>
          <span>{h.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** The Keezers pages, in Michael's order, on every keezer page. */
export function KeezerNav({ here }: { here: string }) {
  return (
    <nav className="kz-nav" aria-label="Keezer pages">
      {KEEZER_PAGES.map((p) => (
        <a key={p.href} href={p.href} aria-current={p.href === here ? "page" : undefined}>{p.label}</a>
      ))}
    </nav>
  );
}

export function KeezerTop({ eyebrow, title, here, children }: { eyebrow: string; title: React.ReactNode; here: string; children?: React.ReactNode }) {
  return (
    <section className="page-top compact">
      <div className="wrap">
        <p className="mono">{eyebrow}</p>
        <h1 className="h2">{title}</h1>
        {children}
        <KeezerNav here={here} />
      </div>
    </section>
  );
}
