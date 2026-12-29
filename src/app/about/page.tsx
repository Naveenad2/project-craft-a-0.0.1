import type { Metadata } from "next";
import { LitText } from "@/components/about/LitText";
import { NameChain } from "@/components/about/NameChain";
import { Visit } from "@/components/home/Visit";
import { DepthPhoto } from "@/components/photo/DepthPhoto";
import { TiltButton } from "@/components/photo/TiltButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { Heading } from "@/components/ui/Heading";
import { Reveal } from "@/components/ui/Reveal";
import { clinic } from "@/content/clinic";
import { fullPhotos } from "@/content/full-photos";
import { crumbs, pageNode } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

const title = "About the clinic and its doctors";
const description = `${clinic.name}, formerly ${clinic.formerName}, is a dermatologist-led skin, hair and body clinic in Vyttila, Kochi, led by ${clinic.doctors.join(" and ")}.`;

export const metadata: Metadata = pageMeta({ path: "/about", title, description, image: "about", shareTitle: "About the clinic" });

const graph = [pageNode("AboutPage", "/about", title, description, { mainEntity: { "@id": `${siteUrl}/#clinic` } }), crumbs(["About", "/about"])];

const PRINCIPLES = [
  { title: "Cause before treatment", text: "Hair fall, dark patches and breakouts are symptoms. We look for the reason first, and suggest tests only when they would change the plan." },
  { title: "The right depth", text: "A treatment that stops short does little. One that goes too far can do harm. We match the depth to the concern." },
  { title: "Settings for your skin", text: "Skin with more melanin reacts differently to heat and light. Wavelength, energy and peel strength are chosen with that in mind." },
  { title: "Sometimes, nothing", text: "If a cream, a blood test or simply time is the better answer, we will say so." },
];

export default function AboutPage() {
  return (
    <>
      <JsonLd graph={graph} />
      <section data-tone="light" className="bg-mist pt-[calc(var(--header)+clamp(2rem,7svh,5rem))] pb-[var(--section)]">
        <div className="wrap">
          <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end">
            <Heading as="h1" size="display" turn="Aesthetics follow.">
              Dermatology first.
            </Heading>
            <Reveal delay={150}>
              <p className="t-lead max-w-[44ch]">
                {clinic.name} looks after skin, hair and body in Vyttila, Kochi. You may know us by our earlier name, {clinic.formerName}. Each word in the new one is there for a reason.
              </p>
            </Reveal>
          </div>
          <div className="mt-[clamp(3rem,5vw,5rem)]">
            <NameChain />
          </div>
        </div>
      </section>

      <section data-tone="dark" data-photo-track className="passage">
        <div className="passage-pin">
          <DepthPhoto photo={fullPhotos.listen} />
          <div className="passage-copy wrap">
            <LitText
              pinned
              text="Skin keeps a record. Sun, sleep, hormones, illness, time. When you notice a change, the cause may already be months behind you."
              turn="So we begin by listening, and treat only what we understand."
            />
          </div>
          <TiltButton />
        </div>
      </section>

      <section data-tone="light" className="bg-white py-[var(--section)]">
        <div className="wrap sheet">
          <h2 className="t-h3">Led by</h2>
          <div>
            <ul className="sheet-lines">
              {clinic.doctors.map((name, i) => (
                <Reveal key={name} as="li" kind="light" delay={i * 140}>
                  {name}
                </Reveal>
              ))}
            </ul>
            <p className="t-lead mt-7 max-w-[46ch]">
              Our work covers {clinic.discipline.toLowerCase()}: the medicine of skin, hair and scalp. The clinic was established under the auspices of {clinic.parent}.
            </p>
          </div>

          <h2 className="t-h3">How we decide</h2>
          <dl className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
            {PRINCIPLES.map((item) => (
              <Reveal key={item.title}>
                <dt className="t-h3">{item.title}</dt>
                <dd className="mt-2.5 max-w-[40ch] text-ink/80">{item.text}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      <Visit />
    </>
  );
}
