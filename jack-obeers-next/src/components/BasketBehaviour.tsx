import { Behaviour } from "@/components/Behaviour";
import { forBasket, getCatalogue, pairingMap, type Product } from "@/lib/catalogue";

/**
 * The basket and page behaviour, with every basket product and the deli pairings. Put one on each page.
 * `extra` is for the members page only: the members-only products the signed-in member may buy. The server checks the member again at checkout.
 */
export async function BasketBehaviour({ solid, extra = [] }: { solid: boolean; extra?: Product[] }) {
  const catalogue = await getCatalogue();
  return <Behaviour products={[...forBasket(catalogue.all), ...extra]} pairings={pairingMap(catalogue.all)} solid={solid} />;
}
