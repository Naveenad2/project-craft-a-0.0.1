import type { Act } from "@/gl/skinblock/acts";
import type { Layer } from "./treatments";

/** Each layer has its own colour. The deeper a treatment works, the deeper the page. */
export const layers: Record<Layer, { ground: string; accent: string; tone: "light" | "dark" }> = {
  surface: { ground: "#a3babe", accent: "#2f757e", tone: "light" },
  epidermis: { ground: "#2f757e", accent: "#2f757e", tone: "dark" },
  dermis: { ground: "#08588c", accent: "#08588c", tone: "dark" },
  follicle: { ground: "#063a66", accent: "#063a66", tone: "dark" },
  deep: { ground: "#002440", accent: "#002440", tone: "dark" },
};

export interface Scene {
  /** The part of the 3D cross-section that acts out this treatment. */
  act: Act;
  /** How far in it works, short enough to set large. */
  reach: string;
  /** What the visitor is looking at. */
  watch: string;
}

export const scenes: Record<string, Scene> = {
  hydrafacial: {
    act: "vortex",
    reach: "0.02 mm",
    watch: "The tip draws dead cells and debris up through its centre while serum flows in around the edge.",
  },
  "chemical-peel": {
    act: "peel",
    reach: "0.02 to 0.45 mm",
    watch: "The outer cells let go of one another and lift away in fine flakes. What shows next is newer skin.",
  },
  "laser-skin-toning": {
    act: "pulse",
    reach: "0.1 mm",
    watch: "Each pulse breaks pigment into finer pieces. Your body clears them over the weeks that follow.",
  },
  electrosurgery: {
    act: "electro",
    reach: "At the base",
    watch: "The tip meets the base of a skin tag. The growth shrinks away and the skin around it is left alone.",
  },
  "co2-laser-microneedling-rf": {
    act: "needles",
    reach: "0.5 to 3.5 mm",
    watch: "Fine needles pass through the outer layers and release their heat in the dermis, where collagen is made.",
  },
  mesotherapy: {
    act: "meso",
    reach: "Upper dermis",
    watch: "Tiny channels carry the blend below the surface, drop by drop, to a depth a cream cannot reach.",
  },
  prp: {
    act: "prp",
    reach: "Beside the root",
    watch: "Plasma is placed around the follicles, close to where each hair grows.",
  },
  "laser-hair-reduction": {
    act: "laser",
    reach: "Down to the root",
    watch: "Light travels down the hair and turns to heat at the root. Longer wavelengths reach deeper. Switch between them to compare.",
  },
  "hair-and-scalp-assessment": {
    act: "assess",
    reach: "Scalp to root",
    watch: "A line of light passes through a healthy scalp. We look for the same things in yours: surface, density, hair and root.",
  },
  botox: {
    act: "botox",
    reach: "In the muscle",
    watch: "The muscle underneath pulls the skin into a fold. As it rests, the line above it softens.",
  },
  "dermal-fillers": {
    act: "filler",
    reach: "Under the crease",
    watch: "A soft gel is placed beneath the line and lifts it from below.",
  },
};

export interface Station {
  id: Layer;
  /** Scroll position in the descent. Must match the camera stations of the 3D scene. */
  at: number;
  /** Short name on the depth gauge. */
  gauge: string;
  depth: string;
  title: string;
  text: string;
  /** What treatments at this depth have in common. */
  about: string;
  services: readonly string[];
}

export const stations: readonly Station[] = [
  {
    id: "surface",
    at: 0.19,
    gauge: "Surface",
    depth: "0.02 mm",
    title: "Where dullness sits",
    text: "The outer layer of skin is about a fiftieth of a millimetre thick. A vortex tip lifts away dead cells and debris, and leaves serum in their place.",
    about: "The outer layer is about a fiftieth of a millimetre thick. Treatments here clear, smooth and hydrate.",
    services: ["hydrafacial", "chemical-peel"],
  },
  {
    id: "epidermis",
    at: 0.37,
    gauge: "Epidermis",
    depth: "0.1 mm",
    title: "Where pigment is made",
    text: "Melanin forms at the base of the epidermis. Very short pulses of light break it into fragments small enough for your body to clear.",
    about: "Melanin forms at the base of the epidermis, so treatments for uneven tone work here. So does the removal of small growths.",
    services: ["laser-skin-toning", "electrosurgery"],
  },
  {
    id: "dermis",
    at: 0.55,
    gauge: "Dermis",
    depth: "0.5 to 3.5 mm",
    title: "Where scars begin",
    text: "Collagen gives skin its strength. Fine needles carry radio-frequency heat down to the scar, and new collagen forms around it.",
    about: "Collagen gives skin its strength. Scars, stretch marks and lines start at this depth, and this is where they are treated.",
    services: ["co2-laser-microneedling-rf", "mesotherapy"],
  },
  {
    id: "follicle",
    at: 0.73,
    gauge: "Follicle",
    depth: "At the root",
    title: "Where hair grows",
    text: "Pigment in the hair absorbs laser light and turns it to heat at the root. Longer wavelengths travel deeper. Change the wavelength to see how far each one reaches.",
    about: "Hair grows from the root. Treatments for hair you are losing, and for hair you don’t want, both aim here.",
    services: ["laser-hair-reduction", "prp"],
  },
  {
    id: "deep",
    at: 0.89,
    gauge: "Deeper",
    depth: "Below the dermis",
    title: "Where volume is lost",
    text: "A crease often forms because support beneath it has gone. A soft gel placed under the line lifts it from below.",
    about: "Below the dermis lie the muscles that fold the skin and the soft support that holds it up.",
    services: ["dermal-fillers", "botox"],
  },
];
