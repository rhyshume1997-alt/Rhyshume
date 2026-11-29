import { readResetToken } from "@/lib/auth";
import { ResetForm } from "../forms";

export const metadata = { title: "Choose a new password | Owners", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const t = String((await searchParams).t || "");
  const name = await readResetToken(t);
  return (
    <main id="main">
      <section className="page-top"><div className="wrap"><p className="mono">For Michael and Tanya</p><h1 className="h2">Choose a <em>new password.</em></h1></div></section>
      <section className="cream" style={{ background: "var(--cream)", paddingTop: "4rem" }}>
        <div className="wrap own">
          {name ? <ResetForm token={t} /> : <p className="lede">This link has expired or was already used. <a href="/owners/forgot">Ask for a new one</a>.</p>}
        </div>
      </section>
    </main>
  );
}
