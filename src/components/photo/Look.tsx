import { ViewTransition, type ReactNode } from "react";
import type { FullPhoto } from "@/content/full-photos";
import type { Layer } from "@/content/treatments";
import { EDGE, tissueEdge } from "@/lib/tissue";
import { DepthPhoto } from "./DepthPhoto";
import { TiltButton } from "./TiltButton";

interface Props {
  photo: FullPhoto;
  /** Words set over the photograph. */
  copy: ReactNode;
  /** What slides over it as the page moves on. */
  children: ReactNode;
  /** Ground colour of that content. */
  ground: string;
  /** Its upper edge is drawn as this layer of skin. */
  edge: Layer;
  /** Colour the photograph sinks into behind the words. */
  scrim?: string;
  /** Dark words on a pale photograph. */
  pale?: boolean;
  first?: boolean;
  /** The picture it grows out of when it is opened from a list. */
  morph?: string;
  id?: string;
  className?: string;
}

/** A full-screen photograph that stays in place while the next part of the page slides over it. */
export function Look({ photo, copy, children, ground, edge, scrim = "#002440", pale = false, first = false, morph, id, className = "" }: Props) {
  const picture = <DepthPhoto photo={photo} first={first} covered />;
  return (
    <div id={id} tabIndex={id ? -1 : undefined} data-photo-track className={`look ${className}`}>
      <section data-tone={pale ? "light" : "dark"} className="look-pin" data-pale={pale || undefined} style={{ "--scrim": scrim }}>
        {morph ? (
          <ViewTransition name={morph} share="morph" default="none">
            {picture}
          </ViewTransition>
        ) : (
          picture
        )}
        <div className="look-copy wrap">{copy}</div>
        <TiltButton />
      </section>
      <div className="look-over" style={{ backgroundColor: ground }}>
        <div className="look-edge" aria-hidden>
          <svg viewBox={`0 0 ${EDGE.width} ${EDGE.height}`} preserveAspectRatio="none" fill={ground}>
            <path d={tissueEdge(edge)} />
          </svg>
        </div>
        {children}
      </div>
    </div>
  );
}
