"use client";

import { useEffect, useRef } from "react";
import { capsuleChain, neckReach } from "@/lib/capsules";
import { prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";

interface Props {
  steps: readonly { title: string; text: string }[];
  /** Colour that fills the chain as the reader moves through the steps. */
  accent: string;
}

/**
 * Three steps in the three cells of the logo. Colour passes from one cell to the
 * next as you scroll: across on wide screens, down the margin on narrow ones.
 */
export function StepChain({ steps, accent }: Props) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const list = box.querySelector("ol")!;
    const items = [...list.children] as HTMLElement[];
    const drawings = [...box.querySelectorAll("svg")];
    const echoes = [...box.querySelectorAll<HTMLElement>("[data-echo]")];

    const layout = () => {
      const width = box.clientWidth;
      if (!width) return;
      const row = width >= 820;
      box.dataset.axis = row ? "row" : "column";
      let chain;
      if (row) {
        const R = Math.min(74, Math.max(44, width * 0.048));
        const neck = Math.max(1.8, R * 0.075);
        const fillet = R * 0.16;
        const free = width - 2 - 2 * R - (items.length - 1) * neckReach(R, neck, fillet);
        chain = capsuleChain({ spans: items.map(() => free / items.length), radius: R, neck, fillet, inset: 1 });
        box.style.setProperty("--cell", `${chain.height}px`);
        items.forEach((item, i) => {
          item.style.left = `${chain!.cells[i].start}px`;
          item.style.width = `${chain!.cells[i].length}px`;
          echoes[i].style.left = `${chain!.cells[i].start}px`;
          echoes[i].style.width = `${chain!.cells[i].length}px`;
        });
        list.style.height = `${Math.max(...items.map((item) => item.offsetHeight))}px`;
      } else {
        list.style.height = "";
        items.forEach((item) => {
          item.style.left = item.style.width = "";
        });
        const R = 8;
        const reach = neckReach(R, 1.3, 2.4);
        const tops = items.map((item) => item.offsetTop);
        const spans = tops.map((top, i) => (i < tops.length - 1 ? tops[i + 1] - top - reach : items[i].offsetHeight - 2 * R - 2));
        chain = capsuleChain({ spans, radius: R, neck: 1.3, fillet: 2.4, vertical: true, inset: 1 });
      }
      for (const svg of drawings) {
        svg.setAttribute("viewBox", `0 0 ${chain.width} ${chain.height}`);
        svg.style.width = `${chain.width}px`;
        svg.style.height = `${chain.height}px`;
        svg.firstElementChild!.setAttribute("d", chain.d);
      }
      box.setAttribute("data-drawn", "");
    };

    const observer = new ResizeObserver(layout);
    observer.observe(box);
    layout();

    if (prefersReducedMotion()) {
      box.style.setProperty("--p", "1");
      return () => observer.disconnect();
    }
    const trigger = ScrollTrigger.create({
      trigger: box,
      start: "top 82%",
      end: () => (box.dataset.axis === "row" ? "top 34%" : "bottom 62%"),
      scrub: 0.5,
      onUpdate: (self) => box.style.setProperty("--p", self.progress.toFixed(4)),
    });
    return () => {
      observer.disconnect();
      trigger.kill();
    };
  }, []);

  return (
    <div ref={host} className="steps" style={{ "--accent": accent }}>
      <svg className="steps-line" fill="none" aria-hidden>
        <path stroke="currentColor" strokeOpacity={0.42} strokeWidth={1.3} />
      </svg>
      <ol>
        {steps.map((step) => (
          <li key={step.title}>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
      <div className="steps-fill" aria-hidden>
        <svg>
          <path fill="var(--accent)" />
        </svg>
        {steps.map((step) => (
          <span key={step.title} data-echo>
            {step.title}
          </span>
        ))}
      </div>
    </div>
  );
}
