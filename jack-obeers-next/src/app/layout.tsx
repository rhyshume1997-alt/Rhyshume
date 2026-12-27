import { bannerShowing } from "@/lib/banner";
import { londonDate } from "@/lib/london";
import type { Metadata, Viewport } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CartFallback } from "@/components/CartFallback";
import { StickyBar } from "@/components/StickyBar";
import { PageTransition } from "@/components/PageTransition";
import { getCatalogue } from "@/lib/catalogue";
import { JsonLd } from "@/components/JsonLd";
import { getBanner, getContact, getHours, getShelves } from "@/lib/settings-store";
import { shelfPath } from "@/lib/site-content";
import { storeSchema, websiteSchema } from "@/lib/schema";
import { NAME, SITE_URL, isIndexable } from "@/lib/site";
import { LookEffects } from "@/components/LookPicker";
import { CommentsPanel } from "@/components/CommentsPanel";
import { SeasonWatcher } from "@/components/SeasonWatcher";
import { seasonScript } from "@/lib/season";
import { LOOK_SCRIPT } from "@/lib/look-script";
import { GA_ID, GA_SCRIPT } from "@/lib/analytics";
import { ConsentBanner } from "@/components/ConsentBanner";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Craft beer shop in Milngavie | Jack O’Beers and Deli", template: "%s | Jack O’Beers and Deli" },
  description:
    "Independent craft beer, cider and wine shop in Milngavie. Fresh draught beer to take away, plus a deli with pies and cheese. Open Wednesday to Monday, 11am to 7pm.",
  // Only the live site is searchable. Previews and local runs are kept out. See SEO.md.
  robots: isIndexable() ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } } : { index: false, follow: false, noarchive: true },
  icons: { icon: "/media/jack-mascot.svg" },
  openGraph: { type: "website", locale: "en_GB", siteName: NAME, images: [{ url: "/media/photos/shopfront-street-1200.webp", width: 1200, height: 675, alt: "Jack O'Beers & Deli from the street, with outdoor seating" }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1d0f0a",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const shop = await getCatalogue();
  const hoursNow = await getHours().catch(() => undefined);
  const contactNow = await getContact();
  const banner = await getBanner().catch(() => null);
  const sections = (await getShelves().catch(() => [])).filter((s) => s.visible && s.kind !== "taps").map((s) => ({ id: s.id, title: s.title, href: shelfPath(s), note: (s.intro.split(".")[0] || "From the shop").slice(0, 48) }));
  // On previews the default look is in the HTML itself, so the Behind the Counter hero and its real h1 are what a visitor (or a crawler, or someone with
  // JavaScript off) gets. The head script only changes the look when another one was chosen (?look=).
  return (
    <html lang="en-GB" data-look="behind" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/newsreader-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/source-sans-3-latin-400-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {(
          <>
            <link rel="preload" href="/fonts/gloock-latin-400-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
            <link rel="preload" href="/fonts/source-serif-4-latin-400-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
            <link rel="preload" href="/fonts/source-serif-4-latin-600-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
          </>
        )}
        <script dangerouslySetInnerHTML={{ __html: seasonScript(!isIndexable()) }} />
        <script dangerouslySetInnerHTML={{ __html: "try{if(sessionStorage.getItem('jo_tr')==='1')document.documentElement.dataset.tr='1'}catch(e){}addEventListener('load',function(){document.documentElement.classList.add('loaded')})" }} />
        {!isIndexable() && <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />}
        {isIndexable() && <><script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} /><script dangerouslySetInnerHTML={{ __html: GA_SCRIPT }} /></>}
      </head>
      <body>
        <JsonLd data={[storeSchema(hoursNow, { phone: contactNow.phone, email: contactNow.email, street: contactNow.street, town: contactNow.town, postcode: contactNow.postcode, instagram: contactNow.instagram, facebook: contactNow.facebook, socials: contactNow.socials }), websiteSchema()]} />
        <a className="skip" href="#main">Skip to the content</a>
        {banner && bannerShowing(banner, londonDate()) && <div role="status" className="site-banner">{banner.text}</div>}
        <SiteHeader hampers={shop.all.some((p) => p.category === "hampers")} merch={shop.all.some((p) => p.category === "art" || p.category === "merch")} vouchers={shop.all.some((p) => p.category === "vouchers")} keezers={shop.all.some((p) => p.category === "keezers")} sections={sections} />
        {children}
        <SiteFooter />
        <CartFallback />
        <StickyBar />
        <PageTransition />
        <SeasonWatcher />
        {isIndexable() && <ConsentBanner />}
        {!isIndexable() && <><LookEffects /><CommentsPanel /></>}
      </body>
    </html>
  );
}
