import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { Arrow } from "@/components/ui/Button";
import { Name } from "@/components/ui/Name";
import { getPhoto } from "@/content/photos";
import type { Treatment } from "@/content/treatments";

/** Treatments as tall photographs. Each picture travels to the page it opens. */
export function PhotoCards({ items, className = "" }: { items: readonly Treatment[]; className?: string }) {
  return (
    <ul className={`cards ${className}`}>
      {items.map((item) => {
        const photo = getPhoto(item.photo);
        return (
          <li key={item.slug}>
            <Link href={`/treatments/${item.slug}`} prefetch className="card">
              <ViewTransition name={`photo-${item.slug}`} share="morph" default="none">
                <span className="card-photo">
                  <Image src={photo.src} alt="" fill sizes="(max-width: 760px) 32vw, 32vw" className="object-cover" style={{ objectPosition: photo.focus }} />
                </span>
              </ViewTransition>
              <span className="card-name t-h3">
                <span>
                  <Name>{item.name}</Name>
                </span>
                <Arrow className="card-arrow" />
              </span>
              <span className="card-line">{item.line}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
