import { getContact } from "@/lib/settings-store";
import { ADDRESS, EMAIL, PHONE } from "@/lib/site";

/** A phone number as a tel: link. */
export const telHref = (phone: string) => `tel:${phone.replace(/\s/g, "")}`;

export type ShopAddress = { street: string; town: string; postcode: string };
export const addressLineOf = (a: ShopAddress) => `${a.street}, ${a.town}, ${a.postcode}`;
/** A Google Maps search for the shop at the given address. */
export const directionsUrlOf = (a: ShopAddress) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Jack O'Beers & Deli, ${addressLineOf(a)}`)}`;
/** True while the address is still the built-in one, so the fixed map coordinates are still right for it. */
export const isBuiltInAddress = (a: ShopAddress) => a.street === ADDRESS.street && a.town === ADDRESS.town && a.postcode === ADDRESS.postcode;

/**
 * The shop's phone number, email and address as the owners last set them (Owners > Contact), falling back to the built-in ones. Every
 * page and component that shows them reads this, so a change in the owners section shows everywhere, not only in the footer.
 */
export async function getShopContact(): Promise<{ phone: string; phoneHref: string; email: string; address: ShopAddress; addressLine: string; directionsUrl: string }> {
  const c = await getContact().catch(() => null);
  const phone = c?.phone || PHONE;
  const address: ShopAddress = { street: c?.street || ADDRESS.street, town: c?.town || ADDRESS.town, postcode: c?.postcode || ADDRESS.postcode };
  return { phone, phoneHref: telHref(phone), email: c?.email || EMAIL, address, addressLine: addressLineOf(address), directionsUrl: directionsUrlOf(address) };
}
