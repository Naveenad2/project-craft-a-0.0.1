"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";

interface Props {
  text: string;
  turn: string;
  className?: string;
  /** Held in place by its section, so the section's scroll does the reading. */
  pinned?: boolean;
}

/** A passage that is lit word by word as it is read. `turn` closes it in italic. */
export function LitText({ text, turn, className = "", pinned = false }: Props) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");
  const last = turn.split(" ");
  const total = words.length + last.length;

  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion()) return;
    node.style.setProperty("--p", "0");
    const trigger = ScrollTrigger.create({
      trigger: (pinned && node.closest("[data-photo-track]")) || node,
      start: pinned ? "top 35%" : "top 78%",
      end: pinned ? "bottom bottom" : "bottom 46%",
      scrub: 0.4,
      onUpdate: (self) => node.style.setProperty("--p", self.progress.toFixed(4)),
    });
    return () => {
      trigger.kill();
      node.style.removeProperty("--p");
    };
  }, [pinned]);

  return (
    <p ref={ref} className={`lit ${className}`} style={{ "--n": total + 3 }}>
      {words.map((word, i) => (
        <span key={i} style={{ "--i": i }}>
          {word}{" "}
        </span>
      ))}
      <em className="turn inline!">
        {last.map((word, i) => (
          <span key={i} style={{ "--i": words.length + i }}>
            {word}
            {i < last.length - 1 && " "}
          </span>
        ))}
      </em>
    </p>
  );
}
