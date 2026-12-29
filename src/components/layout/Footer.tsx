import Link from "next/link";
import { ChainMark } from "@/components/brand/ChainMark";
import { Name } from "@/components/ui/Name";
import { clinic, nav } from "@/content/clinic";
import { services } from "@/content/treatments";
import { greeting, whatsappLink } from "@/lib/whatsapp";

/** An underlined link with room around it for a finger. */
const LINK = "link relative after:absolute after:-inset-x-2";
/** A row in one of the lists. On a phone each row is as tall as a fingertip. */
const ROW = "block py-[0.7rem] leading-snug transition-colors hover:text-glow sm:py-[5px] sm:leading-[1.6] lg:w-fit";
const HEADING = "mb-2 text-white/60 sm:mb-[15px]";

export function Footer() {
  return (
    <footer data-tone="dark" className="relative bg-ink text-white">
      <div className="wrap grid gap-x-6 gap-y-9 pt-[clamp(4.5rem,8vw,7.5rem)] pb-10 sm:grid-cols-12 sm:pb-[59px] md:gap-x-10">
        <div className="pb-3 sm:col-span-5 sm:pb-0">
          <p className="t-h3 max-w-[16ch] max-sm:text-[2.2rem] max-sm:leading-[1.05]">
            {clinic.tagline} <span className="turn text-glow">in Kochi.</span>
          </p>
          <address className="mt-6 leading-relaxed not-italic text-white/75 sm:mt-8">
            {clinic.address.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
          <p className="mt-6 grid grid-cols-2 justify-items-start gap-x-5 gap-y-4 sm:grid-cols-[auto_1fr] sm:gap-x-7 lg:flex lg:flex-wrap lg:gap-y-3">
            <a className={`${LINK} col-span-2 after:-inset-y-2 max-sm:text-xl`} href={`tel:${clinic.phone.dial}`}>
              {clinic.phone.display}
            </a>
            <a className={`${LINK} after:-inset-y-2`} href={whatsappLink(greeting)} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            <a className={`${LINK} after:-inset-y-2`} href={clinic.maps.link} target="_blank" rel="noopener noreferrer">
              Directions
            </a>
          </p>
        </div>
        <nav aria-label="Treatments" className="sm:col-span-4">
          <h2 className={HEADING}>Treatments</h2>
          <ul className="grid grid-cols-2 gap-x-5 sm:grid-cols-1 xl:grid-cols-2 xl:gap-x-8">
            {services.map((item) => (
              <li key={item.slug}>
                <Link className={ROW} href={`/treatments/${item.slug}`}>
                  <Name>{item.name}</Name>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Clinic" className="sm:col-span-3">
          <h2 className={HEADING}>Clinic</h2>
          <ul className="grid grid-cols-2 gap-x-5 sm:grid-cols-1">
            {nav.slice(1).map((item) => (
              <li key={item.href}>
                <Link className={ROW} href={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <a className={ROW} href={clinic.social.instagram.url} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            </li>
            <li>
              <a className={ROW} href={clinic.social.facebook.url} target="_blank" rel="noopener noreferrer">
                Facebook
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="wrap">
        <ChainMark />
      </div>
      {/* On a phone the last row sits level with the dock, which floats at its right. */}
      <div className="wrap t-small flex flex-wrap items-center justify-between gap-x-8 gap-y-7 pt-8 pb-[calc(1.8rem+env(safe-area-inset-bottom,0px))] text-white/65 sm:gap-y-3 sm:pt-10 sm:pb-10">
        <p className="max-w-[62ch]">
          © {clinic.name}. Information on this site is general and does not replace a consultation. Photographs show models, not patients.
        </p>
        <p className="flex gap-6 sm:mr-44">
          <Link className={`${LINK} after:-inset-y-3`} href="/privacy">
            Privacy
          </Link>
          <Link className={`${LINK} after:-inset-y-3`} href="/credits">
            Credits
          </Link>
        </p>
      </div>
    </footer>
  );
}
