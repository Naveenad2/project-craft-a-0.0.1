import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingForm } from "@/components/booking/BookingForm";
import { AskButton } from "@/components/chat/AskButton";
import { Look } from "@/components/photo/Look";
import { DepthStage } from "@/components/treatment/DepthStage";
import { PhotoCards } from "@/components/treatment/PhotoCards";
import { PhotoDrop } from "@/components/treatment/PhotoDrop";
import { StepChain } from "@/components/treatment/StepChain";
import { Week } from "@/components/treatment/Week";
import { Accordion } from "@/components/ui/Accordion";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { BackArrow, WhatsAppIcon } from "@/components/ui/icons";
import { Name } from "@/components/ui/Name";
import { Reveal } from "@/components/ui/Reveal";
import { clinic } from "@/content/clinic";
import { layers, scenes, stations } from "@/content/depths";
import { getFullPhoto } from "@/content/full-photos";
import { getPhoto } from "@/content/photos";
import { findService, services } from "@/content/treatments";
import { siteUrl } from "@/lib/site";
import { askAbout, whatsappLink } from "@/lib/whatsapp";
import { shareImage } from "@/lib/share";

/** The same page for everyone: built once, prefetched whole, and a real 404 for unknown names. */
export const ensureStatic = "navigation";

/** Photographs light enough to carry dark words. */
const PALE = new Set(["mesotherapy", "prp"]);

export function generateStaticParams() {
  return services.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/treatments/[slug]">): Promise<Metadata> {
  const item = findService((await params).slug);
  if (!item) return {};
  const title = `${item.name} in Kochi`;
  const url = `/treatments/${item.slug}`;
  return {
    title,
    description: `${item.line}. ${item.depth}. Dermatologist-led care at ${clinic.name}, Vyttila.`,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: clinic.name, locale: "en_IN", title, description: item.summary, url, images: shareImage(item.slug) },
  };
}

export default function TreatmentPage({ params }: PageProps<"/treatments/[slug]">) {
  return <Suspense fallback={<div className="min-h-screen bg-mist" />}>{params.then(({ slug }) => <Treatment slug={slug} />)}</Suspense>;
}

function Treatment({ slug }: { slug: string }) {
  const item = findService(slug);
  if (!item) notFound();

  const layer = layers[item.layer];
  const scene = scenes[item.slug];
  const dark = layer.tone === "dark";
  const surface = { background: layer.ground, color: dark ? "#fff" : "var(--color-ink)" };
  const url = `${siteUrl}/treatments/${item.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "MedicalProcedure",
        "@id": `${url}#procedure`,
        name: item.name,
        description: item.summary,
        url,
        howPerformed: item.steps.map((step) => `${step.title}: ${step.text}`).join(" "),
        followup: item.aftercare?.map((step) => `${step.when}: ${step.text}`).join(" "),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Treatments", item: `${siteUrl}/treatments` },
          { "@type": "ListItem", position: 2, name: item.name, item: url },
        ],
      },
    ],
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <section data-tone={layer.tone} className="t-hero" style={surface}>
        <div className="wrap t-hero-grid">
          <div className="t-hero-copy">
            <Link href="/treatments" className="group -ml-1 inline-flex min-h-11 items-center gap-2.5 pl-1">
              <BackArrow className="transition-transform duration-500 group-hover:-translate-x-1" />
              All treatments
            </Link>
            <h1 className="t-display mt-3">
              <Name>{item.name}</Name>
            </h1>
            <p className="t-lead mt-6 max-w-[46ch]">{item.summary}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Button href={whatsappLink(askAbout(item.name))} size="lg" tone={dark ? "white" : "navy"} icon={<WhatsAppIcon />}>
                Ask on WhatsApp
              </Button>
              <a href="#book" className="link">
                Choose a time
              </a>
            </div>
          </div>
          <PhotoDrop photo={getPhoto(item.photo)} name={`photo-${item.slug}`} href="#depth" label="See where it works in the skin" />
          <dl className="t-hero-facts">
            {item.facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="depth" tabIndex={-1} data-tone={layer.tone} className="descent-view act-view" data-dark={dark || undefined} data-act={scene.act} style={{ backgroundColor: layer.ground, "--scrim": layer.ground }}>
        <DepthStage act={scene.act} reach={scene.reach} watch={scene.watch} />
        <nav aria-label="Treatments by depth" className="rail">
          <ul>
            {stations.map((station) => (
              <li key={station.id}>
                <Link href={`/treatments#${station.id}`} aria-current={station.id === item.layer ? "true" : undefined}>
                  {station.gauge}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="descent-note wrap">An illustration. Layers are drawn thicker than life so you can tell them apart.</p>
      </section>

      <section data-tone="light" className="bg-white py-[var(--section)]">
        <div className="wrap">
          <Heading turn="Start to finish.">What happens.</Heading>
          <StepChain steps={item.steps} accent={layer.accent} />
        </div>
      </section>

      <Look
        photo={getFullPhoto(item.slug)}
        ground={item.aftercare ? "#ffffff" : "var(--color-mist)"}
        edge={item.layer}
        scrim={dark ? layer.ground : "#002440"}
        pale={PALE.has(item.slug)}
        copy={
          <p className="look-line">
            {item.say.line} <em className="turn">{item.say.turn}</em>
          </p>
        }
      >
        {item.aftercare && (
          <section data-tone="light" className="bg-white py-[var(--section)]">
            <div className="wrap">
              <Heading turn="Seven easy days.">Afterwards.</Heading>
              <Week items={item.aftercare} accent={layer.accent} />
            </div>
          </section>
        )}

        <section data-tone="light" className="bg-mist py-[var(--section)]">
          <div className="wrap sheet">
            <h2 className="t-h3">Can help with</h2>
            <ul className="sheet-lines">
              {item.helps.map((line, i) => (
                <Reveal key={line} as="li" kind="light" delay={i * 90}>
                  {line}
                </Reveal>
              ))}
            </ul>

            <h2 className="t-h3">Good to know</h2>
            <ul className="sheet-notes">
              {item.know.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>

            <div>
              <h2 className="t-h3">Questions</h2>
              <AskButton className="mt-5" question={`Tell me about ${item.name}`}>
                Ask another
              </AskButton>
            </div>
            <Accordion items={item.questions} name="treatment-faq" />
          </div>
        </section>
      </Look>

      <section data-tone="light" className="bg-white py-[var(--section)]">
        <div className="wrap">
          <Heading>Worth comparing</Heading>
          <PhotoCards items={item.related.map((slug) => findService(slug)!)} />
        </div>
      </section>

      <section id="book" tabIndex={-1} data-tone={layer.tone} style={surface}>
        <div className="wrap book-grid">
          <div className="flex flex-col justify-between gap-12">
            <Heading className="lg:max-w-[12ch]" turn="The treatment can wait.">
              Start with a conversation.
            </Heading>
            <address className="not-italic">
              {clinic.address.lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
              <span className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
                <a className="link" href={`tel:${clinic.phone.dial}`}>
                  {clinic.phone.display}
                </a>
                <a className="link" href={clinic.maps.link} target="_blank" rel="noopener noreferrer">
                  Get directions
                </a>
              </span>
            </address>
          </div>
          <BookingForm about={item.name} />
        </div>
      </section>
    </article>
  );
}
