import { capsuleChain } from "@/lib/capsules";

const RADIUS = 21;
const chain = capsuleChain({ spans: [62, 112, 48], radius: RADIUS, neck: 1.6, fillet: 3.4, inset: 1 });
/** Each word is written with a space after it, so voice control and screen readers hear three words. */
const words = ["CRAFT", "AESTHETIC", "LABS"];

/** The clinic's wordmark, redrawn as a single outline in the current text colour. */
export function Logo({ className, title = "Craft Aesthetic Labs" }: { className?: string; title?: string }) {
  return (
    <svg viewBox={`0 0 ${chain.width} ${chain.height}`} className={className} role="img" aria-label={title} fill="none">
      <path d={chain.d} stroke="currentColor" strokeWidth={1.35} strokeLinejoin="round" />
      {chain.cells.map((cell, i) => (
        <text
          key={words[i]}
          x={cell.start + cell.length / 2}
          y={chain.height / 2}
          fill="currentColor"
          textAnchor="middle"
          dominantBaseline="central"
          style={{ font: "300 17.5px var(--font-sans)", letterSpacing: "0.045em" }}
        >
          {`${words[i]} `}
        </text>
      ))}
    </svg>
  );
}
