"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FullPicture } from "@/components/photo/FullPicture";
import { Heading } from "@/components/ui/Heading";
import { fullPhotos } from "@/content/full-photos";
import { mountScene, supportsWebGL2 } from "@/gl/core/stage";
import type { GalleryController } from "@/gl/photo/lens";
import { onReframe, readShot } from "@/gl/photo/shot";
import { isCompact, prefersReducedMotion } from "@/lib/gsap";

const PEOPLE = [fullPhotos.person1, fullPhotos.person2, fullPhotos.person3, fullPhotos.person4, fullPhotos.person5];

/** Five people, full screen. Choosing the next one opens a lens from the button that was pressed. */
export function EverySkin() {
  const section = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<GalleryController | null>(null);
  const turning = useRef<AbortController | null>(null);
  const chosen = useRef(0);
  const [open, setOpen] = useState(0);
  // Pictures after the first are asked for once the section is close.
  const [near, setNear] = useState(false);

  const choose = (index: number, button?: HTMLElement) => {
    const next = (index + PEOPLE.length) % PEOPLE.length;
    if (next === chosen.current) return;
    chosen.current = next;
    setOpen(next);
    const stage = host.current?.getBoundingClientRect();
    const from = (button ?? section.current?.querySelectorAll<HTMLElement>("[data-face]")[next])?.getBoundingClientRect();
    const gallery = controller.current;
    const image = host.current?.children[next]?.querySelector("img");
    if (!stage || !from || !gallery || !image || !turning.current) return;
    const origin = { x: (from.left + from.width / 2 - stage.left) / stage.width, y: (from.top + from.height / 2 - stage.top) / stage.height };
    void readShot(image, PEOPLE[next], turning.current.signal).then(
      // Someone may have chosen another picture while this one was loading.
      (shot) => next === chosen.current && gallery.show(next, origin, shot),
      () => undefined,
    );
  };

  useEffect(() => {
    const track = section.current;
    const stage = host.current;
    if (!track || !stage) return;
    const live = !prefersReducedMotion() && supportsWebGL2();
    let destroy: (() => void) | null = null;
    let queued = 0;

    const read = () => {
      queued = 0;
      const box = track.getBoundingClientRect();
      controller.current?.setProgress((window.innerHeight - box.top) / (window.innerHeight + box.height));
    };
    const queue = () => {
      if (!queued && controller.current) queued = requestAnimationFrame(read);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = stage.getBoundingClientRect();
      controller.current?.point({ x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height });
    };
    const onLeave = () => controller.current?.point(null);
    const unmount = () => {
      turning.current?.abort();
      turning.current = null;
      destroy?.();
      destroy = null;
      controller.current = null;
      stage.removeAttribute("data-live");
    };
    const mount = () => {
      if (destroy) return;
      const start = chosen.current;
      const picture = (i: number) => stage.children[i].querySelector("img")!;
      const mounted = mountScene(stage, "gallery", {
        maxPixels: isCompact() ? 2.4 : 3.6,
        bootMargin: "100% 0px",
        options: async (signal) => ({ count: PEOPLE.length, start, shot: await readShot(picture(start), PEOPLE[start], signal), lite: isCompact() }),
        onReady: () => {
          stage.setAttribute("data-live", "");
          // The other pictures are on the page by now.
          PEOPLE.forEach((photo, i) => turning.current && onReframe(picture(i), photo, turning.current.signal, (shot) => gallery.reframe(i, shot)));
        },
        onError: () => stage.removeAttribute("data-live"),
      });
      const gallery = (controller.current = mounted.controller);
      destroy = mounted.destroy;
      turning.current = new AbortController();
      read();
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          if (live) mount();
        } else unmount();
      },
      { rootMargin: "100% 0px" },
    );
    watch.observe(track);
    window.addEventListener("scroll", queue, { passive: true });
    track.addEventListener("pointermove", onMove);
    track.addEventListener("pointerleave", onLeave);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", queue);
      track.removeEventListener("pointermove", onMove);
      track.removeEventListener("pointerleave", onLeave);
      unmount();
    };
  }, []);

  // A sideways swipe moves to the next person; up and down still scrolls the page.
  const swipe = useRef<{ x: number; y: number } | null>(null);

  return (
    <section
      ref={section}
      data-tone="dark"
      className="every"
      onPointerDown={(event) => {
        swipe.current = event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : null;
      }}
      onPointerUp={(event) => {
        const start = swipe.current;
        swipe.current = null;
        if (!start) return;
        const dx = event.clientX - start.x;
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(event.clientY - start.y) * 1.4) choose(chosen.current + (dx < 0 ? 1 : -1));
      }}
    >
      <div ref={host} className="full-stage every-stage">
        {PEOPLE.map((photo, i) => (
          <div key={photo.name} data-on={open === i || undefined} aria-hidden={open !== i} className="every-shot" style={{ backgroundColor: photo.tint }}>
            {(i === 0 || near) && <FullPicture photo={photo} />}
          </div>
        ))}
      </div>
      <div className="wrap every-body">
        <div className="every-copy">
          <Heading turn="Settings chosen for yours.">A place for every skin.</Heading>
          <p className="t-lead mt-6 max-w-[42ch]">
            Skin tone changes how light, heat and peels behave. Deeper skin absorbs more light and marks more easily after irritation, so we match wavelength, strength and spacing to the person in the chair.
          </p>
        </div>
        <ul className="faces" aria-label="Portraits of models with different skin tones">
          {PEOPLE.map((photo, i) => (
            <li key={photo.name}>
              {i > 0 && <span className="faces-neck" aria-hidden />}
              <button type="button" data-face aria-pressed={open === i} aria-label={`Show portrait ${i + 1}: ${photo.alt}`} onClick={(event) => choose(i, event.currentTarget)}>
                <Image src={`/images/full/${photo.name}-tall-1080.webp`} alt="" width={1080} height={1800} sizes="96px" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
