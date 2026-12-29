"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Arrow, Button } from "@/components/ui/Button";
import { TiltButton } from "@/components/photo/TiltButton";
import { photos } from "@/content/photos";
import { mountStage, supportsWebGL2 } from "@/gl/core/stage";
import type { HeroController } from "@/gl/hero/scene";
import { openAssistant } from "@/lib/chat-bus";
import { isCompact, prefersReducedMotion } from "@/lib/gsap";
import { LightPanel, type LightPanelHandle } from "./LightPanel";

/** Reads the photograph itself, so the panel always describes what is really under the light. */
function createReader(image: HTMLImageElement) {
  const width = 300;
  const height = 450;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return (u: number, v: number) => {
    const cx = Math.round(Math.min(0.98, Math.max(0.02, u)) * width);
    const cy = Math.round(Math.min(0.98, Math.max(0.02, v)) * height);
    const radius = 6;
    const light: number[] = [];
    let red = 0;
    for (let y = -radius; y <= radius; y++)
      for (let x = -radius; x <= radius; x++) {
        const i = (Math.min(height - 1, Math.max(0, cy + y)) * width + Math.min(width - 1, Math.max(0, cx + x))) * 4;
        if (data[i + 3] < 200) continue;
        const r = linear(data[i] / 255);
        const g = linear(data[i + 1] / 255);
        const b = linear(data[i + 2] / 255);
        const X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
        const Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
        light.push(116 * Y - 16);
        red += 500 * (X - Y);
      }
    if (light.length < 20) return null;
    const mean = light.reduce((a, b) => a + b, 0) / light.length;
    const spread = Math.sqrt(light.reduce((a, b) => a + (b - mean) ** 2, 0) / light.length);
    const limit = (value: number) => Math.min(100, Math.max(0, value));
    return { light: limit(mean), texture: limit((spread / (mean + 12)) * 260), redness: limit(((red / light.length) / 38) * 100) };
  };
}

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const panel = useRef<LightPanelHandle>(null);

  useEffect(() => {
    const area = section.current;
    const stage = host.current;
    const photo = image.current;
    if (!area || !stage || !photo) return;

    let read: ReturnType<typeof createReader> = null;
    let controller: HeroController | null = null;
    let cancelled = false;
    const shown = { light: 0, texture: 0, redness: 0 };
    const showAt = (u: number, v: number) => {
      const next = read?.(u, v) ?? { light: 6, texture: 10, redness: 4 };
      shown.light += (next.light - shown.light) * 0.35;
      shown.texture += (next.texture - shown.texture) * 0.35;
      shown.redness += (next.redness - shown.redness) * 0.35;
      panel.current?.show(shown);
    };
    const ready = photo.complete ? Promise.resolve() : photo.decode().catch(() => undefined);
    void ready.then(() => {
      if (cancelled) return;
      read = createReader(photo);
      if (!read) return;
      // Without the relit canvas, report a fixed point on the cheek.
      for (let i = 0; i < 14; i++) showAt(0.5, 0.4);
    });

    if (prefersReducedMotion() || !supportsWebGL2()) return () => void (cancelled = true);

    const destroy = mountStage(stage, {
      maxPixels: isCompact() ? 1.9 : 2.6,
      bootMargin: "20% 0px",
      create: async (canvas, signal) => {
        const { createHero } = await import("@/gl/hero/scene");
        const scene = await createHero(canvas, signal, { image: photo, reliefSrc: "/images/hero/relief.avif", contoursSrc: "/images/hero/contours.avif", onLight: showAt });
        controller = scene;
        return scene;
      },
      onReady: () => stage.setAttribute("data-live", ""),
      onError: () => stage.removeAttribute("data-live"),
    });

    const onMove = (event: PointerEvent) => controller?.point({ x: event.clientX, y: event.clientY });
    const onLeave = () => controller?.point(null);
    const onScroll = () => controller?.setScroll(window.scrollY / Math.max(1, area.offsetHeight));
    area.addEventListener("pointermove", onMove);
    area.addEventListener("pointerdown", onMove);
    area.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelled = true;
      controller = null;
      stage.removeAttribute("data-live");
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerdown", onMove);
      area.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      destroy();
    };
  }, []);

  return (
    <section ref={section} data-tone="dark" className="hero">
      <div ref={host} className="hero-stage">
        <Image
          ref={image}
          src={photos.hero.src}
          alt={photos.hero.alt}
          width={photos.hero.width}
          height={photos.hero.height}
          sizes="(orientation: portrait) 150vw, 107vh"
          quality={85}
          preload
          fetchPriority="high"
          className="hero-photo"
        />
      </div>
      <div className="hero-body wrap">
        <div className="hero-head">
          <h1 className="hero-title">
            There’s a story behind every skin. <em className="turn">We’re listening to yours.</em>
          </h1>
          <div className="hero-lead">
            <p className="t-lead">Dermatologist-led care for skin, hair and body in Vyttila, Kochi.</p>
            <div className="hero-actions">
              <button type="button" className="ask" onClick={() => openAssistant()}>
                <svg className="ask-ring" viewBox="0 0 120 120" aria-hidden>
                  <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray="0.1 5.66" strokeLinecap="round" />
                </svg>
                <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M1.5 7.5v-3a3 3 0 0 1 3-3h3M18.500 1.500h3a3 3 0 0 1 3 3v3M24.500 18.500v3a3 3 0 0 1-3 3h-3M7.500 24.500h-3a3 3 0 0 1-3-3v-3" />
                  <path d="M8 10.500h10M8 15h6" />
                </svg>
                <span>
                  Ask our
                  <br />
                  assistant
                </span>
              </button>
            </div>
          </div>
        </div>
        <div className="hero-foot">
          <Link href="/#skin-map" className="hero-card">
            <Image src="/images/hero/skin-map.webp" alt="" width={440} height={528} sizes="220px" className="hero-card-image" loading="eager" />
            <span className="flex items-center justify-between gap-3 px-4 pb-3.5">
              Skin map <Arrow />
            </span>
          </Link>
          <div className="hero-note">
            <p className="t-h3">Every treatment begins with understanding the concern.</p>
            <p className="mt-3 max-w-[44ch] text-white/80">
              We examine first. Then we choose from dermatology, trichology and laser care for the skin in front of us.
            </p>
          </div>
          <LightPanel ref={panel} />
        </div>
        {/* Phones only. From 700 px up the header holds this button. */}
        <div className="hero-book">
          <Button href="/contact#book">Book a consultation</Button>
        </div>
      </div>
      <TiltButton />
    </section>
  );
}
