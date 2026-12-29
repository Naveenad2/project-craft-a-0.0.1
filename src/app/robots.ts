import type { MetadataRoute } from "next";
import { absolute } from "@/lib/site";

/** Assistants and AI search. Named one by one so that nobody has to wonder whether they are welcome. */
const ASSISTANTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
  "DuckAssistBot",
  "meta-externalagent",
  "MistralAI-User",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  const open = { allow: "/", disallow: "/api/" };
  return { rules: [{ userAgent: "*", ...open }, { userAgent: ASSISTANTS, ...open }], sitemap: absolute("/sitemap.xml") };
}
