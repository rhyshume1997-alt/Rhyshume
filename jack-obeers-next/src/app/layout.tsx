import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://jackobeers.com"),
  title: "Jack O’Beers & Deli | Craft beer, cider, wine, deli and gifts, Milngavie",
  description:
    "An independent British drinks shop and deli at 13 Station Road, Milngavie. Craft beer, cider, wine, deli and gifts. Open Wednesday to Monday, 11am to 7pm.",
  // Kept out of search engines until Michael approves launch. Change to index: true then.
  robots: { index: false, follow: false, noarchive: true },
  icons: { icon: "/media/jack-mascot.svg" },
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "Jack O’Beers & Deli",
    title: "Jack O’Beers & Deli, Milngavie",
    description: "Craft beer, cider, wine, deli and gifts. 13 Station Road, Milngavie.",
    images: [{ url: "/media/jack-logo.png", width: 512, height: 512 }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1d0f0a",
};

const shop = {
  "@context": "https://schema.org",
  "@type": "Store",
  name: "Jack O\u2019Beers & Deli",
  url: "https://jackobeers.com",
  image: "https://jackobeers.com/media/jack-logo.png",
  telephone: "+447405480950",
  email: "sales@jackobeers.com",
  description:
    "An independent British drinks shop and deli. Craft beer, cider, wine, deli and gifts.",
  address: {
    "@type": "PostalAddress",
    streetAddress: "13 Station Road",
    addressLocality: "Milngavie",
    postalCode: "G62 8PG",
    addressCountry: "GB",
  },
  // Wednesday to Monday. Tuesday is still to be confirmed, so it is left out.
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Monday"],
      opens: "11:00",
      closes: "19:00",
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <a className="skip" href="#main">Skip to the content</a>
        <SiteHeader />
        {children}
        <SiteFooter />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(shop) }} />
        <Script src="/analytics.js" data-ga="G-0SPDPN5MN0" strategy="afterInteractive" />
      </body>
    </html>
  );
}
