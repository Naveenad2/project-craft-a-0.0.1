import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleBody } from "@/components/journal/ArticleBody";
import { Look } from "@/components/photo/Look";
import { PhotoCards } from "@/components/treatment/PhotoCards";
import { Arrow, Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { BackArrow, WhatsAppIcon } from "@/components/ui/icons";
import { clinic } from "@/content/clinic";
import { getFullPhoto } from "@/content/full-photos";
import { articles, findArticle, readingMinutes } from "@/content/journal";
import { findService } from "@/content/treatments";
import { siteUrl } from "@/lib/site";
import { greeting, whatsappLink } from "@/lib/whatsapp";
import { shareImage } from "@/lib/share";

export const ensureStatic = "navigation";

export function generateStaticParams() {
  return articles.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const article = findArticle((await params).slug);
  if (!article) return {};
  const title = [article.title, article.turn].filter(Boolean).join(" ").replace(/\.$/, "");
  const url = `/journal/${article.slug}`;
  return {
    title,
    description: article.intro,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: clinic.name, locale: "en_IN", title, description: article.intro, url, images: shareImage(article.slug) },
  };
}

export default function ArticlePage({ params }: PageProps<"/journal/[slug]">) {
  return <Suspense fallback={<div className="min-h-screen bg-white" />}>{params.then(({ slug }) => <Story slug={slug} />)}</Suspense>;
}

function Story({ slug }: { slug: string }) {
  const article = findArticle(slug);
  if (!article) notFound();
  const photo = getFullPhoto(article.slug);
  const pale = article.slug === "laser-toning-step-by-step";
  const next = articles[(articles.indexOf(article) + 1) % articles.length];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: [article.title, article.turn].filter(Boolean).join(" "),
    description: article.intro,
    image: `${siteUrl}/images/full/${photo.name}-wide-1920.webp`,
    mainEntityOfPage: `${siteUrl}/journal/${article.slug}`,
    author: { "@id": `${siteUrl}/#clinic` },
    publisher: { "@id": `${siteUrl}/#clinic` },
    citation: article.sources.map((source) => source.href),
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Look
        photo={photo}
        first
        morph={`story-${article.slug}`}
        ground="#ffffff"
        edge="surface"
        pale={pale}
        className="story-open"
        copy={
          <>
            <Link href="/journal" className="group -ml-1 inline-flex min-h-11 items-center gap-2.5 pl-1">
              <BackArrow className="transition-transform duration-500 group-hover:-translate-x-1" />
              Journal
            </Link>
            <h1 className="t-display mt-3 max-w-[13em]">
              {article.title} {article.turn && <em className="turn">{article.turn}</em>}
            </h1>
            <p className="t-lead mt-6 max-w-[46ch]">{article.intro}</p>
            <p className="mt-4 opacity-85">
              {article.topic}, {readingMinutes(article)} minute read
            </p>
          </>
        }
      >
        <div data-tone="light" className="wrap pt-[clamp(1rem,3vw,3rem)] pb-[var(--section)]">
          <ArticleBody blocks={article.body} />
          <footer className="prose-foot">
            {article.sources.length > 0 && (
              <p>
                Further reading:{" "}
                {article.sources.map((source, i) => (
                  <span key={source.href}>
                    {i > 0 && ", "}
                    <a className="link" href={source.href} target="_blank" rel="noopener noreferrer">
                      {source.label}
                    </a>
                  </span>
                ))}
              </p>
            )}
            <p className="mt-3 text-ink/75">This article is general information. It does not replace an examination or advice from a doctor who knows your history.</p>
            <div className="mt-8">
              <Button href={whatsappLink(greeting)} tone="navy" size="lg" icon={<WhatsAppIcon />}>
                Ask us about it
              </Button>
            </div>
          </footer>
        </div>
      </Look>

      <section data-tone="light" className="bg-mist py-[var(--section)]">
        <div className="wrap">
          <Heading>Treatments in this article</Heading>
          <PhotoCards items={article.related.map((s) => findService(s)!)} />
          <Link href={`/journal/${next.slug}`} prefetch className="story-next group">
            <span className="text-ink/75">Next article</span>
            <span className="t-h2">
              {next.title} {next.turn && <em className="turn">{next.turn}</em>}
            </span>
            <Arrow className="size-7 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-1" />
          </Link>
        </div>
      </section>
    </article>
  );
}
