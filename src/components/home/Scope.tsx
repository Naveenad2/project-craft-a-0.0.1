"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/gsap";
import { onTilt } from "@/lib/tilt";

const SUBJECTS = [
  {
    id: "skin",
    label: "Skin",
    alt: "Brown skin under strong magnification",
    surface: "Surface light shows texture: shine, pores and fine lines.",
    polar: "Polarised light takes the glare away, so colour beneath the surface is easier to see.",
  },
  {
    id: "hair",
    label: "Hair",
    alt: "Dark and fair hairs growing from skin, under strong magnification",
    surface: "We look at each hair, the opening it grows from and the skin between.",
    polar: "Without the glare the openings stand out. Thin hairs among thick ones can be a sign of pattern hair loss.",
  },
] as const;
const LIGHTS = [
  { id: "surface", label: "Surface light" },
  { id: "polar", label: "Polarised light" },
] as const;

/** How far the picture can travel under the glass, as a share of the glass. The picture is 1.9 times as wide. */
const RANGE = 0.44;
const SIZES = "(orientation: portrait) 150vw, 72vw";
/** Two sets of twelve lights share one ring. Positions follow the rendered ring. */
const LAMPS = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2;
  return { x: (50 + Math.cos(angle) * 42.54).toFixed(2), y: (50 + Math.sin(angle) * 42.54).toFixed(2), set: i % 2 ? "polar" : "surface" };
});

