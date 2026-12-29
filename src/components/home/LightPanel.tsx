"use client";

import { useImperativeHandle, useRef, type Ref } from "react";

export interface LightReading {
  light: number;
  texture: number;
  redness: number;
}

export interface LightPanelHandle {
  show(reading: LightReading): void;
}

const ROWS = [
  { key: "light", label: "Light" },
  { key: "texture", label: "Texture" },
  { key: "redness", label: "Redness" },
] as const;

/** Meter list fed straight from the photograph's pixels. Written to the DOM, not to React state. */
export function LightPanel({ ref, className = "" }: { ref?: Ref<LightPanelHandle>; className?: string }) {
  const root = useRef<HTMLDListElement>(null);
  useImperativeHandle(ref, () => ({
    show(reading) {
      const rows = root.current?.children;
      if (!rows) return;
      ROWS.forEach(({ key }, i) => {
        const value = Math.round(reading[key]);
        const row = rows[i] as HTMLElement;
        row.style.setProperty("--v", String(value / 100));
        row.lastElementChild!.textContent = String(value);
      });
    },
  }));
  return (
    <figure className={`light-panel ${className}`} aria-label="A live reading of light, texture and redness where the light falls on the photograph">
      <figcaption className="mb-3 flex items-baseline justify-between gap-4">
        <span className="text-[1.02rem] font-[450]">Under your light</span>
        <span className="light-scale text-[0.82rem] text-white/70">0 to 100</span>
        <span className="light-short text-[0.82rem] text-white/70">Not a diagnosis</span>
      </figcaption>
      <dl ref={root} className="grid gap-2" aria-hidden>
        {ROWS.map(({ key, label }) => (
          <div key={key} className={`meter meter-${key}`}>
            <dt>{label}</dt>
            <dd className="meter-track">
              <span className="meter-fill" />
            </dd>
            <dd className="meter-value">0</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[0.82rem] leading-snug text-white/70">
        Read from this photograph as you move. <span className="whitespace-nowrap">Not a diagnosis.</span>
      </p>
    </figure>
  );
}
