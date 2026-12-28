import Link from "next/link";
import { ChainMark } from "@/components/brand/ChainMark";
import { clinic, nav } from "@/content/clinic";
import { services } from "@/content/treatments";
import { greeting, whatsappLink } from "@/lib/whatsapp";

export function Footer() {
  return (
    <footer data-tone="dark" className="relative bg-ink text-white">
      <div className="wrap grid gap-x-10 gap-y-14 pt-[clamp(4.5rem,8vw,7.5rem)] pb-16 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="t-h3 max-w-[16ch]">
            {clinic.tagline} <span className="turn text-glow">in Kochi.</span>
          </p>
          <address className="mt-8 leading-relaxed not-italic text-white/75">
            {clinic.address.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
          <p className="mt-6 flex flex-wrap gap-x-7 gap-y-3">
            <a className="link" href={`tel:${clinic.phone.dial}`}>
              {clinic.phone.display}
            </a>
            <a className="link" href={whatsappLink(greeting)} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            <a className="link" href={clinic.maps.link} target="_blank" rel="noopener noreferrer">
              Directions
            </a>
          </p>
        </div>
        <nav aria-label="Treatments" className="md:col-span-4">
          <h2 className="mb-5 text-white/60">Treatments</h2>
          <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
            {services.map((item) => (
              <li key={item.slug}>
                <Link className="hover:text-glow transition-colors" href={`/treatments/${item.slug}`}>
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Clinic" className="md:col-span-3">
          <h2 className="mb-5 text-white/60">Clinic</h2>
          <ul className="grid gap-y-2.5">
            {nav.slice(1).map((item) => (
              <li key={item.href}>
                <Link className="hover:text-glow transition-colors" href={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <a className="hover:text-glow transition-colors" href={clinic.social.instagram.url} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            </li>
            <li>
              <a className="hover:text-glow transition-colors" href={clinic.social.facebook.url} target="_blank" rel="noopener noreferrer">
                Facebook
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="wrap">
        <ChainMark />
      </div>
      <div className="wrap t-small flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pt-10 pb-28 text-white/65 sm:pb-10">
        <p className="max-w-[62ch]">
          © {clinic.name}. Information on this site is general and does not replace a consultation. Photographs show models, not patients.
        </p>
        <p className="flex gap-6 sm:mr-44">
          <Link className="link" href="/privacy">
            Privacy
          </Link>
          <Link className="link" href="/credits">
            Credits
          </Link>
        </p>
      </div>
    </footer>
  );
}
