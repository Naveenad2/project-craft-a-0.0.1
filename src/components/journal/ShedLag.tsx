"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { mulberry32 } from "@/gl/core/math";

const WEEKS = 24;
const STRANDS = 72;
const DAY = 864e5;

const random = mulberry32(17);
/** One hair per third of a week, oldest first. Lengths and lean vary a little, as they do. */
const strands = Array.from({ length: STRANDS }, (_, i) => ({
  week: WEEKS - ((i + 0.5) / STRANDS) * WEEKS,
  height: 0.72 + random() * 0.28,
  lean: (random() - 0.5) * 9,
  bend: 5 + random() * 11,
  fall: 62 + random() * 44,
  side: random() > 0.35 ? 1 : -1,
  drop: random(),
}));

const noop = () => () => {};
/** Days since 1970. Null while rendering on the server, so dates never disagree. */
const useToday = () =>
  useSyncExternalStore(
    noop,
    () => Math.floor(Date.now() / DAY),
    () => null,
  );

const format = (day: number, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "Asia/Kolkata" }).format(new Date(day * DAY));
const left = (week: number) => `${((WEEKS - week) / WEEKS) * 100}%`;

/** Choose when shedding began and see the weeks where its cause probably lies. */
export function ShedLag() {
  const [began, setBegan] = useState(3);
  const today = useToday();
  const id = useId();
  const day = (week: number) => format(today! - week * 7, { day: "numeric", month: "long" });

  const months: { name: string; week: number }[] = [];
  if (today !== null)
    for (let d = today - WEEKS * 7 + 4; d < today - 6; d++)
      if (format(d, { day: "numeric" }) === "1") months.push({ name: format(d, { month: "short" }), week: (today - d) / 7 });

  return (
    <div className="lag">
      <div className="lag-ask">
        <label htmlFor={id} className="t-h3">
          When did you first notice more hair falling?
        </label>
        <div className="lag-slider">
          <input
            id={id}
            type="range"
            min={0}
            max={12}
            step={1}
            // Older is further left, as on the timeline.
            value={12 - began}
            onChange={(event) => setBegan(12 - Number(event.target.value))}
            aria-valuetext={began === 0 ? "This week" : `${began} ${began === 1 ? "week" : "weeks"} ago`}
          />
          <span>12 weeks ago</span>
          <span>This week</span>
        </div>
      </div>

      <div className="lag-plot" aria-hidden>
        <div className="lag-window" style={{ left: left(began + 12), width: `${(4 / WEEKS) * 100}%` }} />
        {strands.map((s, i) => {
          const fallen = s.week < began;
          return (
            <svg
              key={i}
              className="lag-strand"
              viewBox="0 0 24 100"
              preserveAspectRatio="none"
              data-fallen={fallen || undefined}
              data-marked={(s.week > began + 8 && s.week < began + 12) || undefined}
              style={{ left: left(s.week), height: `${s.height * 74}%`, "--lean": `${s.lean}deg`, "--fall": `${s.fall * s.side}deg`, "--drop": s.drop, "--wait": `${Math.round((began - s.week) * 26 + s.drop * 160)}ms` }}
            >
              <path d={`M12 100C12 66 ${12 - s.bend * 0.2} 34 ${12 + s.bend * 0.7} 2`} vectorEffect="non-scaling-stroke" />
            </svg>
          );
        })}
        <div className="lag-line" />
        <div className="lag-start" style={{ left: left(began) }} />
        {months.map((month) => (
          <span key={month.name} className="lag-month" style={{ left: left(month.week) }}>
            {month.name}
          </span>
        ))}
        <span className="lag-month lag-now">Today</span>
      </div>

      <p className="lag-answer" aria-live="polite">
        {today === null ? (
          <>
            Look back <strong>8 to 12 weeks</strong> from the day the shedding began.
          </>
        ) : (
          <>
            {began === 0 ? "If shedding began this week" : `If shedding began around ${day(began)}`}, think back to{" "}
            <strong>
              {day(began + 12)} to {day(began + 8)}
            </strong>
            . Were you ill, under strain, on a new medicine, eating less, or recovering from childbirth?
          </>
        )}
      </p>
    </div>
  );
}
