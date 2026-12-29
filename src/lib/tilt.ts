import { clamp } from "@/gl/core/math";
import { prefersReducedMotion } from "./gsap";

/**
 * How a phone or tablet is being tilted. On a computer the pictures follow the mouse, in the hand they follow this.
 *
 * What counts is how far the screen has turned from where it has lately been facing. So it works lying
 * down as well as sitting up, upright as well as sideways, and a new way of holding the device soon
 * counts as straight. The sensors are read only while something on screen uses them, and what they say
 * stays on the page.
 */

/** From -1 to 1 each way. `x` is positive when the right edge of the screen has moved away, `y` when the bottom edge has. */
export type TiltListener = (x: number, y: number) => void;

type Vector = readonly [number, number, number];

const DEGREE = Math.PI / 180;
/** Degrees that take a picture as far as it goes. */
const LIMIT = 22;
/** Degrees that pass unnoticed: a hand is never quite still, and a picture that has not moved is not drawn again. */
const PLAY = 0.3;
/** Milliseconds, roughly, until a new way of holding the device counts as straight. */
const SETTLE = 6000;

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const degrees = (sine: number) => Math.asin(clamp(sine, -1, 1)) / DEGREE;
/** Quick at first, soft where it stops. */
const soften = (t: number) => t * (1.5 - 0.5 * t * t);

/** Where the right edge, the top edge and the face of the device point in the room, from the angles a browser gives. */
function axes(alpha: number, beta: number, gamma: number): [Vector, Vector, Vector] {
  const [sa, sb, sg] = [alpha, beta, gamma].map((angle) => Math.sin(angle * DEGREE));
  const [ca, cb, cg] = [alpha, beta, gamma].map((angle) => Math.cos(angle * DEGREE));
  return [
    [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg],
    [-sa * cb, ca * cb, sb],
    [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg],
  ];
}

/** Turns one reading after another into a tilt. Gives null while there is no change worth showing. */
export function createLevel() {
  let straight: Vector | null = null;
  let since = 0;
  let x = 0;
  let y = 0;
  /** `turned` is how far the screen itself is turned on the device, in degrees. */
  return (alpha: number, beta: number, gamma: number, turned: number, time: number): Readonly<Parameters<TiltListener>> | null => {
    const [right, top, face] = axes(alpha, beta, gamma);
    const from = straight ?? face;
    const away = Math.acos(clamp(dot(from, face), -1, 1)) / DEGREE;
    // It follows slowly, or at once when the device is turned further than a picture can go.
    const follow = Math.max(1 - Math.exp((since - time) / SETTLE), 1 - LIMIT / away);
    since = time;
    const next = from.map((value, i) => value + (face[i] - value) * follow);
    const length = Math.hypot(...next) || 1;
    straight = [next[0] / length, next[1] / length, next[2] / length];

    const turn = -degrees(dot(right, straight));
    const nod = degrees(dot(top, straight));
    const [sin, cos] = [Math.sin(turned * DEGREE), Math.cos(turned * DEGREE)];
    const [toX, toY] = [turn * cos + nod * sin, nod * cos - turn * sin];
    const [wasX, wasY] = [x, y];
    x = clamp(x, toX - PLAY, toX + PLAY);
    y = clamp(y, toY - PLAY, toY + PLAY);
    if (x === wasX && y === wasY) return null;
    return [soften(clamp(x / LIMIT, -1, 1)), soften(clamp(y / LIMIT, -1, 1))];
  };
}

const level = createLevel();
const listeners = new Set<TiltListener>();
let last: Readonly<Parameters<TiltListener>> = [0, 0];

function read({ alpha, beta, gamma, timeStamp }: DeviceOrientationEvent) {
  // A device without the sensors sends one empty reading.
  if (beta === null || gamma === null) return;
  // Browsers disagree on `screen.orientation.angle` for a phone held sideways. They agree on this older one.
  const turned = window.orientation ?? screen.orientation?.angle ?? 0;
  const tilt = level(alpha ?? 0, beta, gamma, turned, timeStamp);
  if (!tilt) return;
  last = tilt;
  listeners.forEach((listener) => listener(...tilt));
}

const start = () => window.addEventListener("deviceorientation", read);
const stop = () => window.removeEventListener("deviceorientation", read);

/** Reports the tilt until the function it returns is called. Costs nothing on a computer. */
export function onTilt(listener: TiltListener): () => void {
  if (typeof DeviceOrientationEvent === "undefined" || prefersReducedMotion() || !window.matchMedia("(any-pointer: coarse)").matches) return () => undefined;
  if (!listeners.size) start();
  listeners.add(listener);
  listener(...last);
  void check();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) stop();
  };
}

/* ---------------------------------- iPhones and iPads ask first, and other browsers may come to ---------------------------------- */

/** `ask`: a picture is waiting for a tap and a yes. `given`: the visitor has just said yes. `quiet`: nothing to show. */
export type TiltAccess = "quiet" | "ask" | "given";

type Sensor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<PermissionState> };

let access: TiltAccess = "quiet";
let checked = false;
const watchers = new Set<() => void>();
const setAccess = (next: TiltAccess) => {
  access = next;
  watchers.forEach((watcher) => watcher());
};

/** Without a tap this never opens a question. It fails when one is needed, and answers when it has been settled before. */
async function check() {
  const sensor = DeviceOrientationEvent as Sensor;
  if (checked || !sensor.requestPermission) return;
  checked = true;
  const answer = await sensor.requestPermission().catch(() => "prompt" as const);
  if (answer === "prompt") setAccess("ask");
}

/** Opens the device's own question. Has to be called straight from a tap. */
export async function askForTilt() {
  const answer = await (DeviceOrientationEvent as Sensor).requestPermission?.().catch(() => "denied" as const);
  if (answer !== "granted") return setAccess("quiet");
  if (listeners.size) {
    stop();
    start();
  }
  setAccess("given");
  setTimeout(() => setAccess("quiet"), 3600);
}

export const tiltAccess = () => access;
export function watchTiltAccess(watcher: () => void) {
  watchers.add(watcher);
  return () => void watchers.delete(watcher);
}
