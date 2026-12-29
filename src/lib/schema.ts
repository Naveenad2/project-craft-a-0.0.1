import { clinic } from "@/content/clinic";
import type { Article } from "@/content/journal";
import { services, type Treatment } from "@/content/treatments";
import { absolute, contentDate, siteUrl } from "@/lib/site";

/**
 * Structured data (schema.org): what a visitor can read on the page, in a form search engines and AI assistants can use.
 * Nothing here may say more than the page does. Hours, prices and qualifications are left out until the clinic supplies them.
 */
type Node = Record<string, unknown>;

const CLINIC = `${siteUrl}/#clinic`;
const WEBSITE = `${siteUrl}/#website`;
const LANGUAGE = "en-IN";

/** Named in full wherever it is an author or publisher, so each page can be read without the others. */
const byClinic: Node = { "@type": "MedicalClinic", "@id": CLINIC, name: clinic.name, url: siteUrl };
const share = (name: string) => absolute(`/images/share/${name}.jpg`);
const procedureId = (slug: string) => `${absolute(`/treatments/${slug}`)}#procedure`;

export const clinicNode: Node = {
  "@type": ["MedicalClinic", "LocalBusiness"],
  "@id": CLINIC,
  name: clinic.name,
  alternateName: clinic.formerName,
  description: clinic.description,
  slogan: clinic.tagline,
  url: siteUrl,
  logo: { "@type": "ImageObject", url: absolute("/icons/512.png"), width: 512, height: 512 },
  image: share("home"),
  telephone: clinic.phone.dial,
  contactPoint: { "@type": "ContactPoint", contactType: "appointments", telephone: clinic.phone.dial, url: `https://wa.me/${clinic.whatsapp}` },
  address: {
    "@type": "PostalAddress",
    streetAddress: clinic.address.street,
    addressLocality: clinic.address.locality,
    addressRegion: clinic.address.region,
    postalCode: clinic.address.postalCode,
    addressCountry: clinic.address.country,
  },
  geo: { "@type": "GeoCoordinates", ...clinic.position },
  hasMap: clinic.maps.link,
  areaServed: { "@type": "City", name: "Kochi" },
  medicalSpecialty: "https://schema.org/Dermatology",
  knowsAbout: clinic.concerns,
  employee: clinic.doctors.map((name) => ({ "@type": "Person", name, worksFor: { "@id": CLINIC } })),
  availableService: services.map((item) => ({ "@type": "MedicalProcedure", "@id": procedureId(item.slug), name: item.name, url: absolute(`/treatments/${item.slug}`) })),
  sameAs: [clinic.social.instagram.url, clinic.social.facebook.url],
};

export const websiteNode: Node = {
  "@type": "WebSite",
  "@id": WEBSITE,
  name: clinic.name,
  alternateName: clinic.formerName,
  url: siteUrl,
  inLanguage: LANGUAGE,
  publisher: { "@id": CLINIC },
};

/** Home, then each step down to this page. */
export function crumbs(...steps: readonly [name: string, path: string][]): Node {
  const all: readonly [string, string][] = [["Home", "/"], ...steps];
  return {
    "@type": "BreadcrumbList",
    "@id": `${absolute(all[all.length - 1][1])}#breadcrumbs`,
    itemListElement: all.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(path) })),
  };
}

export function pageNode(type: string, path: string, name: string, description: string, more: Node = {}): Node {
  const url = absolute(path);
  return { "@type": type, "@id": `${url}#page`, url, name, description, inLanguage: LANGUAGE, dateModified: contentDate, isPartOf: { "@id": WEBSITE }, publisher: { "@id": CLINIC }, ...more };
}

export function questionsNode(path: string, items: readonly { q: string; a: string }[]): Node {
  return {
    "@type": "FAQPage",
    "@id": `${absolute(path)}#questions`,
    inLanguage: LANGUAGE,
    isPartOf: { "@id": `${absolute(path)}#page` },
    mainEntity: items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}

export function listNode(path: string, items: readonly { name: string; path: string }[]): Node {
  return {
    "@type": "ItemList",
    "@id": `${absolute(path)}#list`,
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, url: absolute(item.path) })),
  };
}

/** Everything that is not simply a procedure done from outside the skin. */
const KIND: Record<string, Node> = {
  "hair-and-scalp-assessment": { "@type": "DiagnosticProcedure" },
  electrosurgery: { "@type": "SurgicalProcedure" },
  ...Object.fromEntries(["co2-laser-microneedling-rf", "mesotherapy", "prp", "botox", "dermal-fillers"].map((slug) => [slug, { "@type": "MedicalProcedure", procedureType: "https://schema.org/PercutaneousProcedure" }])),
};
const FROM_OUTSIDE: Node = { "@type": "MedicalProcedure", procedureType: "https://schema.org/NoninvasiveProcedure" };

export function treatmentNodes(item: Treatment): Node[] {
  const path = `/treatments/${item.slug}`;
  const id = procedureId(item.slug);
  return [
    pageNode("MedicalWebPage", path, item.search.title, item.search.description, {
      about: { "@id": id },
      mainEntity: { "@id": id },
      primaryImageOfPage: { "@type": "ImageObject", url: share(item.slug), width: 1200, height: 630 },
      breadcrumb: { "@id": `${absolute(path)}#breadcrumbs` },
    }),
    {
      ...(KIND[item.slug] ?? FROM_OUTSIDE),
      "@id": id,
      name: item.name,
      description: item.summary,
      url: absolute(path),
      image: share(item.slug),
      bodyLocation: item.areas.join(", "),
      howPerformed: item.steps.map((step) => `${step.title}: ${step.text}`).join(" "),
      ...(item.aftercare && { followup: item.aftercare.map((step) => `${step.when}: ${step.text}`).join(" ") }),
    },
    questionsNode(path, item.questions),
    crumbs(["Treatments", "/treatments"], [item.name, path]),
  ];
}

export function articleNodes(article: Article, headline: string, photo: string): Node[] {
  const path = `/journal/${article.slug}`;
  return [
    {
      "@type": "Article",
      "@id": `${absolute(path)}#article`,
      headline,
      alternativeHeadline: article.search.title,
      description: article.intro,
      image: [share(article.slug), absolute(photo)],
      datePublished: article.published,
      dateModified: article.updated,
      inLanguage: LANGUAGE,
      articleSection: article.topic,
      author: byClinic,
      publisher: byClinic,
      mainEntityOfPage: absolute(path),
      isPartOf: { "@id": WEBSITE },
      about: article.related.map((slug) => ({ "@id": procedureId(slug) })),
      ...(article.sources.length > 0 && { citation: article.sources.map((source) => source.href) }),
    },
    crumbs(["Journal", "/journal"], [headline, path]),
  ];
}
