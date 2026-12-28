/**
 * Public address of the site, used for canonical links, the sitemap and share cards.
 * Set NEXT_PUBLIC_SITE_URL before deploying.
 */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
