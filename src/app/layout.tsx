import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter_Tight } from "next/font/google";
import type { ReactNode } from "react";
import { Dock } from "@/components/chat/Dock";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Intro } from "@/components/layout/Intro";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { clinic } from "@/content/clinic";
import { siteUrl } from "@/lib/site";
import { shareImage } from "@/lib/share";
import "./globals.css";

const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["italic"], variable: "--font-instrument", display: "swap" });

const title = "Craft Aesthetic Labs | Dermatologist-led skin, hair and body care in Kochi";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: "%s | Craft Aesthetic Labs" },
  description: clinic.description,
  applicationName: clinic.name,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: clinic.name, locale: "en_IN", title, description: clinic.description, url: "/", images: shareImage("home") },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#002440", colorScheme: "light" };

/** Runs before first paint: marks scripting as available and skips the intro on repeat visits. */
const boot = `(function(d){d.classList.add("js");try{if(sessionStorage.getItem("seen"))d.classList.add("seen");sessionStorage.setItem("seen","1")}catch(e){}})(document.documentElement)`;

const jsonLd = {
  "@context": "https://schema.org",
  "@type": ["MedicalClinic", "LocalBusiness"],
  "@id": `${siteUrl}/#clinic`,
  name: clinic.name,
  alternateName: clinic.formerName,
  description: clinic.description,
  slogan: clinic.tagline,
  url: siteUrl,
  telephone: clinic.phone.dial,
  image: `${siteUrl}/images/share/home.jpg`,
  medicalSpecialty: "Dermatology",
  address: {
    "@type": "PostalAddress",
    streetAddress: clinic.address.street,
    addressLocality: clinic.address.locality,
    addressRegion: clinic.address.region,
    postalCode: clinic.address.postalCode,
    addressCountry: clinic.address.country,
  },
  hasMap: clinic.maps.link,
  sameAs: [clinic.social.instagram.url, clinic.social.facebook.url],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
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
