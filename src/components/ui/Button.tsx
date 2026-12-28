import Link from "next/link";
import type { ReactNode } from "react";
import { neckBridge } from "@/lib/capsules";

type Tone = "white" | "navy" | "blue";

interface Props {
  /** Without an address it renders a submit button. */
  href?: string;
  children: ReactNode;
  tone?: Tone;
  size?: "md" | "lg";
  /** Icon in the round end. Defaults to an arrow. */
  icon?: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d="M4 12 12 4M5.4 4H12v6.6" />
    </svg>
  );
}

/**
 * Two cells of the logo: a label and a round end, joined by a neck.
 * On hover they pull apart and the neck stretches between them.
 */
export function Button({ href, children, tone = "white", size = "md", icon, className = "", onClick }: Props) {
  const height = size === "lg" ? 58 : 48;
  const bridge = neckBridge(height / 2, 4.5, 6);
  const body = (
    <>
      <span className="btn-cell btn-label">{children}</span>
      <svg
        className="btn-neck"
        width={bridge.width}
        height={bridge.height}
        viewBox={`0 0 ${bridge.width} ${bridge.height}`}
        style={{ marginInline: -bridge.overlap }}
        preserveAspectRatio="none"
        aria-hidden
      >
        <path d={bridge.d} fill="currentColor" />
      </svg>
      <span className="btn-cell btn-end">{icon ?? <Arrow />}</span>
    </>
  );
  const props = { className: `btn btn-${tone} btn-${size} ${className}`, onClick };
  if (!href)
    return (
      <button type="submit" {...props}>
        {body}
      </button>
    );
  return /^(https?|tel):/.test(href) ? (
    <a href={href} {...props} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {body}
    </a>
  ) : (
    <Link href={href} {...props}>
      {body}
    </Link>
  );
}
