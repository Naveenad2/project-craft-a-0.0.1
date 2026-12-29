"use client";

import { useSyncExternalStore } from "react";
import { askForTilt, tiltAccess, watchTiltAccess } from "@/lib/tilt";

/**
 * iPhones and iPads only say how they are tilted after a tap and a yes. This is where to tap, on the
 * first photograph of a page. It goes away once that is answered, and never shows where nobody has to ask.
 */
export function TiltButton() {
  const access = useSyncExternalStore(watchTiltAccess, tiltAccess, () => "quiet" as const);
  if (access === "quiet") return null;
  const given = access === "given";
  return (
    <button type="button" className="tilt" data-given={given || undefined} aria-label={given ? undefined : "Tap, then tilt to look around the photographs"} onClick={() => void askForTilt()}>
      <svg className="ask-ring" viewBox="0 0 120 120" aria-hidden>
        <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="0.1 6.81" strokeLinecap="round" />
      </svg>
      <svg className="tilt-device" width="24" height="30" viewBox="0 0 24 30" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
        <rect x="4.5" y="2" width="15" height="26" rx="3.5" />
        <path d="M10.5 24.3h3" />
      </svg>
      <span>
        {given ? (
          "Now tilt"
        ) : (
          <>
            Tap, then
            <br />
            tilt
          </>
        )}
      </span>
    </button>
  );
}
