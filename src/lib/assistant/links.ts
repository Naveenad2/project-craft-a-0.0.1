import { clinic } from "@/content/clinic";

/** The only addresses the chat window turns into links. Anything else stays plain text. */
export const WHATSAPP = `https://wa.me/${clinic.whatsapp}`;
const PAGES = /^\/(?:treatments(?:\/[a-z0-9-]+)?|journal(?:\/[a-z0-9-]+)?|about|contact|privacy|#skin-map)?(?:#[a-z0-9-]+)?$/;

export type LinkKind = "page" | "whatsapp" | "phone" | null;

export function linkKind(href: string): LinkKind {
  if (PAGES.test(href)) return "page";
  if (href === WHATSAPP || href.startsWith(`${WHATSAPP}?text=`)) return "whatsapp";
  if (href === `tel:${clinic.phone.dial}` || href === "tel:112") return "phone";
  return null;
}
