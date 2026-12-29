const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/**
 * Public address of the site, used for canonical links, the sitemap, structured data and share cards.
 * Set NEXT_PUBLIC_SITE_URL to the final domain before building. On Vercel the project's own domain is the fallback.
 */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");

/** Full address of a path on this site. */
export const absolute = (path: string) => (path === "/" ? siteUrl : `${siteUrl}${path}`);

/** The day the words on the site last changed. Move it on when they do: search engines read it in the sitemap. */
export const contentDate = "2026-12-29";
