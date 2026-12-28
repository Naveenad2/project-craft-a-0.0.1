"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { scrollToTarget } from "@/components/layout/SmoothScroll";
import { Arrow, Button } from "@/components/ui/Button";
import { stations } from "@/content/depths";
import { findService } from "@/content/treatments";
import { clamp, smooth } from "@/gl/core/math";
import { mountScene, supportsWebGL2 } from "@/gl/core/stage";
import type { SkinBlockController, Wavelength } from "@/gl/skinblock/scene";
import { attachTurntable } from "@/gl/skinblock/turntable";
import { isCompact, prefersReducedMotion } from "@/lib/gsap";
import { EDGE, tissueEdge } from "@/lib/tissue";

/** Ground colour by depth: daylight at the surface, the clinic's teal and blue on the way down. */
const GROUND: readonly (readonly [number, readonly [number, number, number]])[] = [
  [0, [231, 231, 234]],
  [0.13, [212, 212, 216]],
  [0.27, [88, 146, 150]],
  [0.4, [40, 112, 122]],
  [0.56, [8, 88, 140]],
  [0.74, [6, 58, 102]],
  [0.9, [0, 36, 64]],
  [1, [0, 36, 64]],
];

function ground(p: number) {
  let i = 0;
  while (i < GROUND.length - 2 && p > GROUND[i + 1][0]) i++;
  const [a, from] = GROUND[i];
  const [b, to] = GROUND[i + 1];
  const t = smooth(a, b, p);
  return `rgb(${from.map((v, k) => Math.round(v + (to[k] - v) * t)).join(" ")})`;
}

const WAVELENGTHS: readonly Wavelength[] = [810, 940, 1060];
const PANELS = [
  { id: "intro", from: -1, to: 0.095 },
  ...stations.map((s) => ({ id: s.id as string, from: s.at - 0.075, to: s.at + 0.075 })),
  { id: "outro", from: 0.965, to: 2 },
];
const LAST = PANELS.length - 1;

