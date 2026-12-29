import { damp } from "./math";

/** The tilt of the phone or tablet a scene is shown on, eased so it glides from one reading to the next. */
export function createLean() {
  const to = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  return {
    tilt,
    lean(x: number, y: number) {
      to.x = x;
      to.y = y;
    },
    /** `share` fades it out while something else leads. */
    move(delta: number, share = 1) {
      tilt.x = damp(tilt.x, to.x * share, 11, delta);
      tilt.y = damp(tilt.y, to.y * share, 11, delta);
    },
  };
}
