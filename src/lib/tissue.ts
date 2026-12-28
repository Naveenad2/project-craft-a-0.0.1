import type { Layer } from "@/content/treatments";
import { mulberry32 } from "@/gl/core/math";

export const EDGE = { width: 2880, height: 64 };

/**
 * The line where one layer of skin meets the next, drawn the way it looks in section:
 * fine relief on the surface, finger-like papillae above the dermis, lobules of fat below it.
 */
const SHAPES: Record<Layer, { seed: number; kind: "domes" | "waves"; width: [number, number]; rise: [number, number]; shoulder?: number }> = {
  surface: { seed: 3, kind: "domes", width: [34, 84], rise: [5, 9], shoulder: 0.2 },
  epidermis: { seed: 8, kind: "waves", width: [90, 210], rise: [4, 22] },
  dermis: { seed: 21, kind: "domes", width: [66, 138], rise: [26, 52], shoulder: 0.13 },
  follicle: { seed: 5, kind: "waves", width: [230, 430], rise: [6, 40] },
  deep: { seed: 13, kind: "domes", width: [120, 240], rise: [26, 44], shoulder: 0.17 },
};

const n = (v: number) => Math.round(v * 10) / 10;

export function tissueEdge(layer: Layer) {
  const { seed, kind, width, rise, shoulder = 0.2 } = SHAPES[layer];
  const random = mulberry32(seed);
  const between = ([a, b]: [number, number]) => a + (b - a) * random();
  const base = EDGE.height;
  let x = 0;
  let y = kind === "waves" ? base - between(rise) : base - 3;
  let d = `M0 ${base + 1}V${n(y)}`;
  while (x < EDGE.width) {
    const w = between(width);
    if (kind === "waves") {
      const next = base - between(rise);
      d += `C${n(x + w / 2)} ${n(y)} ${n(x + w / 2)} ${n(next)} ${n(x + w)} ${n(next)}`;
      y = next;
    } else {
      const lift = between(rise) * 1.333;
      d += `c${n(w * shoulder)} ${n(-lift)} ${n(w * (1 - shoulder))} ${n(-lift)} ${n(w)} 0`;
    }
    x += w;
  }
  return `${d}V${base + 1}Z`;
}
