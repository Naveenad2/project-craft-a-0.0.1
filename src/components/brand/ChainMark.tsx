"use client";

import { useEffect, useId, useRef } from "react";
import { capsuleChain, neckReach } from "@/lib/capsules";
import { prefersReducedMotion } from "@/lib/gsap";

const WORDS = ["CRAFT", "AESTHETIC", "LABS"];
const WEIGHTS = [62, 112, 48];

/** The outline at one width, and the size of the words in it. */
function shape(width: number, weights: readonly number[]) {
  // Thicker for its length on a phone, where the words would otherwise be small.
  const R = Math.max(width * 0.0565, Math.min(width * 0.07, 31));
  const neck = Math.max(1.6, R * 0.075);
  const fillet = R * 0.16;
  const free = width - 2 - 2 * R - 2 * neckReach(R, neck, fillet);
  const total = weights.reduce((a, b) => a + b, 0);
  const chain = capsuleChain({ spans: weights.map((w) => (w / total) * free), radius: R, neck, fillet, inset: 1 });
  return { ...chain, size: R * 0.82 };
}

/** What the server sends: a phone's width, scaled to fit, so the mark is whole before any script runs. */
const FIRST = 350;
const first = shape(FIRST, WEIGHTS);

/**
 * The mark at the full width of its container. The cell nearest the pointer
 * grows, its neighbours give way, and light follows the pointer along the outline.
 */
export function ChainMark({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const id = useId();

  useEffect(() => {
    const box = host.current;
    const root = svg.current;
    if (!box || !root) return;
    const [base, lit] = root.querySelectorAll("path");
    const labels = root.querySelectorAll("text");
    const light = root.querySelector("radialGradient")!;
    const still = prefersReducedMotion();
    const weights = [...WEIGHTS];
    let goal = [...WEIGHTS];
    const glow = { x: 0.5, y: 0.5, a: 0, gx: 0.5, gy: 0.5, ga: 0 };
    let width = 0;
    let frame = 0;

    const draw = () => {
      if (!width) return;
      const chain = shape(width, weights);
      root.setAttribute("viewBox", `0 0 ${width} ${chain.height}`);
      root.style.height = `${chain.height}px`;
      base.setAttribute("d", chain.d);
      lit.setAttribute("d", chain.d);
      labels.forEach((label, i) => {
        label.setAttribute("x", String(chain.cells[i].start + chain.cells[i].length / 2));
        label.setAttribute("y", String(chain.height / 2));
        label.style.fontSize = `${chain.size}px`;
      });
      light.setAttribute("cx", String(glow.x * width));
      light.setAttribute("cy", String(glow.y * chain.height));
      light.setAttribute("r", String(width * 0.24));
      lit.style.opacity = String(glow.a);
    };

    const step = () => {
      let moving = Math.abs(glow.ga - glow.a) + Math.abs(glow.gx - glow.x) + Math.abs(glow.gy - glow.y) > 0.002;
      weights.forEach((w, i) => {
        weights[i] = w + (goal[i] - w) * 0.1;
        if (Math.abs(goal[i] - weights[i]) > 0.05) moving = true;
      });
      glow.x += (glow.gx - glow.x) * 0.14;
      glow.y += (glow.gy - glow.y) * 0.14;
      glow.a += (glow.ga - glow.a) * 0.1;
      draw();
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    const onMove = (event: PointerEvent) => {
      if (still || event.pointerType === "touch") return;
      const rect = root.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      glow.gx = x;
      glow.gy = (event.clientY - rect.top) / rect.height;
      glow.ga = 1;
      const near = x < 0.31 ? 0 : x < 0.73 ? 1 : 2;
      goal = WEIGHTS.map((w, i) => (i === near ? w * 1.32 : w * 0.8));
      wake();
    };
    const onLeave = () => {
      goal = [...WEIGHTS];
      glow.ga = 0;
      wake();
    };
    const observer = new ResizeObserver(() => {
      width = box.clientWidth;
      draw();
    });
    observer.observe(box);
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={host} className={className}>
      <svg ref={svg} viewBox={`0 0 ${FIRST} ${first.height}`} className="block w-full overflow-visible" fill="none" role="img" aria-label="Craft Aesthetic Labs">
        <defs>
          <radialGradient id={`${id}-light`} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#F4CD90" />
            <stop offset="1" stopColor="#F4CD90" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d={first.d} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.8} vectorEffect="non-scaling-stroke" />
        <path stroke={`url(#${id}-light)`} strokeWidth={2.4} opacity={0} />
        {WORDS.map((word, i) => (
          <text
            key={word}
            x={first.cells[i].start + first.cells[i].length / 2}
            y={first.height / 2}
            fill="currentColor"
            textAnchor="middle"
            dominantBaseline="central"
            style={{ fontFamily: "var(--font-sans)", fontSize: `${first.size}px`, fontWeight: 280, letterSpacing: "0.045em" }}
          >
            {word}
          </text>
        ))}
      </svg>
    </div>
  );
}
