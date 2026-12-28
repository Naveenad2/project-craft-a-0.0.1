import { capsuleChain, neckReach } from "@/lib/capsules";

const R = 21;
const FILLET = 3.4;
const NECK = 1.6;
const spans = [62, 112, 48];
const FRAMES = 14;
const words = ["CRAFT", "AESTHETIC", "LABS"];

const final = capsuleChain({ spans, radius: R, neck: NECK, fillet: FILLET, inset: 1 });
const totalLength = final.width;

/** The neck narrows from full width to a thread while the whole keeps its centre. */
const frames = Array.from({ length: FRAMES }, (_, i) => {
  const t = i / (FRAMES - 1);
  const eased = 1 - Math.pow(1 - t, 3);
  const neck = R + (NECK - R) * eased;
  const reach = neckReach(R, neck, FILLET);
  const grow = 0.34 + 0.66 * eased;
  const free = spans.reduce((a, b) => a + b, 0);
  const total = free * grow + 2 * reach + 2 * R + 2;
  const chain = capsuleChain({ spans: spans.map((s) => s * grow), radius: R, neck, fillet: FILLET, inset: 1 });
  return { d: chain.d, shift: (totalLength - total) / 2 };
});

/** A one-second opening: a single cell divides into the clinic's three-part mark. */
export function Intro() {
  return (
    <div className="intro" aria-hidden>
      <svg viewBox={`0 0 ${final.width} ${final.height}`} className="w-[min(62vw,430px)] overflow-visible" fill="none">
        <g>
          <animateTransform
            attributeName="transform"
            type="translate"
            values={frames.map((f) => `${f.shift.toFixed(2)} 0`).join(";")}
            dur="0.95s"
            fill="freeze"
          />
          <path d={frames[0].d} stroke="currentColor" strokeWidth={1.35}>
            <animate attributeName="d" values={frames.map((f) => f.d).join(";")} dur="0.95s" fill="freeze" />
          </path>
        </g>
        {final.cells.map((cell, i) => (
          <text
            key={words[i]}
            x={cell.start + cell.length / 2}
            y={final.height / 2}
            fill="currentColor"
            textAnchor="middle"
            dominantBaseline="central"
            style={{ font: "300 17.5px var(--font-sans)", letterSpacing: "0.045em" }}
          >
            {words[i]}
          </text>
        ))}
      </svg>
    </div>
  );
}