export function Descent() {
  const track = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const scene = useRef<SkinBlockController | null>(null);
  const [current, setCurrent] = useState(0);
  const [wavelength, setWavelength] = useState<Wavelength>(940);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const section = track.current;
    const stage = host.current;
    const frame = view.current;
    if (!section || !stage || !frame) return;
    let queued = 0;
    const panels = [...frame.querySelectorAll<HTMLElement>("[data-panel]")];

    const apply = () => {
      queued = 0;
      const box = section.getBoundingClientRect();
      const p = clamp(-box.top / Math.max(1, box.height - window.innerHeight));
      scene.current?.setProgress(p);
      frame.style.backgroundColor = ground(p);
      frame.style.setProperty("--veil", Math.min(smooth(0.09, 0.17, p), 1 - smooth(0.94, 0.985, p)).toFixed(3));
      section.dataset.tone = p < 0.235 ? "light" : "dark";
      marker.current?.style.setProperty("--p", String(p));
      let index = 0;
      PANELS.forEach((panel, i) => {
        const fade = 0.03;
        const shown = Math.min(i === 0 ? 1 : smooth(panel.from - fade, panel.from + 0.008, p), i === LAST ? 1 : 1 - smooth(panel.to - 0.008, panel.to + fade, p));
        const node = panels[i];
        node.style.opacity = shown.toFixed(3);
        node.style.visibility = shown > 0.01 ? "visible" : "hidden";
        node.style.transform = `translate3d(0, ${((p < (panel.from + panel.to) / 2 ? 1 : -1) * (1 - shown) * 26).toFixed(1)}px, 0)`;
        if (p >= panel.from - 0.015) index = i;
      });
      setCurrent(index);
    };
    const queue = () => {
      if (!queued) queued = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);

    let destroy = () => {};
    if (supportsWebGL2()) {
      const mounted = mountScene(stage, "skinblock", {
        maxPixels: isCompact() ? 1.4 : 2.2,
        bootMargin: "520% 0px",
        options: () => ({ reducedMotion: prefersReducedMotion(), compact: isCompact() }),
        onReady: () => setLive(true),
        onError: () => setLive(false),
      });
      scene.current = mounted.controller;
      destroy = mounted.destroy;
      apply();
    }

    const detach = attachTurntable(stage, () => scene.current);
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      detach();
      scene.current = null;
      destroy();
      setLive(false);
    };
  }, []);

  const goTo = (at: number) => {
    const section = track.current;
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    scrollToTarget(top + at * (section.offsetHeight - window.innerHeight));
  };
  const tune = (nm: Wavelength) => {
    setWavelength(nm);
    scene.current?.setWavelength(nm);
  };

  return (
    <section ref={track} id="depth" data-tone="light" className="descent" aria-label="Where each treatment works in the skin">
      <div className="look-edge" aria-hidden>
        <svg viewBox={`0 0 ${EDGE.width} ${EDGE.height}`} preserveAspectRatio="none" fill="var(--color-mist)">
          <path d={tissueEdge("surface")} />
        </svg>
      </div>
      <div ref={view} className="descent-view" data-dark={current >= 2 || undefined} data-panel-id={PANELS[current].id}>
        <div ref={host} className="descent-stage" data-live={live || undefined}>
          {["intro", ...stations.map((s) => s.id), "outro"].map((id, i) => (
            <Image
              key={id}
              src={`/images/depth/${id}.webp`}
              alt=""
              width={1200}
              height={900}
              sizes="(max-width: 820px) 100vw, 62vw"
              className="descent-still"
              data-on={(!live && current === i) || undefined}
            />
          ))}
        </div>

        <div className="descent-copy wrap">
          <div data-panel className="descent-panel">
            <h2 className="t-h2">
              Skin is measured in millimetres. <em className="turn">So are our treatments.</em>
            </h2>
            <p className="t-lead mt-6 max-w-[34ch]">Scroll down through the layers to see where each treatment does its work. Drag to turn the block.</p>
          </div>
          {stations.map((station) => (
            <div key={station.id} data-panel className="descent-panel" style={{ visibility: "hidden" }}>
              <p className="descent-depth">{station.depth}</p>
              <h3 className="t-h3 mt-3">{station.title}</h3>
              <p className="descent-text">{station.text}</p>
              {station.id === "follicle" && (
                <div className="mt-5 flex gap-2" role="group" aria-label="Laser wavelength">
                  {WAVELENGTHS.map((nm) => (
                    <button key={nm} type="button" onClick={() => tune(nm)} aria-pressed={wavelength === nm} className="chip aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-ink">
                      {nm} nm
                    </button>
                  ))}
                </div>
              )}
              <ul className="descent-links">
                {station.services.map((slug) => (
                  <li key={slug}>
                    <Link href={`/treatments/${slug}`} prefetch className="group inline-flex min-h-11 items-center gap-2.5 whitespace-nowrap">
                      <span className="link">{findService(slug)!.name}</span>
                      <Arrow className="transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div data-panel className="descent-panel" style={{ visibility: "hidden" }}>
            <h2 className="t-h2">
              The right depth is the right treatment. <em className="turn">Finding it is our job.</em>
            </h2>
            <div className="mt-8">
              <Button href="/#skin-map">Start with the skin map</Button>
            </div>
          </div>
        </div>

        <nav aria-label="Depth" className="gauge">
          <span ref={marker} className="gauge-marker" aria-hidden />
          {stations.map((station, i) => (
            <button key={station.id} type="button" onClick={() => goTo(station.at)} aria-current={current === i + 1 ? "step" : undefined} style={{ top: `${station.at * 100}%` }}>
              <span>{station.gauge}</span>
            </button>
          ))}
        </nav>
        <p className="descent-note wrap">An illustration. Layers are drawn thicker than life so you can tell them apart.</p>
      </div>
    </section>
  );
}
