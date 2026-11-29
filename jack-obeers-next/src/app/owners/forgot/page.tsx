import { turnstileSiteKey } from "@/lib/turnstile";
import { mailReady } from "@/lib/notify";
import { ForgotForm } from "../forms";

export const metadata = { title: "Forgot password | Owners", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main id="main">
      <section className="page-top"><div className="wrap"><p className="mono">For Michael and Tanya</p><h1 className="h2">Forgot your <em>password?</em></h1></div></section>
      <section className="cream" style={{ background: "var(--cream)", paddingTop: "4rem" }}>
        <div className="wrap own">
          {mailReady() ? <ForgotForm siteKey={turnstileSiteKey()} /> : <p className="lede">Email resets are not switched on yet. Ask Rhys to reset it for you.</p>}
          <p><a href="/owners">Back to sign in</a></p>
        </div>
      </section>
    </main>
  );
}
