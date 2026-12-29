import type { Metadata } from "next";
import { DepthIndex } from "@/components/treatment/DepthIndex";
import { AskButton } from "@/components/chat/AskButton";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { JsonLd } from "@/components/seo/JsonLd";
import { services } from "@/content/treatments";
import { crumbs, listNode, pageNode } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";

const title = "Skin, hair and laser treatments in Kochi";
const description = "HydraFacial, peels, laser toning, CO₂ laser, microneedling RF, PRP, laser hair reduction, Botox and fillers, arranged by how deep each one works in the skin.";

export const metadata: Metadata = pageMeta({ path: "/treatments", title, description, image: "treatments", shareTitle: "Treatments by depth" });

const list = listNode("/treatments", services.map(({ slug, name }) => ({ name, path: `/treatments/${slug}` })));
const graph = [pageNode("CollectionPage", "/treatments", title, description, { mainEntity: { "@id": list["@id"] } }), list, crumbs(["Treatments", "/treatments"])];

export default function TreatmentsPage() {
  return (
    <>
      <JsonLd graph={graph} />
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
