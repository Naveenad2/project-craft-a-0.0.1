import type { MetadataRoute } from "next";
import { articles } from "@/content/journal";
import { services } from "@/content/treatments";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [string, number][] = [
    ["", 1],
    ["/treatments", 0.9],
    ["/contact", 0.9],
    ["/about", 0.7],
    ["/journal", 0.6],
    ...services.map(({ slug }): [string, number] => [`/treatments/${slug}`, 0.8]),
    ...articles.map(({ slug }): [string, number] => [`/journal/${slug}`, 0.5]),
    ["/privacy", 0.1],
    ["/credits", 0.1],
  ];
  return pages.map(([path, priority]) => ({ url: `${siteUrl}${path}`, priority }));
}
