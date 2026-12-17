import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { NAME } from "@/lib/site";
import { getShopContact } from "@/lib/contact";

export const metadata = pageMeta({ title: "Privacy notice", description: "What personal information Jack O’Beers and Deli collects on this website, why, who we share it with, how long we keep it and your rights.", path: "/privacy" });

export default async function Page() {
  const { phone: PHONE, email: EMAIL, address: ADDRESS } = await getShopContact();
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Privacy notice", path: "/privacy" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Small print</p>
            <h1 className="h2">Privacy notice. <em>What we do with your details.</em></h1>
            <p className="lede">Last updated 6 December 2026.</p>
          </div>
        </section>
        <section className="cream page-pad" style={{ background: "var(--cream)", paddingTop: "3rem" }}>
          <div className="wrap">
            <h2 className="h3">Who we are</h2>
            <p>{NAME} is the shop that runs this website. We are at {ADDRESS.street}, {ADDRESS.town}, {ADDRESS.postcode}. You can reach us on <a href={`tel:${PHONE.replace(/\s+/g, "")}`}>{PHONE}</a> or at <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. We decide how your details are used, so we are the &ldquo;controller&rdquo; under UK data protection law.</p>

            <h2 className="h3">What we collect, and why</h2>
            <ul>
              <li><b>Orders and delivery.</b> Your name, email, phone, delivery address, what you ordered, and your date of birth declaration if you buy alcohol. We use these to take payment, deliver or hand over your order, check you are 18 or over, and keep our sales records.</li>
              <li><b>Food orders.</b> Your name, email, phone, what you ordered, when you are coming, and any notes. If you tell us about an allergy we use it only to prepare your food safely.</li>
              <li><b>Bookings.</b> Meal deal tables, Santa lunches, keezer hire and events: your name, email, phone, the date and any notes, so we can run your booking and contact you about it.</li>
              <li><b>Newsletter and Draught Club.</b> Your name and email, so we can send you news and offers you asked for. You can unsubscribe from any email.</li>
              <li><b>Emails about your order.</b> We may email you a reminder before your booking or food order, tell you when your food is ready, remind you if an online payment was not finished, and ask once for a Google review the day after. We do not track whether you open them. Reply to any of them to stop.</li>
              <li><b>Messages.</b> What you write to us in a form or email, so we can reply.</li>
              <li><b>Keeping the site safe.</b> Our forms use Cloudflare Turnstile to stop spam and bots. It checks your browser and your internet address.</li>
            </ul>
            <p>Our legal reasons are: to carry out your order or booking (a contract), to meet our legal duties such as tax records and the age check, your consent for the newsletter, and our legitimate interest in keeping the site safe and running the shop.</p>

            <h2 className="h3">Payments</h2>
            <p>Card payments are taken on Shopify&rsquo;s secure payment pages. We never see or store your card number.</p>

            <h2 className="h3">Who we share it with</h2>
            <p>We do not sell your details. We use a few companies to run the website for us, and they handle your details only on our behalf:</p>
            <ul>
              <li><b>Shopify</b>, for products, orders, payments, bookings and customer records.</li>
              <li><b>Vercel</b>, which hosts this website.</li>
              <li><b>Resend</b>, which sends our emails, such as order and booking confirmations.</li>
              <li><b>Cloudflare</b>, for the spam check on forms.</li>
              <li>Delivery partners, if we use one, who need your name, address and phone to reach you.</li>
            </ul>
            <p>Some of these companies are based outside the UK. They use approved safeguards when your details are sent abroad.</p>

            <h2 className="h3">How long we keep it</h2>
            <ul>
              <li>Orders and sales records: 6 years, because tax rules require it.</li>
              <li>Bookings and food orders: until the event has passed, and in our sales records if you paid.</li>
              <li>Newsletter: until you unsubscribe.</li>
              <li>Messages: for as long as we need to answer you, normally up to 12 months.</li>
            </ul>

            <h2 className="h3">Your rights</h2>
            <p>You can ask to see the details we hold about you, to correct them, to have them deleted, to limit how we use them, or to stop us sending you marketing. Email <a href={`mailto:${EMAIL}?subject=Privacy%20request`}>{EMAIL}</a> and we will answer within one month.</p>
            <p>If you are not happy with how we have handled your details, you can complain to the Information Commissioner&rsquo;s Office at <a href="https://ico.org.uk/make-a-complaint/" rel="noopener noreferrer">ico.org.uk</a> or on 0303 123 1113.</p>

            <h2 className="h3">Cookies</h2>
            <p>We use only the cookies the site needs to work, such as keeping your basket and, for the owners, keeping them signed in. If you press OK on the cookie bar, we also use Google Analytics to count visits and see which pages are looked at. It does not use advertising cookies, and if you press No thanks it stays off.</p>
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
