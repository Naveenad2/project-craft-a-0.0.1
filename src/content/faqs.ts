import { clinic } from "./clinic";

export const faqs: readonly { q: string; a: string; href?: string; link?: string }[] = [
  {
    q: "What does the clinic treat?",
    a: "Skin, hair and body concerns: hair fall and thinning, acne and its scars, pigmentation, melasma and tan, unwanted hair, warts, skin tags and moles, stretch marks, dull skin and early lines. Every visit starts with a consultation.",
    href: "/treatments",
    link: "See every treatment",
  },
  {
    q: "Do I need a consultation before a treatment?",
    a: "Yes. Every treatment starts with understanding your concern and examining your skin or scalp. Sometimes the best plan is a cream, a blood test or simply time, and we will tell you so.",
  },
  {
    q: "Are laser treatments suitable for deeper skin tones?",
    a: "Yes, when the settings are matched to your skin. Longer wavelengths such as 1060 nm are absorbed less by the pigment in skin, which gives deeper tones a wider margin of safety.",
    href: "/treatments/laser-hair-reduction",
    link: "How laser hair reduction works",
  },
  {
    q: "My hair started falling recently. When should I come in?",
    a: "Now is a good time. Shedding usually begins 8 to 12 weeks after its cause, so we will ask what changed two or three months ago: an illness, a new medicine, childbirth, stress or your diet.",
    href: "/journal/why-hair-falls-weeks-later",
    link: "Why hair falls weeks later",
  },
  {
    q: "How long will I need off work?",
    a: "Often none. HydraFacial and Botox need little or no recovery. Fillers take about a week to settle. Microneedling RF and CO₂ laser can leave you red for a few days, so plan those around your diary.",
  },
  {
    q: "How many sessions will it take?",
    a: "It depends on the concern, the area and how your skin responds. You will get a realistic number after your assessment, before you commit to anything.",
  },
  {
    q: "What will it cost?",
    a: "Cost depends on the area and the number of sessions, so we do not publish a price list. Message us on WhatsApp with what you have in mind and we will tell you what to expect.",
  },
  {
    q: "How do I book an appointment?",
    a: `Message us on WhatsApp or call ${clinic.phone.display}. Tell us what is bothering you and when you are free. Please check the week’s opening hours with us before you set out.`,
    href: "/contact",
    link: "Choose a day and time",
  },
  {
    q: "Where is the clinic?",
    a: `On the 5th floor of Imperial Amity, on NH 66 (the NH Bypass) at Chalikkavattom, Vyttila, Kochi ${clinic.address.postalCode}. It is near Tata Croma.`,
    href: "/contact#find-us",
    link: "See the building in 3D",
  },
];
