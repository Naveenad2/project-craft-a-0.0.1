import type { Look, Shot } from "./scene";

const loaded = (image: HTMLImageElement, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (image.complete && image.naturalWidth) return resolve();
    // A picture that is waiting to be scrolled to is wanted now.
    image.loading = "eager";
    image.addEventListener("load", () => resolve(), { once: true, signal });
    image.addEventListener("error", () => reject(new Error(`Could not load ${image.currentSrc}`)), { once: true, signal });
    signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
  });

/** Notes which file the browser picked for an <img>, and how it is framed. Turning a tablet changes both. */
export async function readShot(image: HTMLImageElement, { name, look }: { name: string; look?: Look }, signal: AbortSignal): Promise<Shot> {
  await loaded(image, signal);
  const kind = image.naturalWidth < image.naturalHeight ? "tall" : "wide";
  const [x, y] = getComputedStyle(image)
    .objectPosition.split(" ")
    .map((v) => parseFloat(v) / 100);
  return { src: image.currentSrc, depth: `/images/full/${name}-${kind}-depth.webp`, at: { x: Number.isFinite(x) ? x : 0.5, y: Number.isFinite(y) ? y : 0.5 }, look };
}

/** Calls back whenever the browser swaps the file behind an <img> for another crop. */
export function onReframe(image: HTMLImageElement, photo: { name: string; look?: Look }, signal: AbortSignal, then: (shot: Shot) => void) {
  let current = image.currentSrc;
  image.addEventListener(
    "load",
    () => {
      if (current && image.currentSrc !== current) void readShot(image, photo, signal).then(then, () => undefined);
      current = image.currentSrc;
    },
    { signal },
  );
}
