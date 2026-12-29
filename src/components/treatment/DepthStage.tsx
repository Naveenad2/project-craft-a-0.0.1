"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { TiltButton } from "@/components/photo/TiltButton";
import { mountScene, supportsWebGL2 } from "@/gl/core/stage";
import type { Act } from "@/gl/skinblock/acts";
import type { SkinBlockController, Wavelength } from "@/gl/skinblock/scene";
import { attachTurntable } from "@/gl/skinblock/turntable";
import { isCompact, prefersReducedMotion } from "@/lib/gsap";

const WAVELENGTHS: readonly Wavelength[] = [810, 940, 1060];

/** The cross-section of skin, held at one layer and acting out one treatment. */
export function DepthStage({ act, reach, watch }: { act: Act; reach: string; watch: string }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<SkinBlockController | null>(null);
  const [live, setLive] = useState(false);
  const [wavelength, setWavelength] = useState<Wavelength>(940);

  useEffect(() => {
    const stage = host.current;
    if (!stage || !supportsWebGL2()) return;
    const { controller, destroy } = mountScene(stage, "skinblock", {
      maxPixels: isCompact() ? 1.4 : 2.2,
      bootMargin: "120% 0px",
      options: () => ({ reducedMotion: prefersReducedMotion(), compact: isCompact(), act }),
      onReady: () => setLive(true),
      onError: () => setLive(false),
    });
    scene.current = controller;
    const detach = attachTurntable(stage, () => scene.current);
    return () => {
      detach();
      scene.current = null;
      destroy();
      setLive(false);
      setWavelength(940);
    };
  }, [act]);

  const tune = (nm: Wavelength) => {
    setWavelength(nm);
    scene.current?.setWavelength(nm);
  };

  return (
    <>
      <div ref={host} className="descent-stage" data-live={live || undefined}>
        <Image src={`/images/depth/act-${act}.webp`} alt="" width={1200} height={900} sizes="(max-width: 1080px) 118vw, 64vw" className="descent-still" data-on={!live || undefined} />
      </div>
      <div className="descent-copy wrap">
        <div className="descent-panel">
          <h2 className="t-h3">Where it works</h2>
          <p className="descent-depth mt-3">{reach}</p>
          <p className="descent-text">{watch}</p>
          {act === "laser" && (
            <div className="mt-5 flex gap-2" role="group" aria-label="Laser wavelength">
              {WAVELENGTHS.map((nm) => (
                <button key={nm} type="button" onClick={() => tune(nm)} aria-pressed={wavelength === nm} className="chip aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-ink">
                  {nm} nm
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <TiltButton />
    </>
  );
}
