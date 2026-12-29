import type { Metadata } from "next";
import { clinic } from "@/content/clinic";

/** Search results cut titles at about this many characters. */
const TITLE_ROOM = 65;

interface PageMeta {
  path: string;
  /** What a person would search for. The clinic's name is added when it fits. */
  title: string;
  description: string;
  /** File name in `public/images/share`, 1200 by 630. */
  image: string;
  /** Title on the share card, when it should differ from the search title. */
  shareTitle?: string;
  article?: { published: string; updated: string; section: string };
}

/** Title, description, canonical address and share card for one page, so they never disagree. */
export function pageMeta({ path, title, description, image, shareTitle = title, article }: PageMeta): Metadata {
  const named = `${title} | ${clinic.name}`;
  const shared = {
    siteName: clinic.name,
    locale: "en_IN",
    title: shareTitle,
    description,
    url: path,
    images: [{ url: `/images/share/${image}.jpg`, width: 1200, height: 630, alt: `${shareTitle}. ${clinic.name}, ${clinic.address.locality}` }],
  };
  return {
    title: { absolute: named.length <= TITLE_ROOM ? named : title },
    description,
    alternates: { canonical: path },
    openGraph: article ? { ...shared, type: "article", publishedTime: article.published, modifiedTime: article.updated, section: article.section, authors: [clinic.name] } : { ...shared, type: "website" },
  };
}
