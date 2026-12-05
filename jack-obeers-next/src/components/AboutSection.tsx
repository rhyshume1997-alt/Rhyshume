import Image from "next/image";
import { Frame } from "@/components/Frame";
import { Polaroid } from "@/components/Photo";
import { Clip } from "@/components/Clip";
import { Hours } from "@/components/Hours";
import { PhotoStrip } from "@/components/PhotoStrip";
import { MEDIA } from "@/lib/media";
import { MICHAEL_AND_TANYA } from "@/lib/photos";

/**
 * About us, at the top of the home page. The words are Michael's welcome, from his transcript, as he said it.
 * Keep them plain and in his voice. "Jarvis Pickle", "Hammond" and "Belhaven" are spelled as the transcription heard
 * them and must be checked with Michael before this goes live.
 * His welcome video goes in MEDIA.michael when the file arrives. The transcript below is its text version.
 */
export function AboutSection({ standalone = false }: { standalone?: boolean } = {}) {
  return (
    <section className="about-home" id="about" aria-labelledby="ah-h">
      <div className="wrap">
        {!standalone && <p className="mono">About</p>}
        <h2 className={standalone ? "vh" : "h2"} id="ah-h">About us</h2>
        <div className="about-media">
          <figure className="about-vid">
            <Frame>
              <Clip width={1280} height={720} src={MEDIA.michael.src} poster={MEDIA.michael.poster} label="Michael welcomes you to Jack O’Beers. The words are written below." />
            </Frame>
            <figcaption>Michael welcomes you to the shop</figcaption>
          </figure>
          <Polaroid className="about-people" mat caption="Michael and Tanya, who run Jack O’Beers and Deli">
            <Image src={MICHAEL_AND_TANYA.file} alt={MICHAEL_AND_TANYA.alt} width={MICHAEL_AND_TANYA.width} height={MICHAEL_AND_TANYA.height} sizes="(max-width: 52rem) 100vw, 36vw" />
          </Polaroid>
        </div>
        <div className="about-home-grid">
          <div className="about-copy">
            <p className="lede">Hello, welcome to Jack O&rsquo;Beers. My name&rsquo;s Michael Blakely, and my wife and I run Jack O&rsquo;Beers.</p>
            <p>We have 23 taps on the wall, with our custom transfer system to ensure keg-fresh beer and cider. And wine can be transferred into a 500ml bottle for you to take home and enjoy in the comfort of your own home, or at a friend&rsquo;s, or wherever you want to enjoy it.</p>
            <p>In the fridge we focus on the best of British produce, as we do on the wall for the best of British beers.</p>
            <p>At Jack O&rsquo;Beers, we&rsquo;re focused on ensuring that we can bring you the best quality at the best affordable prices.</p>
            <p>We have many events that are running throughout the year, and we also offer a sit-in experience to try some of our beautiful soups and dumplings, or our wonderful pies that we have from Jarvis Pickle. They truly are amazing. It&rsquo;s matched in with our charcuterie from Hammond, and also our fish charcuterie that we do from Belhaven.</p>
            <p>We look forward to seeing you at Jack O&rsquo;Beers soon.</p>
            <h3 className="h3">Why we&rsquo;re here</h3>
            <p>We opened Jack O&rsquo;Beers because we wanted good beer and good food in the same place, and we couldn&rsquo;t find that, especially around Glasgow. So we thought: we know good food and we know good beer, so why not turn it into a place that sells both? That&rsquo;s what we&rsquo;ve done, and that&rsquo;s why we&rsquo;re here. We built it and made it ourselves.</p>
          </div>
          <div className="about-side">
            <Hours />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="about-logo" src="/media/jack-logo.svg" alt="Jack O’Beers and Deli logo: Jack the bull with a barrel" width={280} height={288} loading="lazy" decoding="async" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="about-logo xlogo" src="/media/jack-christmas-standing.png" alt="Jack O’Beers and Deli Christmas logo: Jack the bull in a Santa hat with a barrel" width={640} height={712} loading="lazy" decoding="async" />
          </div>
        </div>
        <PhotoStrip />
      </div>
    </section>
  );
}
