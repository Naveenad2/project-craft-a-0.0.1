/** Turns the outlines in `neighbourhood.json` into plain blocks. East is x, north is y, up is z, in metres. */

export interface Neighbourhood {
  home: number[];
  croma: number[];
  approach: number[];
  roads: number[][];
  blocks: number[][];
}

type Point = readonly [number, number];
type Colour = readonly [number, number, number];

/** The ground floor and the six above it. The clinic is on number five. */
export const LEVELS = 7;
export const OURS = 5;
const GROUND = 4.4;
const STOREY = 3.65;
export const ROOF = GROUND + STOREY * (LEVELS - 1);
export const base = (level: number) => (level ? GROUND + STOREY * (level - 1) : 0);
export const top = (level: number) => base(level + 1);

export const PAGE: Colour = [231, 231, 234];
/** Three whites a shade apart, so roofs that touch can be told apart. */
const WHITES: Colour[] = [[255, 255, 255], [250, 250, 251], [245, 246, 248]];
const STREET: Colour = [208, 212, 220];
const HIGHWAY: Colour = [194, 200, 211];
const ARROW: Colour = [22, 104, 180];
const WALL: Colour = [36, 84, 130];
const GLASS: Colour = [12, 46, 82];

export const BYTES = 20;
/** Everything that can move on its own, plus the ground it stands on. */
export const PARTS = 9;
export const CROMA = 8;

export function pairs(flat: readonly number[], from = 0): Point[] {
  const out: Point[] = [];
  for (let i = from; i < flat.length; i += 2) out.push([flat[i] / 10, flat[i + 1] / 10]);
  return out;
}

const cross = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Cuts an anticlockwise outline into triangles, one corner at a time. */
function cut(outline: readonly Point[]): Point[][] {
  const left = [...outline];
  const out: Point[][] = [];
  while (left.length > 3) {
    const corner = left.findIndex((b, i) => {
      const a = left.at(i - 1)!;
      const c = left[(i + 1) % left.length];
      return cross(a, b, c) > 0 && !left.some((p) => p !== a && p !== b && p !== c && cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0);
    });
    if (corner < 0) break;
    out.push([left.at(corner - 1)!, left[corner], left[(corner + 1) % left.length]]);
    left.splice(corner, 1);
  }
  out.push(left.slice(0, 3));
  return out;
}

function pile() {
  const at: number[] = [];
  const rest: number[] = [];
  const corner = (p: Point, z: number, n: readonly number[], colour: Colour, part: number, glass: number) => {
    at.push(p[0], p[1], z);
    rest.push(n[0] * 127, n[1] * 127, n[2] * 127, glass, ...colour, part);
  };

  /** `part` 0 stands still. The floors are 1 to 7 and Croma is 8, so each can be lit, lifted or lowered. */
  const slab = (outline: readonly Point[], z0: number, z1: number, colour: Colour, part = 0, glass = 0) => {
    for (const triangle of cut(outline)) for (const p of triangle) corner(p, z1, [0, 0, 1], colour, part, glass);
    if (z1 <= z0) return;
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const n = [(b[1] - a[1]) / long, (a[0] - b[0]) / long, 0];
      for (const [p, z] of [[a, z0], [b, z0], [b, z1], [a, z0], [b, z1], [a, z1]] as const) corner(p, z, n, colour, part, glass);
    });
  };

  const ribbon = (line: readonly Point[], half: number, z: number, colour: Colour) => {
    const sides = line.map((p, i) => {
      const a = line[Math.max(0, i - 1)];
      const b = line[Math.min(line.length - 1, i + 1)];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [((a[1] - b[1]) / long) * half, ((b[0] - a[0]) / long) * half];
      return [[p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny]] as [Point, Point];
    });
    for (let i = 1; i < sides.length; i++) slab([sides[i - 1][1], sides[i][1], sides[i][0], sides[i - 1][0]], z, z, colour);
  };

  const pack = () => {
    const count = at.length / 3;
    const data = new ArrayBuffer(count * BYTES);
    const floats = new Float32Array(data);
    const signed = new Int8Array(data);
    const bytes = new Uint8Array(data);
    for (let i = 0; i < count; i++) {
      floats.set(at.slice(i * 3, i * 3 + 3), (i * BYTES) / 4);
      signed.set(rest.slice(i * 8, i * 8 + 4), i * BYTES + 12);
      bytes.set(rest.slice(i * 8 + 4, i * 8 + 8), i * BYTES + 16);
    }
    return { data, count };
  };

  return { slab, ribbon, pack };
}

/** Where a point sits in the clinic's building: `u` runs along the front from south to north, `v` from the front to the back. */
export function inside(home: readonly Point[], u: number, v: number): Point {
  const [backNorth, backSouth, frontSouth, frontNorth] = home;
  return mix(mix(frontSouth, frontNorth, u), mix(backSouth, backNorth, u), v);
}

export function build(map: Neighbourhood) {
  const { slab, ribbon, pack } = pile();
  const far = 620;
  slab([[-far, -far], [far, -far], [far, far], [-far, far]], 0, 0, PAGE);
  map.roads.forEach(([width, ...line], i) => ribbon(pairs(line), width / 20, width > 70 ? 0.09 + (i % 3) * 0.001 : 0.05 + (i % 9) * 0.002, width > 70 ? HIGHWAY : STREET));

  // Arrows on the road that passes the door, pointing the way the traffic runs.
  const way = pairs(map.approach);
  let next = 0;
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    for (; next < long; next += 13) {
      const p = mix(a, b, next / long);
      if (p[1] < -230 || p[1] > -2) continue;
      const to = (along: number, across: number): Point => [p[0] + dx * along - dy * across, p[1] + dy * along + dx * across];
      slab([to(2.4, 0), to(-0.4, 2.1), to(-2, 2.1), to(0.8, 0)], 0.14, 0.14, ARROW);
      slab([to(2.4, 0), to(0.8, 0), to(-2, -2.1), to(-0.4, -2.1)], 0.14, 0.14, ARROW);
    }
    next -= long;
  }

  map.blocks.forEach(([height, ...outline], i) => slab(pairs(outline), 0, height / 10, WHITES[i % 3]));
  slab(pairs(map.croma, 1), 0, map.croma[0] / 10, WHITES[0], CROMA);

  // The clinic's building, floor by floor, in the proportions of its front: a solid tower, two bays and a pier between them.
  const home = pairs(map.home);
  const box = (u0: number, u1: number, v0: number, v1: number) => [inside(home, u0, v0), inside(home, u1, v0), inside(home, u1, v1), inside(home, u0, v1)];
  for (let level = 0; level < LEVELS; level++) {
    const [z0, z1, part] = [base(level), top(level) - 0.16, level + 1];
    slab(box(0.015, 0.985, 0.03, 0.985), z0, z1 - 0.2, GLASS, part, 1);
    slab(box(0, 1, 0, 1), z1 - 0.95, z1, WALL, part);
    for (const [u0, u1, v0, v1] of [[-0.006, 0.21, -0.012, 0.4], [0.61, 0.65, -0.012, 0.06], [0.95, 1.006, -0.012, 0.4], [-0.006, 0.06, 0.55, 1.004], [0.94, 1.006, 0.55, 1.004]]) slab(box(u0, u1, v0, v1), z0, z1, WALL, part);
  }
  for (const [u0, u1, v0, v1] of [[0, 1, 0, 0.02], [0, 1, 0.98, 1], [0, 0.025, 0, 1], [0.975, 1, 0, 1]]) slab(box(u0, u1, v0, v1), ROOF - 0.16, ROOF + 1.2, WALL, LEVELS);

  return { ...pack(), home };
}
