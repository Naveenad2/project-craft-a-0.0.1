"use client";

import { useCallback, useEffect, useId, useRef, useState, type ComponentType } from "react";
import { WhatsAppIcon } from "@/components/ui/icons";
import { capsuleChain, neckReach } from "@/lib/capsules";
import { onOpenAssistant } from "@/lib/chat-bus";
import { prefersReducedMotion } from "@/lib/gsap";
import { greeting, whatsappLink } from "@/lib/whatsapp";
import type { AssistantProps } from "./Assistant";

const R = 28;
const NECK = 4.5;
const FILLET = 6;
const INSET = 1;
/** Room for each label when its cell opens. */
const LABELS = [92, 118];
const REST = 2 * (2 * R + INSET) + neckReach(R, NECK, FILLET) - 2 * R;

const load = () => import("./Assistant");

/** Two cells of the logo, always in reach: a person on WhatsApp, and the assistant. */
export function Dock() {
  const host = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState<{ text: string; key: number } | null>(null);
  const [Assistant, setAssistant] = useState<ComponentType<AssistantProps> | null>(null);

  const show = useCallback((text?: string) => {
    opener.current = document.activeElement as HTMLElement | null;
    if (text) setQuestion((last) => ({ text, key: (last?.key ?? 0) + 1 }));
    load().then((module) => {
      setAssistant(() => module.Assistant);
      setOpen(true);
    });
  }, []);
  const hide = useCallback((refocus = true) => {
    setOpen(false);
    // The dock can take focus again once it is back.
    if (refocus) window.setTimeout(() => opener.current?.focus({ preventScroll: true }), 40);
  }, []);

  useEffect(() => onOpenAssistant(show), [show]);

  // The outline is redrawn while a cell opens, so the neck always joins the two.
  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const still = prefersReducedMotion();
    const path = box.querySelector("path")!;
    const svg = box.querySelector("svg")!;
    const cells = [...box.querySelectorAll<HTMLElement>("[data-dock-cell]")];
    const now = [0, 0];
    let goal = [0, 0];
    let split = still ? 1 : 0;
    let dividing = still;
    let frame = 0;
    const draw = () => {
      const chain = capsuleChain({ spans: now, radius: R, neck: R + (NECK - R) * split, fillet: FILLET, inset: INSET });
      path.setAttribute("d", chain.d);
      svg.setAttribute("viewBox", `0 0 ${chain.width} ${chain.height}`);
      svg.style.width = box.style.width = `${chain.width}px`;
      cells.forEach((cell, i) => {
        cell.style.transform = `translateX(${chain.cells[i].start}px)`;
        cell.style.width = `${chain.cells[i].length}px`;
        cell.style.setProperty("--open", String(Math.min(1, now[i] / LABELS[i])));
      });
    };
    const step = () => {
      let moving = false;
      now.forEach((value, i) => {
        const next = still ? goal[i] : value + (goal[i] - value) * 0.17;
        now[i] = Math.abs(goal[i] - next) < 0.2 ? goal[i] : next;
        if (now[i] !== goal[i]) moving = true;
      });
      if (dividing && split < 1) {
        split = Math.min(1, split + (1.004 - split) * 0.075);
        moving ||= split < 1;
      }
      draw();
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    const stretch = (index: number, on: boolean) => {
      goal = goal.map((_, i) => (on && i === index ? LABELS[i] : 0));
      wake();
    };
    const listening = new AbortController();
    cells.forEach((cell, i) => {
      const options = { signal: listening.signal };
      cell.addEventListener("pointerenter", (event) => event.pointerType === "mouse" && stretch(i, true), options);
      cell.addEventListener("pointerleave", () => stretch(i, false), options);
      cell.addEventListener("focus", () => cell.matches(":focus-visible") && stretch(i, true), options);
      cell.addEventListener("blur", () => stretch(i, false), options);
    });
    draw();
    box.setAttribute("data-ready", "");
    const timer = window.setTimeout(
      () => {
        dividing = true;
        wake();
      },
      document.documentElement.classList.contains("seen") ? 500 : 1700,
    );
    return () => {
      listening.abort();
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div ref={host} className="dock" data-hidden={open || undefined} inert={open} style={{ width: REST }}>
        <svg className="dock-shape" height={2 * R + 2 * INSET} aria-hidden>
          <defs>
            <linearGradient id={`${id}-dock`} x1="0" x2="1">
              <stop offset="0.36" stopColor="#0f7f72" />
              <stop offset="0.6" stopColor="#0a2f52" />
            </linearGradient>
          </defs>
          <path fill={`url(#${id}-dock)`} stroke="#fff" strokeOpacity="0.85" strokeWidth="1.5" />
        </svg>
        <a data-dock-cell className="dock-cell" href={whatsappLink(greeting)} target="_blank" rel="noopener noreferrer" aria-label="Message us on WhatsApp">
          <WhatsAppIcon size={26} />
          <span className="dock-label" aria-hidden>
            WhatsApp
          </span>
        </a>
        <button
          type="button"
          data-dock-cell
          className="dock-cell"
          aria-label="Ask the assistant"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => show()}
          onPointerEnter={() => void load()}
        >
          <ChatIcon />
          <span className="dock-label" aria-hidden>
            Ask a question
          </span>
        </button>
      </div>
      {Assistant && <Assistant open={open} question={question} onClose={hide} />}
    </>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 26 26" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M13 4.2c5 0 9 3.5 9 8s-4 8-9 8c-1.2 0-2.3-.2-3.4-.6L5 21.4l1.1-3.9A7.6 7.6 0 0 1 4 12.2c0-4.500 4-8 9-8Z" />
      <path d="M9.300 12.300h.01M13 12.300h.01M16.700 12.300h.01" strokeWidth="2.200" />
    </svg>
  );
}
