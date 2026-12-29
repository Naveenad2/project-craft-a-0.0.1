import type { MetadataRoute } from "next";
import { articles } from "@/content/journal";
import { services } from "@/content/treatments";
import { absolute, contentDate } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number, image?: string, lastModified = contentDate) => ({
    url: absolute(path),
    lastModified,
    priority,
    ...(image && { images: [absolute(`/images/share/${image}.jpg`)] }),
  });
  return [
    page("/", 1, "home"),
    page("/treatments", 0.9, "treatments"),
    page("/contact", 0.9, "contact"),
    page("/about", 0.7, "about"),
    page("/journal", 0.6, "journal"),
    ...services.map(({ slug }) => page(`/treatments/${slug}`, 0.8, slug)),
    ...articles.map(({ slug, updated }) => page(`/journal/${slug}`, 0.6, slug, updated)),
    page("/privacy", 0.1),
    page("/credits", 0.1),
  ];
}
