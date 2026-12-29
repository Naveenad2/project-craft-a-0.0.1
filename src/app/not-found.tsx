import type { Metadata } from "next";
import Link from "next/link";
import { DepthPhoto } from "@/components/photo/DepthPhoto";
import { TiltButton } from "@/components/photo/TiltButton";
import { nav } from "@/content/clinic";
import { fullPhotos } from "@/content/full-photos";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section data-tone="dark" data-photo-track className="look-pin story-open" style={{ "--scrim": "#04182a" }}>
      <DepthPhoto photo={fullPhotos.canoe} first decorative />
      <div className="look-copy wrap">
        <h1 className="t-display max-w-[11em]">
          Nothing at this depth. <em className="turn">Try another layer.</em>
        </h1>
        <p className="t-lead mt-6 max-w-[44ch]">The page you were looking for has moved, or was never here.</p>
        <ul className="mt-8 flex flex-wrap gap-2.5">
          {[{ href: "/", label: "Home" }, ...nav].map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="chip hover:border-white hover:bg-white hover:text-ink">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <TiltButton />
    </section>
  );
}
