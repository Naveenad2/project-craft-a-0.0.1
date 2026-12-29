import { clinic } from "@/content/clinic";
import { faqs } from "@/content/faqs";
import { articles, fullTitle, type Block } from "@/content/journal";
import { services, type Treatment } from "@/content/treatments";
import { absolute, siteUrl } from "@/lib/site";

/** The site's own words as plain Markdown, for AI assistants (https://llmstxt.org). Built from the same content as the pages, so it cannot fall behind them. */
const bullets = (lines: readonly string[]) => lines.map((line) => `- ${line}`).join("\n");
const qa = (items: readonly { q: string; a: string }[]) => items.map(({ q, a }) => `**${q}** ${a}`).join("\n\n");
const link = (label: string, path: string, note?: string) => `[${label}](${absolute(path)})${note ? `: ${note}` : ""}`;

const { address, doctors, social } = clinic;
const intro = `# ${clinic.name}

> Dermatologist-led clinic for skin, hair and body in Vyttila, Kochi, Kerala, India. Formerly ${clinic.formerName}.

${bullets([
  `Address: ${address.street}, ${address.locality}, ${address.region} ${address.postalCode}, India`,
  `Landmark: ${address.landmark}`,
  `Map position: ${clinic.position.latitude}, ${clinic.position.longitude}`,
  `Phone: ${clinic.phone.display}`,
  `WhatsApp: https://wa.me/${clinic.whatsapp}`,
  `Led by: ${doctors.join(" and ")}`,
  `Treats: ${clinic.concerns.join("; ")}`,
  "Booking: by WhatsApp or phone. Every treatment starts with a consultation.",
  "Prices and opening hours: not published. Please ask the clinic.",
  `Website: ${siteUrl}. Any earlier web address is out of date.`,
  `Instagram: ${social.instagram.url}`,
  `Facebook: ${social.facebook.url}`,
])}
`;

const advice = "The treatment and article pages are general information. They do not replace an examination or advice from a doctor.";

/** The short guide: who the clinic is, and where to read more. */
export const shortGuide = () => `${intro}
${advice}

## Treatments

${bullets(services.map((item) => link(item.name, `/treatments/${item.slug}`, `${item.line}. ${item.depth}.`)))}

## Journal

${bullets(articles.map((article) => link(fullTitle(article), `/journal/${article.slug}`, article.intro)))}

## The clinic

${bullets([link("About the clinic and its doctors", "/about"), link("Address, map and booking", "/contact"), link("All treatments, arranged by depth", "/treatments")])}

## Optional

${bullets([link("Everything above in full, as one text file", "/llms-full.txt"), link("Privacy", "/privacy"), link("Photographs and credits", "/credits")])}
`;

const treatment = (item: Treatment) => `## ${item.name}

${absolute(`/treatments/${item.slug}`)}

${item.summary}

${bullets([`Where it works: ${item.depth}`, ...item.facts.map(({ label, value }) => `${label}: ${value}`)])}

### Can help with

${bullets(item.helps)}

### What happens

${item.steps.map((step, i) => `${i + 1}. ${step.title}: ${step.text}`).join("\n")}
${item.aftercare ? `\n### Afterwards\n\n${bullets(item.aftercare.map((step) => `${step.when}: ${step.text}`))}\n` : ""}
### Good to know

${bullets(item.know)}

${qa(item.questions)}
`;

function block(part: Block): string {
  switch (part.type) {
    case "p":
      return part.text;
    case "h":
      return `### ${part.text}`;
    case "note":
      return `Note: ${part.text}`;
    case "list":
      return bullets(part.items);
    case "steps":
      return bullets(part.items.map((step) => `${step.title}: ${step.text}`));
    case "figure":
      return "";
  }
}

/** Every treatment, article and common question in full. */
export const fullGuide = () => `${intro}
${advice}

# Common questions

${qa(faqs)}

# Treatments

${services.map(treatment).join("\n")}
# Journal

${articles
  .map(
    (article) => `## ${fullTitle(article)}

${absolute(`/journal/${article.slug}`)}

${[article.intro, ...article.body.map(block).filter(Boolean)].join("\n\n")}
${article.sources.length ? `\nFurther reading: ${article.sources.map((source) => `${source.label} (${source.href})`).join(", ")}\n` : ""}`,
  )
  .join("\n")}`;

export const plain = (text: string) => new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
