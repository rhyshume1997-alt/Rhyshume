import { getContact } from "@/lib/settings-store";
import { EMAIL, PHONE } from "@/lib/site";

/** A phone number as a tel: link. */
export const telHref = (phone: string) => `tel:${phone.replace(/\s/g, "")}`;

/**
 * The shop's phone number and email as the owners last set them (Owners > Contact), falling back to the built-in ones. Every page
 * and component that shows them reads this, so a change in the owners section shows everywhere, not only in the footer.
 */
export async function getShopContact(): Promise<{ phone: string; phoneHref: string; email: string }> {
  const c = await getContact().catch(() => null);
  const phone = c?.phone || PHONE;
  return { phone, phoneHref: telHref(phone), email: c?.email || EMAIL };
}
