import type { Metadata } from "next";
import { ClinicMap } from "@/components/contact/ClinicMap";
import { Visit } from "@/components/home/Visit";
import { Heading } from "@/components/ui/Heading";
import { clinic } from "@/content/clinic";
import { fullPhotos } from "@/content/full-photos";
import { whatsappLink } from "@/lib/whatsapp";
import { shareImage } from "@/lib/share";

const description = `Book a consultation at ${clinic.name}: ${clinic.address.lines.join(", ")}. Call ${clinic.phone.display} or message us on WhatsApp.`;

export const metadata: Metadata = {
  title: "Visit and book",
  description,
  alternates: { canonical: "/contact" },
  openGraph: { type: "website", siteName: clinic.name, locale: "en_IN", title: "Visit and book", description, url: "/contact", images: shareImage("contact") },
};

const BRING = [
  "Any recent blood reports.",
  "A list of the medicines and supplements you take, and any allergies.",
  "For skin: come without make-up if you can, or allow time to take it off.",
  "For hair: come with it as it normally is, without heavy oil or styling products.",
];

export default function ContactPage() {
  return (
    <>
      <Visit id="book" lead photo={fullPhotos.dusk} />
      <section data-tone="light" className="bg-white py-[var(--section)]">
        <div className="wrap grid gap-x-[clamp(2.5rem,6vw,7rem)] gap-y-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <Heading turn="Imperial Amity.">Fifth floor,</Heading>
            <p className="t-lead mt-6 max-w-[38ch]">
              We are on the NH 66 bypass at Chalikkavattom, close to Tata Croma. Look for {clinic.address.door}.
            </p>
            <p className="mt-6 max-w-[44ch] text-ink/80">Opening hours can change around holidays. Send us a message before you set out and we’ll tell you when we’re in.</p>
            <p className="mt-7 flex flex-wrap gap-x-8 gap-y-3">
              <a className="link" href={clinic.maps.link} target="_blank" rel="noopener noreferrer">
                Get directions
              </a>
              <a className="link" href={whatsappLink("Hello Craft Aesthetic Labs, when are you open this week?")} target="_blank" rel="noopener noreferrer">
                Ask for this week’s hours
              </a>
            </p>
          </div>
          <ClinicMap />
        </div>
      </section>
      <section data-tone="light" className="bg-mist py-[var(--section)]">
        <div className="wrap sheet">
          <h2 className="t-h3">Before you come</h2>
          <ul className="sheet-notes">
            {BRING.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
