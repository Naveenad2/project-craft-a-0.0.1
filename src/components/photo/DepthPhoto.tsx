"use client";

import { useEffect, useRef } from "react";
import type { FullPhoto } from "@/content/full-photos";
import { mountScene, supportsWebGL2 } from "@/gl/core/stage";
import type { PhotoController } from "@/gl/photo/scene";
import { onReframe, readShot } from "@/gl/photo/shot";
import { isCompact, prefersReducedMotion } from "@/lib/gsap";
import { FullPicture } from "./FullPicture";

interface Props {
  photo: FullPhoto;
  first?: boolean;
  decorative?: boolean;
  /** Something slides over the picture as the page moves on. Its section carries `data-photo-track`. */
  covered?: boolean;
}

/**
 * A full-screen photograph with real depth. Near and far parts move apart with the scroll and the
 * pointer, and light follows the hand across the surface. Without WebGL, or with reduced motion,
 * the photograph is simply there.
 */
export function DepthPhoto({ photo, first = false, decorative = false, covered = false }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const { name, look } = photo;

  useEffect(() => {
    const stage = host.current;
    const image = stage?.querySelector("img");
    if (!stage || !image || prefersReducedMotion() || !supportsWebGL2()) return;
    const track = stage.closest<HTMLElement>("[data-photo-track]") ?? stage;
    let controller: PhotoController | null = null;
    let destroy: (() => void) | null = null;
    let turning: AbortController | null = null;
    let queued = 0;

    const read = () => {
      queued = 0;
      const box = track.getBoundingClientRect();
      const view = window.innerHeight;
      controller?.setProgress((view - box.top) / (covered ? view * 2 : view + box.height));
    };
    const queue = () => {
      if (!queued && controller) queued = requestAnimationFrame(read);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = stage.getBoundingClientRect();
      controller?.point({ x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height });
    };
    const onLeave = () => controller?.point(null);

    const mount = () => {
      if (destroy) return;
      const mounted = mountScene(stage, "photo", {
        maxPixels: isCompact() ? 2.4 : 3.6,
        bootMargin: "100% 0px",
        options: async (signal) => ({ shot: await readShot(image, { name, look }, signal), covered, lite: isCompact() }),
        onReady: () => stage.setAttribute("data-live", ""),
        onError: () => stage.removeAttribute("data-live"),
      });
      const photo = (controller = mounted.controller);
      destroy = mounted.destroy;
      turning = new AbortController();
      onReframe(image, { name, look }, turning.signal, (shot) => photo.reframe(shot));
      read();
    };
    const unmount = () => {
      turning?.abort();
      destroy?.();
      destroy = null;
      controller = null;
      stage.removeAttribute("data-live");
    };

    // Each picture holds a good deal of video memory, so it is given back once it is far away.
    const near = new IntersectionObserver(([entry]) => (entry.isIntersecting ? mount() : unmount()), { rootMargin: "110% 0px" });
    near.observe(stage);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    track.addEventListener("pointermove", onMove);
    track.addEventListener("pointerleave", onLeave);
    return () => {
      near.disconnect();
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      track.removeEventListener("pointermove", onMove);
      track.removeEventListener("pointerleave", onLeave);
      unmount();
    };
  }, [name, look, covered]);

  return (
    <div ref={host} className="full-stage" style={{ backgroundColor: photo.tint }}>
      <FullPicture photo={photo} first={first} decorative={decorative} />
    </div>
  );
}
