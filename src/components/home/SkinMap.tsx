"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Arrow, Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { findService } from "@/content/treatments";
import { zones, type Zone } from "@/content/zones";
import { mountScene, supportsWebGL2 } from "@/gl/core/stage";
import type { SkinMapController } from "@/gl/skinmap/scene";
import { isCompact, prefersReducedMotion } from "@/lib/gsap";
import { whatsappLink } from "@/lib/whatsapp";

const views = zones.map(({ id, anchor, radius, yaw, pitch, distance }) => ({ id, anchor, radius, yaw, pitch, distance }));

export function SkinMap() {
  const [zone, setZone] = useState<Zone | null>(null);
  const [concern, setConcern] = useState(0);
  const [live, setLive] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const pins = useRef<HTMLDivElement>(null);
  const scene = useRef<SkinMapController | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const chosen = useRef<string | null>(null);

  useEffect(() => {
    const stage = host.current;
    const layer = pins.current;
    if (!stage || !layer || !supportsWebGL2()) return;
    const buttons = [...layer.children] as HTMLElement[];
    const { controller, destroy } = mountScene(stage, "skinmap", {
      maxPixels: isCompact() ? 1.4 : 2.2,
      bootMargin: "350% 0px",
      options: () => ({ zones: views, reducedMotion: prefersReducedMotion(), compact: isCompact() }),
      onEvent(points) {
        points.forEach((point, i) => {
          const { style } = buttons[i];
          style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`;
          style.opacity = point.facing.toFixed(2);
          style.pointerEvents = point.facing > 0.35 ? "auto" : "none";
        });
      },
      onReady: () => setLive(true),
      onError: () => setLive(false),
    });
    scene.current = controller;
    controller.setZone(chosen.current);

    let drag: { id: number; x: number; y: number } | null = null;
    const down = (event: PointerEvent) => {
      if ((event.target as Element).closest("button")) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      stage.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      const box = stage.getBoundingClientRect();
      if (event.pointerType !== "touch") scene.current?.setPointer(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
      if (!drag || drag.id !== event.pointerId) return;
      scene.current?.drag(-(event.clientX - drag.x), event.pointerType === "touch" ? 0 : event.clientY - drag.y);
      drag.x = event.clientX;
      drag.y = event.clientY;
    };
    const up = () => {
      drag = null;
    };
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    return () => {
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerup", up);
      stage.removeEventListener("pointercancel", up);
      scene.current = null;
      destroy();
      setLive(false);
    };
  }, []);

  const choose = (next: Zone | null, reveal = false) => {
    chosen.current = next?.id ?? null;
    setZone(next);
    setConcern(0);
    scene.current?.setZone(next?.id ?? null);
    if (next && reveal && window.matchMedia("(max-width: 1180px)").matches)
      requestAnimationFrame(() => result.current?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" }));
  };

  const picked = zone?.concerns[concern];
  const message = zone && picked ? `Hello Craft Aesthetic Labs, I used the skin map on your website. Area: ${zone.label}. Concern: ${picked.label}. I would like to book a consultation.` : "";

  return (
    <section id="skin-map" tabIndex={-1} data-tone="dark" className="skin-map" aria-labelledby="skin-map-title">
      <div className="wrap skin-map-grid">
        <div className="skin-map-intro">
          <Heading id="skin-map-title" turn="We’ll show you where to start.">
            Point to what bothers you.
          </Heading>
          <p className="t-lead mt-6 max-w-[36ch] text-white/80">Choose an area on the face, or pick one from the list. Drag to turn the head.</p>
          <ul className="zone-list" aria-label="Areas">
            {zones.map((item) => (
              <li key={item.id}>
                <button type="button" aria-pressed={zone?.id === item.id} onClick={() => choose(zone?.id === item.id ? null : item, true)} className="chip hover:border-white aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-ink">
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div ref={host} className="skin-map-stage" data-live={live || undefined}>
          <Image src="/images/hero/skin-map.webp" alt="" width={880} height={1056} sizes="(max-width: 1023px) 90vw, 44vw" className="skin-map-still" />
          <div ref={pins} className="skin-map-pins" hidden={!live}>
            {zones.map((item) => (
              <button key={item.id} type="button" tabIndex={-1} aria-hidden data-on={zone?.id === item.id || undefined} onClick={() => choose(zone?.id === item.id ? null : item, true)} className="pin">
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div ref={result} className="skin-map-result" data-empty={!zone || undefined} aria-live="polite">
          {zone && picked ? (
            <div key={zone.id} className="pop">
              <h3 className="t-h3">{zone.label}</h3>
              <div className="mt-5 grid gap-px" role="group" aria-label={`Concerns: ${zone.label}`}>
                {zone.concerns.map((item, i) => (
                  <button key={item.label} type="button" aria-pressed={concern === i} onClick={() => setConcern(i)} className="concern">
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="mt-6 text-white/85">{picked.note}</p>
              <p className="mt-6 text-white/65">{picked.start.length > 1 ? "Good places to start" : "A good place to start"}</p>
              <ul className="mt-2 grid justify-items-start gap-1">
                {picked.start.map((slug) => (
                  <li key={slug}>
                    <Link href={`/treatments/${slug}`} prefetch className="group inline-flex min-h-10 items-center gap-2.5 text-[1.1rem]">
                      <span className="link">{findService(slug)!.name}</span>
                      <Arrow className="transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <Button href={whatsappLink(message)}>Send this on WhatsApp</Button>
              </div>
            </div>
          ) : null}
          <p className="t-small mt-8 max-w-[36ch] text-white/70">This is a guide, not a diagnosis. A dermatologist confirms the cause before any treatment.</p>
        </div>
      </div>
    </section>
  );
}