/** What a dermatologist sees: the glass follows the hand, and the light can be switched. */
export function Scope({ children }: { children: ReactNode }) {
  const [subject, setSubject] = useState<(typeof SUBJECTS)[number]["id"]>("skin");
  const [light, setLight] = useState<(typeof LIGHTS)[number]["id"]>("surface");
  /** The second pair of pictures is fetched once someone has arrived, so it never competes with the scroll. */
  const [arrived, setArrived] = useState(false);
  const glass = useRef<HTMLDivElement>(null);
  const slide = useRef<HTMLDivElement>(null);
  /** Where the hand has moved the picture to, in shares of the glass. */
  const hand = useRef({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; from: { x: number; y: number } } | null>(null);
  const wake = useRef<() => void>(() => undefined);

  useEffect(() => {
    const lens = glass.current;
    const picture = slide.current;
    if (!lens || !picture) return;
    const still = prefersReducedMotion();
    const at = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;
    let near = false;
    let tilt = { x: 0, y: 0 };
    let level: (() => void) | undefined;
    let staying: ReturnType<typeof setTimeout> | undefined;

    const step = (now: number) => {
      const box = lens.getBoundingClientRect();
      // It drifts across the skin as the page moves, and goes where the hand takes it. The skin lies under the glass, so tilted it slides the other way.
      const drift = still ? 0 : ((box.top + box.height / 2) / window.innerHeight - 0.5) * 0.4;
      const clamp = (v: number) => Math.max(-RANGE, Math.min(RANGE, v));
      const goal = { x: clamp(hand.current.x + drift * 0.35 - tilt.x * 0.2), y: clamp(hand.current.y + drift - tilt.y * 0.16) };
      const ease = still ? 1 : 1 - Math.exp(-Math.min(0.05, (now - last) / 1000) * 9);
      last = now;
      at.x += (goal.x - at.x) * ease;
      at.y += (goal.y - at.y) * ease;
      picture.style.transform = `translate3d(${(at.x * box.width).toFixed(2)}px, ${(at.y * box.height).toFixed(2)}px, 0)`;
      frame = Math.abs(goal.x - at.x) + Math.abs(goal.y - at.y) > 0.0006 ? requestAnimationFrame(step) : 0;
    };
    const start = () => {
      if (frame || !near) return;
      last = performance.now() - 16;
      frame = requestAnimationFrame(step);
    };
    wake.current = start;
    const watch = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      start();
      level?.();
      level = near
        ? onTilt((x, y) => {
            tilt = { x, y };
            start();
          })
        : undefined;
      clearTimeout(staying);
      if (near) staying = setTimeout(() => setArrived(true), 900);
    });
    watch.observe(lens);
    window.addEventListener("scroll", start, { passive: true });
    window.addEventListener("resize", start);
    return () => {
      watch.disconnect();
      level?.();
      clearTimeout(staying);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", start);
      window.removeEventListener("resize", start);
    };
  }, []);

  const onDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse") return;
    drag.current = { x: event.clientX, y: event.clientY, from: { ...hand.current } };
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const start = drag.current;
    if (start) {
      const to = (from: number, by: number, size: number) => Math.max(-RANGE, Math.min(RANGE, from + by / size));
      hand.current = { x: to(start.from.x, event.clientX - start.x, box.width), y: to(start.from.y, event.clientY - start.y, box.height) };
    } else if (event.pointerType === "mouse") {
      hand.current = { x: (0.5 - (event.clientX - box.left) / box.width) * 2 * RANGE, y: (0.5 - (event.clientY - box.top) / box.height) * 2 * RANGE };
    }
    wake.current();
  };
  const onUp = () => {
    drag.current = null;
  };

  const shown = SUBJECTS.find((item) => item.id === subject)!;
  const chip = "chip aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-ink";
  return (
    <>
      <div className="first-copy">
        {children}
        <div className="scope-controls">
          <div role="group" aria-label="What to look at" className="flex flex-wrap gap-2">
            {SUBJECTS.map((item) => (
              <button key={item.id} type="button" className={chip} aria-pressed={subject === item.id} onClick={() => setSubject(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Kind of light" className="flex flex-wrap gap-2">
            {LIGHTS.map((item) => (
              <button key={item.id} type="button" className={chip} aria-pressed={light === item.id} onClick={() => setLight(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <p className="scope-says" aria-live="polite">
          {shown[light]}
        </p>
        <p className="t-small scope-hint">Move across the glass to look around. An illustration made from stock photographs.</p>
      </div>
      <div className="scope" data-light={light}>
        <div ref={glass} className="scope-glass" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onUp}>
          <div ref={slide} className="scope-slide">
            {SUBJECTS.filter((item) => arrived || item.id === subject).map((item) =>
              LIGHTS.map(({ id }) => {
                const on = item.id === subject && id === light;
                return (
                  // eslint-disable-next-line @next/next/no-img-element -- encoded ahead of time, like the other full-size photographs
                  <img
                    key={`${item.id}-${id}`}
                    src={`/images/visit/${item.id}-${id}-1100.avif`}
                    srcSet={`/images/visit/${item.id}-${id}-1100.avif 1100w, /images/visit/${item.id}-${id}-1700.avif 1700w`}
                    sizes={SIZES}
                    alt={on ? item.alt : ""}
                    width={1700}
                    height={1700}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    data-on={on || undefined}
                    // The plain view stays underneath, so switching the light never shows a gap.
                    data-under={(item.id === subject && id === "surface") || undefined}
                  />
                );
              }),
            )}
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
        <img className="scope-ring" src="/images/visit/ring-960.webp" srcSet="/images/visit/ring-960.webp 960w, /images/visit/ring-1600.webp 1600w" sizes="(orientation: portrait) 88vw, 44vw" alt="" width={1600} height={1600} loading="lazy" decoding="async" draggable={false} />
        <svg className="scope-lamps" viewBox="0 0 100 100" aria-hidden>
          <defs>
            <radialGradient id="scope-lamp">
              <stop offset="0" stopColor="#fff" />
              <stop offset="0.26" stopColor="#fffdf4" />
              <stop offset="0.36" stopColor="#fff3d6" stopOpacity="0.5" />
              <stop offset="1" stopColor="#ffe9bd" stopOpacity="0" />
            </radialGradient>
          </defs>
          {LIGHTS.map(({ id }) => (
            <g key={id} data-set={id}>
              {LAMPS.filter((lamp) => lamp.set === id).map((lamp) => (
                <circle key={lamp.x + lamp.y} cx={lamp.x} cy={lamp.y} r="1.5" fill="url(#scope-lamp)" />
              ))}
            </g>
          ))}
        </svg>
      </div>
    </>
  );
}
