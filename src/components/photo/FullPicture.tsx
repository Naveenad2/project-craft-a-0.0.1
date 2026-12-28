import type { FullPhoto } from "@/content/full-photos";

interface Props {
  photo: FullPhoto;
  /** The first thing on the page: loaded at once, ahead of everything else. */
  first?: boolean;
  /** The words next to it already say what it shows. */
  decorative?: boolean;
  className?: string;
}

const set = (name: string, kind: "wide" | "tall", widths: readonly number[]) => widths.map((w) => `/images/full/${name}-${kind}-${w}.avif ${w}w`).join(", ");
const PORTRAIT = "(orientation: portrait)";

/**
 * Landscape screens get the landscape crop, upright ones a crop composed for them.
 *
 * These files are encoded ahead of time rather than by next/image: at this size one AVIF takes a
 * server four to five seconds, and the first visitor to each picture would be the one waiting.
 */
export function FullPicture({ photo, first = false, decorative = false, className = "" }: Props) {
  const { name } = photo;
  return (
    <picture>
      {/* Sizes allow for `object-fit: cover`, which makes a picture wider than the screen when the shapes differ.
          Touch screens stop at 2400 pixels: the canvas that draws the picture there has no more to show. */}
      <source media={PORTRAIT} type="image/avif" srcSet={set(name, "tall", [1080, 1500])} sizes="max(100vw, 60vh)" />
      <source media={PORTRAIT} srcSet={`/images/full/${name}-tall-1080.webp`} />
      <source type="image/avif" srcSet={set(name, "wide", [1600, 2400, 3200])} sizes="(pointer: coarse) min(1200px, max(80vw, 128vh)), max(100vw, 160vh)" />
      <img
        src={`/images/full/${name}-wide-1920.webp`}
        alt={decorative ? "" : photo.alt}
        width={3200}
        height={2000}
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : "auto"}
        decoding="async"
        className={`full-img ${className}`}
        style={{ "--wide-at": photo.wideAt, "--tall-at": photo.tallAt }}
      />
    </picture>
  );
}
