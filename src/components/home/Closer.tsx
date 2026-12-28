"use client";

import { useEffect, useRef, useState } from "react";
import { FullPicture } from "@/components/photo/FullPicture";
import { fullPhotos } from "@/content/full-photos";
import { clamp, smooth } from "@/gl/core/math";
import { mountScene, supportsWebGL2 } from "@/gl/core/stage";
import type { CloserController } from "@/gl/photo/lens";
import { onReframe, readShot } from "@/gl/photo/shot";
import { isCompact, prefersReducedMotion } from "@/lib/gsap";

const SHOTS = [fullPhotos.face, fullPhotos.skin, fullPhotos.macro];

/** Where each lens is set down: on the cheek, then on the fine hairs. In fractions of the screen. */
const CENTRES = {
  wide: [
    { x: 0.79, y: 0.64 },
    { x: 0.66, y: 0.42 },
  ],
  tall: [
    { x: 0.7, y: 0.42 },
    { x: 0.52, y: 0.36 },
  ],
};

/** `from` and `to` are scroll positions within the sequence. */
const WORDS = [
  { from: -1, to: 0.29, title: "Look closely.", text: "Skin tells you a great deal before anyone touches it." },
  { from: 0.44, to: 0.67, title: "Closer.", text: "Pores, fine hairs, the way it holds light. Each one says something about how it is coping." },
  { from: 0.82, to: 2, title: "Closer still.", text: "Dryness, colour, an old irritation. What looks like one problem is often two or three." },
];

/** Three photographs, each seen through a lens set down on the one before. It ends where the cross-section begins. */
export function Closer() {
  const track = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const section = track.current;
    const frame = view.current;
    const stage = host.current;
    if (!section || !frame || !stage) return;
    const panels = [...frame.querySelectorAll<HTMLElement>("[data-panel]")];
    const images = [...stage.querySelectorAll("img")];
    let controller: CloserController | null = null;
    let destroy: (() => void) | null = null;
    let turning: AbortController | null = null;
    let queued = 0;
    const centres = () => CENTRES[window.innerWidth < window.innerHeight ? "tall" : "wide"];

    const apply = () => {
      queued = 0;
      const screen = window.innerHeight;
      const box = section.getBoundingClientRect();
      // The last screen of the track is spent under the section that follows.
      const p = clamp(-box.top / Math.max(1, box.height - screen * 2));
      controller?.setProgress(p, clamp((screen - (box.bottom - screen)) / screen));
      let index = 0;
      WORDS.forEach((words, i) => {
        const shown = Math.min(i === 0 ? 1 : smooth(words.from - 0.035, words.from + 0.015, p), i === WORDS.length - 1 ? 1 : 1 - smooth(words.to - 0.02, words.to + 0.025, p));
        const node = panels[i];
        node.style.opacity = shown.toFixed(3);
        node.style.visibility = shown > 0.01 ? "visible" : "hidden";
        node.style.transform = `translate3d(0, ${((p < (words.from + words.to) / 2 ? 1 : -1) * (1 - shown) * 28).toFixed(1)}px, 0)`;
        if (p >= words.from - 0.03) index = i;
      });
      setCurrent(index);
    };
    const queue = () => {
      if (!queued) queued = requestAnimationFrame(apply);
    };
    const onResize = () => {
      controller?.place(centres());
      queue();
    };
    apply();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", onResize);

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse") controller?.point({ x: event.clientX / window.innerWidth, y: event.clientY / window.innerHeight });
    };
    const onLeave = () => controller?.point(null);
    section.addEventListener("pointermove", onMove);
    section.addEventListener("pointerleave", onLeave);

    const unmount = () => {
      turning?.abort();
      destroy?.();
      destroy = null;
      controller = null;
      stage.removeAttribute("data-live");
    };
    const mount = () => {
      if (destroy) return;
      const mounted = mountScene(stage, "closer", {
        maxPixels: isCompact() ? 2.4 : 3.6,
        bootMargin: "220% 0px",
        options: async (signal) => ({ first: await readShot(images[0], SHOTS[0], signal), centres: centres(), lite: isCompact() }),
        onReady: () => stage.setAttribute("data-live", ""),
        onError: () => stage.removeAttribute("data-live"),
      });
      const closer = (controller = mounted.controller);
      destroy = mounted.destroy;
      const { signal } = (turning = new AbortController());
      SHOTS.forEach((photo, i) => {
        if (i) void readShot(images[i], photo, signal).then((shot) => closer.provide(i, shot), () => undefined);
        onReframe(images[i], photo, signal, (shot) => closer.provide(i, shot));
      });
      apply();
    };
    // Early enough to be set up while the opening screen is still being read, not during the first scroll.
    const near = new IntersectionObserver(([entry]) => (entry.isIntersecting ? mount() : unmount()), { rootMargin: "220% 0px" });
    if (!prefersReducedMotion() && supportsWebGL2()) near.observe(section);

    return () => {
      near.disconnect();
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", onResize);
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      unmount();
    };
  }, []);

  return (
    <section ref={track} data-tone="dark" className="closer" aria-label="Looking closer at skin">
      <div ref={view} className="closer-view">
        <div ref={host} className="full-stage closer-stage">
          {SHOTS.map((photo, i) => (
            <div key={photo.name} data-on={current === i || undefined} className="closer-shot" style={{ backgroundColor: photo.tint }}>
              <FullPicture photo={photo} />
            </div>
          ))}
        </div>
        <div className="closer-copy">
          {WORDS.map((words, i) => (
            <div key={words.title} data-panel className="closer-panel wrap" style={i ? { visibility: "hidden" } : undefined}>
              <h2 className="closer-title">{i === WORDS.length - 1 ? <em className="turn">{words.title}</em> : words.title}</h2>
              <p className="t-lead mt-5 max-w-[36ch]">{words.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
