import type { Metadata } from "next";
import { DepthIndex } from "@/components/treatment/DepthIndex";
import { AskButton } from "@/components/chat/AskButton";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { clinic } from "@/content/clinic";
import { shareImage } from "@/lib/share";

const description = "Skin, hair and body treatments at Craft Aesthetic Labs in Vyttila, Kochi, arranged by how deep they work: HydraFacial, peels, laser, microneedling RF, PRP, Botox and fillers.";

export const metadata: Metadata = {
  title: "Treatments by depth",
  description,
  alternates: { canonical: "/treatments" },
  openGraph: { type: "website", siteName: clinic.name, locale: "en_IN", title: "Treatments by depth", description, url: "/treatments", images: shareImage("treatments") },
};

export default function TreatmentsPage() {
  return (
    <>
      <DepthIndex />
      <section data-tone="light" className="relative bg-white py-[var(--section)]">
        <div className="wrap grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-end">
          <Heading turn="Most people aren’t.">Not sure which one you need?</Heading>
          <div>
            <p className="t-lead max-w-[42ch]">Point to the area on the skin map and tell us what you’ve noticed. We’ll show you what might help, and what to ask.</p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Button href="/#skin-map" tone="navy" size="lg">
                Open the skin map
              </Button>
              <AskButton>Ask the assistant</AskButton>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
