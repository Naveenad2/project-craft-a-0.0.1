"use client";

import Link from "next/link";
import { useState } from "react";
import { PhotoChain } from "@/components/brand/PhotoChain";
import { Heading } from "@/components/ui/Heading";
import { photos } from "@/content/photos";
import { findService } from "@/content/treatments";

const CELLS = [
  {
    key: "skin",
    name: "Skin",
    line: "Acne, scars, pigmentation and signs of ageing",
    photo: photos.skin,
    services: ["hydrafacial", "chemical-peel", "laser-skin-toning", "co2-laser-microneedling-rf", "mesotherapy", "botox", "dermal-fillers"],
  },
  { key: "hair", name: "Hair", line: "Hair fall, thinning and scalp concerns", photo: photos.hair, services: ["hair-and-scalp-assessment", "prp"] },
  { key: "body", name: "Body", line: "Unwanted hair, stretch marks, warts and skin tags", photo: photos.body, services: ["laser-hair-reduction", "co2-laser-microneedling-rf", "electrosurgery"] },
] as const;

export function Triad() {
  const [active, setActive] = useState(0);
  return (
    <section data-tone="light" className="relative bg-mist pt-[var(--section)] pb-[var(--section)]">
      <div className="wrap">
        <Heading className="max-w-[15ch]" turn="Three things that rarely act alone.">
          Skin, hair and body.
        </Heading>
        <PhotoChain cells={CELLS} active={active} onChange={setActive} className="mt-[clamp(3rem,6vw,6rem)]" />
        <div className="mt-[clamp(2.5rem,4vw,4rem)] grid gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
          <p className="t-lead max-w-[34ch]">
            A change in one often starts in another. We bring dermatology, trichology and laser care together, so you see one team and get one plan.
          </p>
          {/* All three lists share one space, so the page keeps its length whichever is showing. */}
          <div className="grid" aria-live="polite">
            {CELLS.map((cell, i) => (
              <ul key={cell.key} data-on={active === i || undefined} className="triad-list" aria-label={`Treatments for ${cell.name.toLowerCase()}`}>
                {cell.services.map((slug, k) => (
                  <li key={slug} style={{ animationDelay: `${k * 45}ms` }}>
                    <Link href={`/treatments/${slug}`} prefetch className="chip hover:border-ink hover:bg-ink hover:text-white">
                      {findService(slug)!.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
