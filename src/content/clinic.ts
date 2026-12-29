/**
 * Facts about the clinic, kept in one place so they only ever need changing once.
 * Sources: the clinic's Instagram profile and posts, and its 2025 website.
 */
export const clinic = {
  name: "Craft Aesthetic Labs",
  formerName: "Craft Aesthetics",
  tagline: "A place for every skin",
  discipline: "Dermatology and trichology",
  description:
    "Dermatologist-led skin, hair and body care in Vyttila, Kochi. Laser therapy, hair loss, acne, scars, pigmentation and signs of ageing.",
  /** What the clinic treats, in everyday words. */
  concerns: ["Hair fall and thinning", "Acne and acne scars", "Pigmentation, melasma and tan", "Unwanted hair", "Warts, skin tags and moles", "Stretch marks", "Dull skin and open pores", "Fine lines and signs of ageing"],
  parent: "Craft Hospital and Research Centre",
  doctors: ["Dr Anish Ashraf", "Dr Rehan Ashraf"],
  phone: { dial: "+919526194000", display: "+91 95261 94000" },
  whatsapp: "919526194000",
  address: {
    lines: ["5th Floor, Imperial Amity", "NH Bypass, Chalikkavattom", "Vyttila, Kochi 682032"],
    door: "Door No. 45/2444",
    street: "5th Floor, Imperial Amity, Door No. 45/2444, NH Bypass, Chalikkavattom",
    locality: "Vyttila, Kochi",
    region: "Kerala",
    postalCode: "682032",
    country: "IN",
    landmark: "On NH 66, near Tata Croma",
  },
  /** The middle of the building, from the map data behind the 3D map. */
  position: { latitude: 9.98251, longitude: 76.31629 },
  maps: {
    link: "https://www.google.com/maps/search/?api=1&query=Craft+Aesthetics%2C+Imperial+Amity%2C+Chalikkavattom%2C+Vyttila%2C+Kochi+682032",
  },
  social: {
    instagram: { handle: "@craftaestheticlabs", url: "https://www.instagram.com/craftaestheticlabs" },
    facebook: { handle: "Craftaesthetics", url: "https://www.facebook.com/Craftaesthetics" },
  },
} as const;

export const nav = [
  { href: "/treatments", label: "Treatments" },
  { href: "/#skin-map", label: "Skin map" },
  { href: "/about", label: "About" },
  { href: "/journal", label: "Journal" },
  { href: "/contact", label: "Visit" },
] as const;
