/**
 * The clinic's mark is a row of capsules joined by narrow necks, like cells that
 * have just divided. This builds that outline for any number and size of capsules,
 * so the logo, buttons, image frames and footer all share one geometry.
 */
export interface ChainOptions {
  /** Distance between the two round ends of each capsule, along the chain. */
  spans: readonly number[];
  /** Radius of the round ends: half the thickness of the chain. */
  radius: number;
  /** Half the thickness of the neck. At `radius` the capsules are still one shape. */
  neck: number;
  /** Radius of the curve that eases a capsule into its neck. */
  fillet: number;
  vertical?: boolean;
  /** Offset, so a stroke is not clipped at the edge. */
  inset?: number;
}

export interface Chain {
  d: string;
  width: number;
  height: number;
  /** Where each capsule sits along the chain. */
  cells: { start: number; length: number }[];
}

/** Distance between the centres of two neighbouring round ends. */
export function neckReach(radius: number, neck: number, fillet: number) {
  return 2 * Math.sqrt(Math.max(0, (radius + fillet) ** 2 - (neck + fillet) ** 2));
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;

export function capsuleChain({ spans, radius: R, neck, fillet, vertical = false, inset = 0 }: ChainOptions): Chain {
  const n = Math.min(neck, R);
  const reach = neckReach(R, n, fillet);
  const mid = inset + R;
  const point = (along: number, across: number) => (vertical ? `${r3(across)} ${r3(along)}` : `${r3(along)} ${r3(across)}`);
  // Swapping the axes mirrors the outline, which reverses every arc.
  const cw = vertical ? 0 : 1;
  const ccw = vertical ? 1 : 0;
  const cells: Chain["cells"] = [];
  const centres: [number, number][] = [];
  let at = inset + R;
  spans.forEach((span, i) => {
    centres.push([at, at + span]);
    cells.push({ start: at - R, length: span + 2 * R });
    at += span + (i < spans.length - 1 ? reach : 0);
  });
  const total = at + R + inset;

  // Unit vector from an end cap towards the centre of the fillet above it.
  const ux = reach / 2 / (R + fillet);
  const uy = (n + fillet) / (R + fillet);

  let d = `M${point(centres[0][0], mid - R)}`;
  for (let i = 0; i < centres.length; i++) {
    const [, end] = centres[i];
    d += `L${point(end, mid - R)}`;
    if (i === centres.length - 1) break;
    const next = centres[i + 1][0];
    d += `A${r3(R)} ${r3(R)} 0 0 ${cw} ${point(end + ux * R, mid - uy * R)}`;
    d += `A${r3(fillet)} ${r3(fillet)} 0 0 ${ccw} ${point(next - ux * R, mid - uy * R)}`;
    d += `A${r3(R)} ${r3(R)} 0 0 ${cw} ${point(next, mid - R)}`;
  }
  const last = centres[centres.length - 1][1];
  d += `A${r3(R)} ${r3(R)} 0 0 ${cw} ${point(last, mid + R)}`;
  for (let i = centres.length - 1; i >= 0; i--) {
    const [start] = centres[i];
    d += `L${point(start, mid + R)}`;
    if (i === 0) break;
    const previous = centres[i - 1][1];
    d += `A${r3(R)} ${r3(R)} 0 0 ${cw} ${point(start - ux * R, mid + uy * R)}`;
    d += `A${r3(fillet)} ${r3(fillet)} 0 0 ${ccw} ${point(previous + ux * R, mid + uy * R)}`;
    d += `A${r3(R)} ${r3(R)} 0 0 ${cw} ${point(previous, mid + R)}`;
  }
  d += `A${r3(R)} ${r3(R)} 0 0 ${cw} ${point(centres[0][0], mid - R)}Z`;

  const thickness = 2 * (R + inset);
  return { d, width: vertical ? thickness : total, height: vertical ? total : thickness, cells };
}

/** Just the bridge between two round ends, for shapes that are otherwise plain HTML. */
export function neckBridge(radius: number, neck: number, fillet: number) {
  const reach = neckReach(radius, neck, fillet);
  const ux = reach / 2 / (radius + fillet);
  const uy = (neck + fillet) / (radius + fillet);
  const x0 = ux * radius;
  const y0 = uy * radius;
  const width = reach - 2 * x0;
  const height = 2 * y0;
  const d = `M0 0A${r3(fillet)} ${r3(fillet)} 0 0 0 ${r3(width)} 0L${r3(width)} ${r3(height)}A${r3(fillet)} ${r3(fillet)} 0 0 0 0 ${r3(height)}Z`;
  return { d, width, height, gap: reach - 2 * radius, overlap: radius - x0 };
}

/**
 * A hanging neck between a large round end above and a small one below, as when a
 * drop is about to leave. Drawn top to bottom; the first radius can be approximate.
 */
export function hangingNeck(above: number, below: number, neck: number, fillet: number) {
  const side = neck + fillet;
  const a1 = Math.sqrt((above + fillet) ** 2 - side ** 2);
  const a2 = Math.sqrt((below + fillet) ** 2 - side ** 2);
  const w1 = (side * above) / (above + fillet);
  const w2 = (side * below) / (below + fillet);
  const y1 = (a1 * above) / (above + fillet);
  const y2 = a1 + a2 - (a2 * below) / (below + fillet);
  const half = Math.max(w1, w2);
  const height = y2 - y1;
  const d = `M${r3(half - w1)} 0A${r3(fillet)} ${r3(fillet)} 0 0 1 ${r3(half - w2)} ${r3(height)}L${r3(half + w2)} ${r3(height)}A${r3(fillet)} ${r3(fillet)} 0 0 1 ${r3(half + w1)} 0Z`;
  return { d, width: 2 * half, height, gap: a1 + a2 - above - below, overlap: above - y1 };
}
