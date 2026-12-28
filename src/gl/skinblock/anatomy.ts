import { clamp, smooth } from "../core/math";

/**
 * Block dimensions in scene units. The epidermis is drawn thicker than life so
 * it can be read on screen; the depth gauge beside the scene carries real values.
 */
export const BLOCK = { width: 5.4, depth: 3.6, bottom: -4.3 } as const;
export const FRONT = BLOCK.depth / 2;

const f = Math.fround;
const fract = (v: number) => f(v - Math.floor(v));

// CPU copies of the GLSL noise, so geometry can sit exactly on the painted layers.
function h13(x: number, y: number, z: number) {
  let px = fract(f(x * 0.1031));
  let py = fract(f(y * 0.1031));
  let pz = fract(f(z * 0.1031));
  const d = f(f(px * f(pz + 31.32)) + f(f(py * f(py + 31.32)) + f(pz * f(px + 31.32))));
  px = f(px + d);
  py = f(py + d);
  pz = f(pz + d);
  return fract(f(f(px + py) * pz));
}
const quintic = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
export function vnoise(x: number, y: number, z: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const u = quintic(x - ix);
  const v = quintic(y - iy);
  const w = quintic(z - iz);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const at = (a: number, b: number, c: number) => h13(ix + a, iy + b, iz + c);
  return mix(
    mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v),
    mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v),
    w,
  );
}

/** Wavy junction between epidermis and dermis. Mirrors `junction()` in GLSL. */
export function junction(x: number, z: number) {
  const n = vnoise(x * 2.6, z * 2.6, 3.1) * 0.62 + vnoise(x * 5.6 + 7.7, z * 5.6 + 7.7, 9.2) * 0.38;
  return -0.25 - 0.33 * smooth(0.3, 0.7, n);
}
export function fatTop(x: number, z: number) {
  return -2.7 - 0.24 * (vnoise(x * 0.7, z * 0.7, 5) * 2 - 1) - 0.08 * (vnoise(x * 2.1, z * 2.1, 15) * 2 - 1);
}

export interface Follicle {
  /** Bulb, control point, exit at the surface: quadratic curve in x/y at a fixed z. */
  bulb: readonly [number, number];
  control: readonly [number, number];
  exit: readonly [number, number];
  z: number;
  radius: number;
  /** Free hair above the surface: direction and length. */
  lean: readonly [number, number, number];
  length: number;
}

/** The first three are cut open by the front face; the rest stand behind it. */
export const FOLLICLES: readonly Follicle[] = [
  { bulb: [-1.42, -2.95], control: [-1.32, -1.5], exit: [-0.92, 0], z: FRONT, radius: 0.034, lean: [0.42, 1, 0.12], length: 1.5 },
  { bulb: [0.42, -2.5], control: [0.5, -1.2], exit: [0.82, 0], z: FRONT, radius: 0.027, lean: [0.46, 1, 0.05], length: 1.15 },
  { bulb: [-2.42, -2.2], control: [-2.36, -1.0], exit: [-2.12, 0], z: FRONT, radius: 0.02, lean: [0.35, 1, 0.1], length: 0.85 },
  { bulb: [-1.9, -2.6], control: [-1.8, -1.2], exit: [-1.5, 0], z: 0.35, radius: 0.028, lean: [0.5, 1, 0.2], length: 1.25 },
  { bulb: [1.4, -2.5], control: [1.5, -1.2], exit: [1.82, 0], z: 0.62, radius: 0.026, lean: [0.42, 1, 0.1], length: 1.2 },
  { bulb: [-0.2, -2.5], control: [-0.1, -1.2], exit: [0.2, 0], z: -0.55, radius: 0.03, lean: [0.44, 1, 0.16], length: 1.35 },
  { bulb: [2.0, -2.5], control: [2.05, -1.2], exit: [2.3, 0], z: -0.95, radius: 0.024, lean: [0.36, 1, 0.1], length: 1.05 },
  { bulb: [-1.3, -2.5], control: [-1.2, -1.2], exit: [-0.95, 0], z: -1.15, radius: 0.026, lean: [0.44, 1, 0.12], length: 1.15 },
];

export const bezier = (f0: Follicle, t: number): [number, number] => {
  const u = 1 - t;
  return [
    u * u * f0.bulb[0] + 2 * u * t * f0.control[0] + t * t * f0.exit[0],
    u * u * f0.bulb[1] + 2 * u * t * f0.control[1] + t * t * f0.exit[1],
  ];
};

/** Expression line in the surface that the filler station lifts. */
export const CREASE = { x: 1.72, slope: 0.12, width: 0.24, depth: 0.27 } as const;
export function creaseAt(x: number, z: number) {
  const d = (x - CREASE.x - (z - FRONT) * CREASE.slope) / CREASE.width;
  return Math.exp(-d * d) * clamp((z + FRONT) / 1.1 + 0.25);
}
