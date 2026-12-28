"use client";

import { useState } from "react";
import { clinic } from "@/content/clinic";

/** Google Maps loads only when asked for, so nothing is shared with Google before that. */
export function ClinicMap() {
  const [open, setOpen] = useState(false);
  return (
    <div className="map">
      {open ? (
        <iframe src={clinic.maps.embed} title={`Map showing ${clinic.name}, ${clinic.address.lines.join(", ")}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
      ) : (
        <div className="map-cover">
          <svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden>
            {/* Contour rings, as on the portrait: closer together towards the clinic. */}
            {[26, 44, 68, 98, 136, 182, 238, 306, 388].map((r, i) => (
              <path
                key={r}
                d={`M${300 - r} ${206 + r * 0.06}C${300 - r * 1.04} ${206 - r * 0.62} ${300 - r * 0.5} ${206 - r * 0.96} ${300 + r * 0.08} ${206 - r * 0.92}C${300 + r * 0.7} ${206 - r * 0.88} ${300 + r * 1.1} ${206 - r * 0.42} ${300 + r * 1.02} ${206 + r * 0.14}C${300 + r * 0.94} ${206 + r * 0.72} ${300 + r * 0.42} ${206 + r * 0.98} ${300 - r * 0.1} ${206 + r * 0.9}C${300 - r * 0.62} ${206 + r * 0.82} ${300 - r * 0.96} ${206 + r * 0.6} ${300 - r} ${206 + r * 0.06}Z`}
                stroke="currentColor"
                strokeOpacity={0.62 - i * 0.055}
                strokeWidth={1.2}
              />
            ))}
            <circle cx="300" cy="206" r="7" fill="currentColor" />
          </svg>
          <div className="map-ask">
            <button type="button" onClick={() => setOpen(true)} className="chip border-white bg-white text-ink hover:bg-transparent hover:text-white">
              Show the map
            </button>
            <p className="t-small">This loads Google Maps.</p>
          </div>
        </div>
      )}
    </div>
  );
}
