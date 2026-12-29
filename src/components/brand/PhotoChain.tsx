"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Photo } from "@/content/photos";
import { capsuleChain, neckReach } from "@/lib/capsules";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

export interface ChainCell {
  key: string;
  name: string;
  line: string;
  photo: Photo;
}

interface Props {
  cells: readonly [ChainCell, ChainCell, ChainCell];
  active: number;
  onChange(index: number): void;
  /** Set when the chain is visible as soon as the page opens. */
  eager?: boolean;
  className?: string;
}

/**
 * The logo, opened up. One capsule divides into three as it scrolls into view;
 * choosing a cell lets it grow while the necks keep all three connected.
 */
export function PhotoChain({ cells, active, onChange, eager, className = "" }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ select(index: number): void } | null>(null);

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const clip = box.querySelector<HTMLElement>("[data-clip]")!;
    const cells = [...box.querySelectorAll<HTMLElement>("[data-cell]")];
    const labels = [...box.querySelectorAll<HTMLElement>("[data-label]")];
    const still = prefersReducedMotion();
    const state = { split: still ? 1 : 0, w0: 1, w1: 0.08, w2: 0.08 };
    let width = 0;

    const draw = () => {
      if (!width) return;
      const vertical = width < 700;
      const R = vertical ? Math.min(118, width * 0.285) : width * 0.1175;
      const thin = Math.max(3, R * 0.05);
      const neck = R + (thin - R) * state.split;
      const fillet = R * 0.085;
      const reach = neckReach(R, neck, fillet);
      const free = vertical ? R * 1.3 : width - 2 * R - 2 * neckReach(R, thin, fillet);
      const weights = [state.w0, state.w1, state.w2];
      const sum = weights[0] + weights[1] + weights[2];
      const spans = weights.map((w) => (w / sum) * free);
      const chain = capsuleChain({ spans, radius: R, neck, fillet, vertical });
      const length = vertical ? chain.height : chain.width;
      // The box keeps its final size from the start, so nothing below it moves while the capsule divides.
      const full = vertical ? 2 * R + free + 2 * neckReach(R, thin, fillet) : width;
      const shift = (full - length) / 2;
      const across = 2 * R;
      box.style.height = `${vertical ? full : across}px`;
      clip.style.width = `${vertical ? across : chain.width}px`;
      clip.style.height = `${vertical ? length : across}px`;
      clip.style.transform = vertical ? `translateY(${shift}px)` : `translateX(${shift}px)`;
      clip.style.clipPath = `path("${chain.d}")`;
      const gap = Math.max(0, reach - 2 * R);
      const picture = free * 0.87 + 2 * R + 2 * gap;
      chain.cells.forEach((cell, i) => {
        const start = cell.start - (i ? gap / 2 : 0);
        const size = cell.length + (i ? gap / 2 : 0) + (i < 2 ? gap / 2 : 0);
        const style = cells[i].style;
        style.transform = vertical ? `translateY(${start}px)` : `translateX(${start}px)`;
        style.width = vertical ? "100%" : `${size}px`;
        style.height = vertical ? `${size}px` : "100%";
        style.setProperty("--full", vertical ? "100%" : `${picture}px`);
        style.setProperty("--at", vertical ? "0px" : `${(size - picture) / 2}px`);
        const label = labels[i].style;
        label.width = `${vertical ? width - across - 18 : cell.length}px`;
        label.transform = vertical ? `translate(${across + 18}px, calc(${shift + cell.start + cell.length / 2}px - 50%))` : `translateX(${shift + cell.start}px)`;
        label.opacity = String(Math.min(1, Math.max(0, state.split * 2.4 - 1.4)));
      });
      box.dataset.axis = vertical ? "column" : "row";
      box.setAttribute("data-live", "");
    };

    const context = gsap.context(() => {
      if (!still)
        gsap.to(state, {
          split: 1,
          ease: "power2.out",
          onUpdate: draw,
          scrollTrigger: { trigger: box, start: "top 92%", end: "top 34%", scrub: 0.6 },
        });
    });
    api.current = {
      select(index) {
        const goal = [0.08, 0.08, 0.08];
        goal[index] = 1;
        gsap.to(state, { w0: goal[0], w1: goal[1], w2: goal[2], duration: still ? 0 : 1.05, ease: "expo.out", overwrite: "auto", onUpdate: draw, onComplete: draw });
      },
    };
    const observer = new ResizeObserver(() => {
      width = box.clientWidth;
      draw();
    });
    observer.observe(box);
    return () => {
      observer.disconnect();
      context.revert();
      gsap.killTweensOf(state);
      api.current = null;
    };
  }, []);

  useEffect(() => api.current?.select(active), [active]);

  return (
    <div ref={host} className={`triad ${className}`}>
      <div data-clip className="triad-clip">
        {cells.map((cell, i) => (
          <button
            key={cell.key}
            type="button"
            data-cell
            className="triad-cell"
            aria-pressed={active === i}
            onClick={() => onChange(i)}
            // Only a hand on the mouse counts, not the page scrolling past a pointer at rest.
            onPointerMove={(e) => e.pointerType === "mouse" && (e.movementX || e.movementY) && onChange(i)}
            onFocus={() => onChange(i)}
          >
            <Image loading={eager ? "eager" : "lazy"} src={cell.photo.src} alt="" width={cell.photo.width} height={cell.photo.height} sizes="(max-width: 700px) 60vw, 46vw" style={{ objectPosition: cell.photo.focus }} />
            <span className="sr">
              {cell.name}: {cell.line}
            </span>
          </button>
        ))}
      </div>
      {cells.map((cell, i) => (
        <p key={cell.key} data-label className="triad-label" data-active={active === i || undefined} aria-hidden>
          <span className="triad-name">{cell.name}</span>
          <span className="triad-line">{cell.line}</span>
        </p>
      ))}
    </div>
  );
}
