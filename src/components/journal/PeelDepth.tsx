"use client";

import { useState } from "react";

/** Millimetres. The deep bar has no figure because reliable sources give a layer, not a depth. */
const PEELS = [
  { name: "Superficial", depth: 0.1, label: "Up to 0.1 mm", note: "Stays inside the epidermis. Little or no recovery." },
  { name: "Medium", depth: 0.45, label: "About 0.45 mm", note: "Reaches the upper dermis. Several days of peeling." },
  { name: "Deep", depth: null, label: "Deeper, and varies", note: "Goes further into the dermis. Longer recovery, higher risk." },
] as const;

const MAX = 0.6;
const TICKS = [0, 0.2, 0.4, 0.6];
const at = (mm: number) => `${(mm / MAX) * 100}%`;

export function PeelDepth() {
  const [active, setActive] = useState<number | null>(null);
  return (
    <div className="peel">
      <p className="t-h3">How far each peel travels</p>
      <div className="peel-plot" onPointerLeave={() => setActive(null)}>
        {TICKS.map((mm) => (
          <div key={mm} className="peel-tick" style={{ top: at(mm) }}>
            <span>{mm === 0 ? "Skin surface" : `${mm} mm`}</span>
          </div>
        ))}
        <div className="peel-reference" style={{ top: at(0.1) }}>
          <span>Base of the epidermis, 0.1 mm</span>
        </div>
        <div className="peel-bars">
          {PEELS.map((peel, i) => (
            <button
              key={peel.name}
              type="button"
              className="peel-item"
              aria-label={`${peel.name}: ${peel.label}. ${peel.note}`}
              data-dim={(active !== null && active !== i) || undefined}
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(i)}
            >
              <span className="peel-name">{peel.name}</span>
              <span className="peel-bar" data-open={peel.depth === null || undefined} style={{ height: at(peel.depth ?? MAX * 0.985) }} />
              {peel.depth !== null && (
                <span className="peel-value" style={{ top: at(peel.depth) }}>
                  {peel.label}
                </span>
              )}
              {active === i && (
                <span className="peel-tip" role="tooltip" data-last={i === PEELS.length - 1 || undefined} style={{ top: at(Math.min(peel.depth ?? 0.3, 0.3)) }}>
                  <strong>{peel.label}</strong>
                  {peel.note}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <details className="peel-table">
        <summary className="link">View as a table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Peel</th>
              <th scope="col">Depth</th>
              <th scope="col">What that means</th>
            </tr>
          </thead>
          <tbody>
            {PEELS.map((peel) => (
              <tr key={peel.name}>
                <th scope="row">{peel.name}</th>
                <td>{peel.label}</td>
                <td>{peel.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
