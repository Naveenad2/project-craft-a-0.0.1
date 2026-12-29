/** Structured data for search engines and AI assistants. Visitors never see it. */
export function JsonLd({ graph }: { graph: readonly object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }} />;
}
