import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter_Tight } from "next/font/google";
import type { ReactNode } from "react";
import { Dock } from "@/components/chat/Dock";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Intro } from "@/components/layout/Intro";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { JsonLd } from "@/components/seo/JsonLd";
import { clinic } from "@/content/clinic";
import { clinicNode, websiteNode } from "@/lib/schema";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["italic"], variable: "--font-instrument", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: clinic.name, template: `%s | ${clinic.name}` },
  description: clinic.description,
  applicationName: clinic.name,
  twitter: { card: "summary_large_image" },
  // Lets results show a large picture and as much text as they like.
  robots: { "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  // Proof of ownership for Google Search Console and Bing Webmaster Tools, once the final domain is live.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#002440", colorScheme: "light" };

/** Runs before first paint: marks scripting as available and skips the intro on repeat visits. */
const boot = `(function(d){d.classList.add("js");try{if(sessionStorage.getItem("seen"))d.classList.add("seen");sessionStorage.setItem("seen","1")}catch(e){}})(document.documentElement)`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <JsonLd graph={[clinicNode, websiteNode]} />
      </head>
      <body>
        <a href="#main" className="sr focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:rounded-full focus:bg-white focus:px-5 focus:py-3 focus:text-ink">
          Skip to content
        </a>
        <Intro />
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer />
        <Dock />
        <SmoothScroll />
      </body>
    </html>
  );
}
