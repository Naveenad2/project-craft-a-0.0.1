"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Look } from "@/components/photo/Look";
import { Heading } from "@/components/ui/Heading";
import { layers, stations } from "@/content/depths";
import { fullPhotos } from "@/content/full-photos";
import { services, type Area, type Layer } from "@/content/treatments";
import { PhotoCards } from "./PhotoCards";

const FILTERS = ["Everything", "Skin", "Hair", "Body"] as const;
type Filter = "Everything" | Area;

/** Where each leader line leaves the block, and where its label starts, in percent of the figure. */
const LEADERS = [
  [91, 18.8, 2.4],
  [96.4, 23, 20.4],
  [95.6, 40, 38.4],
  [95.2, 60.4, 56.4],
  [94.4, 72.6, 80.4],
] as const;

/** What each layer looks like from the outside. */
const VIEWS: Record<Layer, keyof typeof fullPhotos> = { surface: "folds", epidermis: "freckles", dermis: "contour", follicle: "strands", deep: "brow" };

const bands = stations.map((station) => ({ ...station, items: services.filter((item) => item.layer === station.id) }));

/** Every treatment, placed at the depth where it works: first as a labelled figure, then layer by layer. */
export function DepthIndex() {
  const [filter, setFilter] = useState<Filter>("Everything");
  const matches = (areas: readonly Area[]) => filter === "Everything" || areas.includes(filter);
  const count = services.filter((item) => matches(item.areas)).length;

  return (
    <>
      <Look
        photo={fullPhotos.raking}
        first
        className="depth-open"
        ground="var(--color-mist)"
        edge="surface"
        scrim="#1d0d12"
        copy={
          <>
            <h1 className="t-display">
              Every treatment, <em className="turn">from the surface down.</em>
            </h1>
            <p className="t-lead mt-6 max-w-[42ch]">Most skin and hair concerns start at one particular depth. The treatment that suits you is the one that reaches it.</p>
          </>
        }
      >
        <section data-tone="light" className="wrap depth-hero-grid">
          <div>
            <Heading turn="then follow it down.">Choose a concern,</Heading>
            <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Show treatments for">
              {FILTERS.map((name) => (
                <button key={name} type="button" onClick={() => setFilter(name)} aria-pressed={filter === name} className="chip hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">
                  {name}
                </button>
              ))}
            </div>
            <p className="sr" role="status">
              {count} treatments shown
            </p>
          </div>

          <div className="figure">
            <Image src="/images/depth/block.webp" alt="A block of skin in cross-section, from the surface through the epidermis and dermis to the fat beneath" width={700} height={656} sizes="(max-width: 860px) 88vw, 40vw" className="figure-block" />
            <svg className="figure-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              {LEADERS.map(([x, y, end]) => (
                <path key={y} d={`M${x * 0.62} ${y}L62 ${end}H65`} vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
            <ul className="figure-labels">
              {bands.map((band) => (
                <li key={band.id}>
                  {/* A filtered-out layer has to come back before the link can reach it. */}
                  <a href={`#${band.id}`} className="font-[520]" onClick={() => !band.items.some((item) => matches(item.areas)) && setFilter("Everything")}>
                    {band.gauge}
                  </a>
                  <ul>
                    {band.items.map((item) => (
                      <li key={item.slug} data-off={!matches(item.areas) || undefined}>
                        <Link href={`/treatments/${item.slug}`}>{item.name}</Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </Look>

      {bands.map((band) => {
        const items = band.items.filter((item) => matches(item.areas));
        if (!items.length) return null;
        const { ground, tone } = layers[band.id];
        return (
          <Look
            key={band.id}
            id={band.id}
            photo={fullPhotos[VIEWS[band.id]]}
            ground={ground}
            edge={band.id}
            scrim={band.id === "surface" ? "#2a120a" : ground}
            copy={
              <>
                <p className="band-depth">{band.depth}</p>
                <h2 className="t-h2 mt-5">{band.title}</h2>
              </>
            }
          >
            <div data-tone={tone} className="wrap band-grid" style={{ color: tone === "dark" ? "#fff" : "var(--color-ink)" }}>
              <p className="t-lead max-w-[34ch]">{band.about}</p>
              <PhotoCards items={items} className="band-cards" />
            </div>
          </Look>
        );
      })}
    </>
  );
}
