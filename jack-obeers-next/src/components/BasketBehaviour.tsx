import { Behaviour } from "@/components/Behaviour";
import { forBasket, getCatalogue, pairingMap, type Product } from "@/lib/catalogue";
import { hasNoMinTag, needsAgeCheck } from "@/lib/limits";

/** The basket script reads only these fields. Sending the whole product (descriptions, tags, allergens, glass drawings) put the full catalogue into the page twice. */
const slim = (p: Product) => ({ handle: p.handle, title: p.title, collection: p.collection, productType: p.productType, descriptor: p.descriptor, kind: p.kind, flavour: p.flavour, pairings: p.pairings, image: p.image, noMin: hasNoMinTag(p.tags) || p.category === "vouchers", restricted: needsAgeCheck(p.category, p.handle, p.tags), variants: p.variants, sample: p.sample, blurb: p.blurb });

/**
 * The basket and page behaviour, with every basket product and the deli pairings. Put one on each page.
 * `extra` is for the members page only: the members-only products the signed-in member may buy. The server checks the member again at checkout.
 */
export async function BasketBehaviour({ solid, extra = [] }: { solid: boolean; extra?: Product[] }) {
  const catalogue = await getCatalogue();
  return <Behaviour products={[...forBasket(catalogue.all), ...extra].map(slim)} pairings={pairingMap(catalogue.all)} solid={solid} />;
}
