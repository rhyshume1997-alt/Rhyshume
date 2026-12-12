import Image from "next/image";
import { Frame } from "@/components/Frame";
import { Polaroid } from "@/components/Photo";
import { Clip } from "@/components/Clip";
import { Hours } from "@/components/Hours";
import { PhotoStrip } from "@/components/PhotoStrip";
import { MEDIA } from "@/lib/media";
import { MICHAEL_AND_TANYA } from "@/lib/photos";
import { DEFAULT_ABOUT, type AboutCopy } from "@/lib/site-content";

/**
 * About us, at the top of the home page. The words are Michael's welcome, from his transcript, as he said it.
 * Keep them plain and in his voice. "Jarvis Pickle", "Hammond" and "Belhaven" are spelled as the transcription heard
 * them and must be checked with Michael before this goes live.
 * His welcome video goes in MEDIA.michael when the file arrives. The transcript below is its text version.
 */
export function AboutSection({ standalone = false, copy = DEFAULT_ABOUT }: { standalone?: boolean; copy?: AboutCopy } = {}) {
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
            <p className="lede">{copy.lede}</p>
            {copy.paragraphs.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
            {copy.why && <><h3 className="h3">{copy.whyTitle}</h3><p>{copy.why}</p></>}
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
