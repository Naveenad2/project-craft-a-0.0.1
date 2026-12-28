import Image from "next/image";
import { ViewTransition } from "react";
import { DownArrow } from "@/components/ui/icons";
import type { Photo } from "@/content/photos";
import { hangingNeck } from "@/lib/capsules";

const neck = hangingNeck(210, 32, 4.5, 15);

/**
 * A photograph in one tall cell, with a smaller cell about to leave it.
 * The small one is a button that takes you down into the skin.
 */
export function PhotoDrop({ photo, name, href, label }: { photo: Photo; name: string; href: string; label: string }) {
  return (
    <div className="drop">
      <a href={href} className="drop-link" aria-label={label}>
        <svg className="drop-neck" width={neck.width} height={neck.height} viewBox={`0 0 ${neck.width} ${neck.height}`} preserveAspectRatio="none" aria-hidden>
          <path d={neck.d} fill="currentColor" />
        </svg>
        <span className="drop-cell">
          <DownArrow />
        </span>
      </a>
      <ViewTransition name={name} share="morph" default="none">
        <div className="drop-photo">
          <Image src={photo.src} alt={photo.alt} fill preload quality={85} sizes="(max-width: 860px) 88vw, 36vw" className="object-cover" style={{ objectPosition: photo.focus }} />
        </div>
      </ViewTransition>
    </div>
  );
}
