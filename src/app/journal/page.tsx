import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { Look } from "@/components/photo/Look";
import { Arrow } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { clinic } from "@/content/clinic";
import { getFullPhoto } from "@/content/full-photos";
import { articles, readingMinutes, type Article } from "@/content/journal";
import { getPhoto } from "@/content/photos";
import { shareImage } from "@/lib/share";

const description = "Short, plain articles on hair fall, pigmentation, peels, laser and aftercare from Craft Aesthetic Labs in Kochi.";

export const metadata: Metadata = {
  title: "Journal",
  description,
  alternates: { canonical: "/journal" },
  openGraph: { type: "website", siteName: clinic.name, locale: "en_IN", title: "Journal", description, url: "/journal", images: shareImage("journal") },
};

export default function JournalPage() {
  const [first, ...rest] = articles;
  return (
    <Look
      photo={getFullPhoto(first.slug)}
      first
      morph={`story-${first.slug}`}
      ground="#e7e7ea"
      edge="surface"
      className="story-open"
      copy={
        <div className="journal-open">
          <div>
            <Heading as="h1" size="display" turn="Then decide.">
              Read first.
            </Heading>
            <p className="t-lead mt-6 max-w-[40ch]">Short, plain articles on skin and hair, so you arrive knowing what to ask.</p>
          </div>
          <Link href={`/journal/${first.slug}`} prefetch className="journal-lead group">
            <span>
              <span className="t-h3 block max-w-[17em]">
                {first.title} {first.turn && <em className="turn">{first.turn}</em>}
              </span>
              <span className="mt-2 block opacity-85">
                {first.topic}, {readingMinutes(first)} minute read
              </span>
            </span>
            <span className="journal-go" aria-hidden>
              <Arrow />
            </span>
          </Link>
        </div>
      }
    >
      <section data-tone="light" aria-label="More articles" className="wrap pt-[clamp(2rem,5vw,5rem)] pb-[var(--section)]">
        <ul className="stories">
          {rest.map((article) => (
            <Story key={article.slug} article={article} />
          ))}
        </ul>
      </section>
    </Look>
  );
}

function Story({ article }: { article: Article }) {
  const photo = getPhoto(article.photo);
  return (
    <li className="story">
      <Link href={`/journal/${article.slug}`} prefetch>
        <ViewTransition name={`story-${article.slug}`} share="morph" default="none">
          <div className="story-photo">
            <Image src={photo.src} alt="" fill sizes="(max-width: 700px) 92vw, 46vw" className="object-cover" style={{ objectPosition: photo.focus }} />
          </div>
        </ViewTransition>
        <div className="story-text">
          <h2 className="t-h3">
            {article.title} {article.turn && <em className="turn">{article.turn}</em>}
          </h2>
          <p className="mt-2.5 text-ink/75">
            {article.topic}, {readingMinutes(article)} minute read
          </p>
        </div>
      </Link>
    </li>
  );
}
