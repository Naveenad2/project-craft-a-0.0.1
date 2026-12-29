"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { clinic } from "@/content/clinic";
import { mountScene, supportsWebGL2 } from "@/gl/core/stage";
import type { MapController, MapMarks, MapView } from "@/gl/map/scene";
import { isCompact, prefersReducedMotion } from "@/lib/gsap";

const STEPS: { view: MapView; title: string; text: string }[] = [
  { view: "road", title: "On the road", text: "Take NH 66 to Chalikkavattom. Coming from Vyttila, we’re on your left, just after Croma." },
  { view: "building", title: "At the building", text: "A ground floor, and six more above it." },
  { view: "floor", title: "On the fifth floor", text: "Count up from the ground floor to five. We’re one below the top." },
];
const LEVELS = ["G", "1", "2", "3", "4", "5", "6"];

const Pointer = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />
  </svg>
);

/** The streets around the clinic as plain blocks, with its floor lit. The words say everything the model shows. */
export function ClinicMap() {
  const [view, setView] = useState<MapView>("road");
  const [live, setLive] = useState(false);
  const [flat, setFlat] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const marks = useRef<HTMLDivElement>(null);
  const scene = useRef<MapController | null>(null);
  const touched = useRef(false);

  useEffect(() => {
    const stage = host.current;
    const layer = marks.current;
    if (!stage || !layer) return;
    if (!supportsWebGL2()) {
      const later = requestAnimationFrame(() => {
        setFlat(true);
        setView("floor");
      });
      return () => cancelAnimationFrame(later);
    }
    const find = (name: string) => layer.querySelector<HTMLElement>(`[data-mark="${name}"]`)!;
    const levels = [...layer.querySelectorAll<HTMLElement>("[data-level]")];
    const [flag, croma, highway, south, north] = ["flag", "croma", "highway", "south", "north"].map(find);
    const put = (mark: HTMLElement, at: [number, number] | null) => {
      mark.toggleAttribute("data-away", !at);
      if (at) mark.style.transform = `translate3d(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px, 0)`;
    };
    const place = (at: MapMarks) => {
      levels.forEach((mark, i) => {
        put(mark, at.levels[i]);
        mark.toggleAttribute("data-counting", at.counting === i);
      });
      put(flag, at.flag);
      put(croma, at.croma);
      put(highway, at.highway);
      put(south, at.south);
      put(north, at.north);
      layer.style.setProperty("--north", `${at.heading.toFixed(1)}deg`);
      layer.style.setProperty("--room", at.room.toFixed(2));
    };

    let timers: ReturnType<typeof setTimeout>[] = [];
    const stop = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const { controller, destroy } = mountScene(stage, "map", {
      maxPixels: isCompact() ? 2.4 : 3.2,
      bootMargin: "150% 0px",
      options: () => ({ reducedMotion: prefersReducedMotion() }),
      onEvent: place,
      onReady: () => {
        setLive(true);
        arrive.observe(stage);
      },
      onError: () => {
        setLive(false);
        setFlat(true);
        setView("floor");
      },
    });
    scene.current = controller;

    // Once, as the model comes into view: from the road, to the building, to the floor.
    const arrive = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        arrive.disconnect();
        const go = (next: MapView) => () => {
          if (touched.current) return;
          setView(next);
          controller.show(next);
        };
        if (prefersReducedMotion()) go("floor")();
        else timers = [setTimeout(go("building"), 1300), setTimeout(go("floor"), 5200)];
      },
      { threshold: 0.5 },
    );

    const room = () => controller.beside(Number(getComputedStyle(stage).getPropertyValue("--beside")) || 0);
    const resize = new ResizeObserver(room);
    resize.observe(stage);

    let drag: { id: number; x: number; y: number; from: number } | null = null;
    const down = (event: PointerEvent) => {
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from: event.clientX };
      stage.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      // A finger scrolling past is not a hand on the model.
      if (Math.abs(event.clientX - drag.from) > 8) touched.current = true;
      controller.drag(event.clientX - drag.x, event.pointerType === "touch" ? 0 : event.clientY - drag.y);
      drag.x = event.clientX;
      drag.y = event.clientY;
    };
    const up = () => {
      drag = null;
    };
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    return () => {
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerup", up);
      stage.removeEventListener("pointercancel", up);
      stop();
      arrive.disconnect();
      resize.disconnect();
      scene.current = null;
      destroy();
      setLive(false);
    };
  }, []);

  const choose = (next: MapView) => {
    touched.current = true;
    setView(next);
    scene.current?.show(next);
  };

  return (
    <section id="find-us" tabIndex={-1} data-tone="light" className="find" aria-labelledby="find-us-title">
      <div className="find-words">
        <Heading id="find-us-title" turn="Imperial Amity.">
          Fifth floor,
        </Heading>
        <div>
          <address className="t-lead not-italic">
            <strong>{clinic.name}</strong>
            <span>
              {clinic.address.lines[0]}, {clinic.address.door}
            </span>
            <span>{clinic.address.lines[1]}</span>
            <span>{clinic.address.lines[2]}</span>
          </address>
          <Button className="mt-5" href={clinic.maps.link} tone="navy">
            Get directions
          </Button>
        </div>
      </div>

      <div ref={host} className="find-stage" data-view={view} data-live={live || undefined} data-flat={flat || undefined} role="img" aria-label="A 3D model of the streets around Imperial Amity, with the fifth floor lit">
        <div ref={marks} className="find-marks" aria-hidden>
          <span data-mark="highway" className="find-place">
            <span>NH 66</span>
          </span>
          <span data-mark="south" className="find-place" data-way="south">
            <span>
              Vyttila <Pointer />
            </span>
          </span>
          <span data-mark="north" className="find-place" data-way="north">
            <span>
              Palarivattom <Pointer />
            </span>
          </span>
          <span data-mark="croma" className="find-place" data-near>
            <span>Croma</span>
          </span>
          {LEVELS.map((name, i) => (
            <span key={name} data-level={i} data-ours={i === 5 || undefined} className="find-level">
              <span>{name}</span>
            </span>
          ))}
          <span data-mark="flag" className="find-flag">
            <span>
              <b>5th floor</b>
              <span>{view === "road" ? "Imperial Amity" : clinic.name}</span>
              <span className="find-door">{clinic.address.door}</span>
            </span>
          </span>
        </div>
      </div>

      <div className="find-steps">
        <ol>
          {STEPS.map((step, i) => (
            <li key={step.view}>
              <button type="button" disabled={flat} aria-pressed={view === step.view} onClick={() => choose(step.view)}>
                <span className="find-number">{i + 1}</span>
                <span className="find-title">{step.title}</span>
                <span className="find-text">{step.text}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="find-note">
          {!flat && "Drag the model to turn it. "}Most heights are estimates. Map data ©{" "}
          <a className="link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
            OpenStreetMap contributors
          </a>
          .
        </p>
      </div>
    </section>
  );
}
