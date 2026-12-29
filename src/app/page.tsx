import type { Metadata } from "next";
import { Closer } from "@/components/home/Closer";
import { Descent } from "@/components/home/Descent";
import { EverySkin } from "@/components/home/EverySkin";
import { FirstVisit } from "@/components/home/FirstVisit";
import { Hero } from "@/components/home/Hero";
import { Questions } from "@/components/home/Questions";
import { SkinMap } from "@/components/home/SkinMap";
import { TreatmentIndex } from "@/components/home/TreatmentIndex";
import { Triad } from "@/components/home/Triad";
import { Visit } from "@/components/home/Visit";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqs } from "@/content/faqs";
import { pageNode, questionsNode } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

const title = "Skin and hair clinic in Vyttila, Kochi";
const description = "Dermatologist-led care for skin, hair and body in Vyttila, Kochi: hair fall, acne scars, pigmentation, laser, peels, PRP, Botox and fillers. Book on WhatsApp.";

export const metadata: Metadata = pageMeta({ path: "/", title, description, image: "home", shareTitle: "Dermatologist-led skin, hair and body care in Kochi" });

export default function Home() {
  return (
    <>
      <JsonLd graph={[pageNode("WebPage", "/", title, description, { about: { "@id": `${siteUrl}/#clinic` } }), questionsNode("/", faqs)]} />
      <Hero />
      <Triad />
      <Closer />
      <Descent />
      <SkinMap />
      <TreatmentIndex />
      <EverySkin />
      <FirstVisit />
      <Questions />
      <Visit />
    </>
  );
}
