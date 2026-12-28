"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  as?: ElementType;
  /** `light`: a band of light passes over and leaves the text lit. `rise`: a short lift, for supporting text. */
  kind?: "light" | "rise" | "image";
  delay?: number;
  className?: string;
  id?: string;
}

/**
 * Content is fully visible without JavaScript. The hidden state exists only under
 * `html.js`, and only until the element is first seen.
 */
export function Reveal({ children, as: Tag = "div", kind = "rise", delay = 0, className = "", id }: Props) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        node.dataset.shown = "";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <Tag ref={ref} id={id} data-reveal={kind} className={className} style={delay ? { "--delay": `${delay}ms` } : undefined}>
      {children}
    </Tag>
  );
}
