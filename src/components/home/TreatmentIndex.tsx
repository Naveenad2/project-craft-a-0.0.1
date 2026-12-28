"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, ViewTransition, type MouseEvent } from "react";
import { Arrow } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { getPhoto } from "@/content/photos";
import { treatments } from "@/content/treatments";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { useMedia } from "@/lib/use-media";

const WIDE = "(hover: hover) and (min-width: 1024px)";
const COMPACT = `not all and ${WIDE}`;

/** On wide screens a photograph travels down the list with the pointer. On touch, each row carries its own. */
export function TreatmentIndex() {
  const list = useRef<HTMLUListElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const wide = useMedia(WIDE);
  const compact = useMedia(COMPACT);
  // The picture you click becomes the picture on the next page. It gets its name at the click and gives it up once the page is left.
  const [opened, setOpened] = useState<string>();
  useLayoutEffect(() => () => setOpened(undefined), []);
  const open = (event: MouseEvent, slug: string) => {
    if (wide && active !== null && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) setOpened(slug);
  };

  useEffect(() => {
    const area = list.current;
    const frame = lens.current;
    if (!area || !frame || !wide) return;
    const still = prefersReducedMotion();
    const settings = { duration: still ? 0 : 0.75, ease: "power3.out" };
    const x = gsap.quickTo(frame, "x", settings);
    const y = gsap.quickTo(frame, "y", settings);
    const lean = gsap.quickTo(frame, "rotation", { duration: still ? 0 : 1, ease: "power3.out" });
    let last = 0;
    const move = (event: PointerEvent) => {
      const box = area.getBoundingClientRect();
      x((event.clientX - box.left - box.width / 2) * 0.05);
      y(event.clientY - box.top);
      if (!still) lean(Math.max(-7, Math.min(7, (event.clientX - last) * 0.7)));
      last = event.clientX;
    };
    area.addEventListener("pointermove", move);
    return () => {
      area.removeEventListener("pointermove", move);
      gsap.killTweensOf(frame);
    };
  }, [wide]);

  return (
    <section data-tone="light" className="bg-mist pt-[var(--section)] pb-[var(--section)]">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
          <Heading turn="One conversation first.">
            Ten treatments.
          </Heading>
          <p className="t-lead max-w-[34ch]">You don’t need to know which one you want. Tell us what you’d like to change and we’ll work it out together.</p>
        </div>
        <ul ref={list} className="index" onPointerLeave={() => setActive(null)}>
          {treatments.map((item, i) => {
            const photo = getPhoto(item.photo);
            return (
              <li key={item.slug} onPointerEnter={() => setActive(i)}>
                <Link href={`/treatments/${item.slug}`} prefetch className="index-row" onFocus={() => setActive(null)} onClick={(event) => open(event, item.slug)}>
                  <ViewTransition name={compact ? `photo-${item.slug}` : undefined} share="morph" default="none">
                    <span className="index-thumb">
                      <Image src={photo.src} alt="" fill sizes="(max-width: 1023px) 34vw, 1px" style={{ objectPosition: photo.focus }} className="object-cover" />
                    </span>
                  </ViewTransition>
                  <span className="index-name">{item.name}</span>
                  <span className="index-line">{item.line}</span>
                  <Arrow className="index-arrow" />
                </Link>
              </li>
            );
          })}
          <li className="contents" aria-hidden>
            <ViewTransition name={opened && `photo-${opened}`} share="morph" default="none">
              <div ref={lens} className="index-lens" data-on={active !== null || undefined}>
              {treatments.map((item, i) => {
                const photo = getPhoto(item.photo);
                return <Image key={item.slug} src={photo.src} alt="" fill sizes="340px" data-on={active === i || undefined} style={{ objectPosition: photo.focus }} className="object-cover" />;
                })}
              </div>
            </ViewTransition>
          </li>
        </ul>
      </div>
    </section>
  );
}
