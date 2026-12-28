import type { Look } from "@/gl/photo/scene";

/**
 * Photographs shown edge to edge. Every one is a free-licence image from Pexels, and the people are
 * models, not patients. In `public/images/full` each has a landscape crop (3200 by 2000), a portrait
 * crop (1500 by 2500) for phones and tablets, and a depth map for both.
 */
export interface FullPhoto {
  id: number;
  name: string;
  alt: string;
  /** Average colour, shown until the picture arrives. */
  tint: string;
  /** `object-position` of the landscape and portrait crops. */
  wideAt?: string;
  tallAt?: string;
  look?: Look;
}

const full = (id: number, name: string, tint: string, alt: string, more: Pick<FullPhoto, "wideAt" | "tallAt" | "look"> = {}): FullPhoto => ({ id, name, tint, alt, ...more });

/** Close views of skin answer strongly to the lamp. Faces need a lighter hand, and landscapes none. */
const SKIN: Look = { relief: 2.4, reach: 0.022 };
/** Already lit hard from the side, so the lamp only has to nudge it. */
const MACRO: Look = { relief: 1.1, reach: 0.026 };
const PLACE: Look = { relief: 0, reach: 0.03, pivot: 0.3 };
/** Dark hair against a white room: the lamp would read that hard edge as a surface and draw a glow around it. */
const ROOM: Look = { relief: 0 };

export const fullPhotos = {
  // home: looking closer
  face: full(7479518, "closer-face", "#704830", "A brown eye and cheek in hard sunlight, the skin bright and finely textured", { tallAt: "60% 40%" }),
  skin: full(7479965, "closer-skin", "#85563d", "Brown skin in close view, with fine hairs and pores catching the light", { look: SKIN }),
  macro: full(7479970, "closer-macro", "#918076", "Brown skin under magnification, its fine creases crossing over a darker patch", { look: MACRO }),

  // home: every skin
  person1: full(17184889, "face-1", "#4c3735", "A person with long curly hair, silver earrings and a bright pink sari", { wideAt: "50% 40%", tallAt: "50% 30%" }),
  person2: full(41731728, "face-2", "#2b2325", "A person with curly dark hair and a beard, smiling at something out of frame", { wideAt: "80% 40%", tallAt: "50% 30%" }),
  person3: full(25293894, "face-3", "#412513", "A person with deep brown skin and braided hair looking into the camera", { wideAt: "100% 40%", tallAt: "100% 30%" }),
  person4: full(39767288, "face-4", "#63361d", "A person with long dark hair, eyes lowered and smiling in low sun", { wideAt: "78% 35%", tallAt: "50% 30%" }),
  person5: full(17498437, "face-5", "#4a332b", "A person with long straight hair and a strand blown across their face", { wideAt: "88% 45%", tallAt: "50% 30%" }),

  // home: the first visit. Two of these continue the blurred room past the edge of the photograph, to leave space for words
  visitTalk: full(7446674, "visit-talk", "#cfcbc6", "A practitioner in a white coat smiling as they listen to the person in front of them", { wideAt: "100% 50%", tallAt: "62% 50%", look: ROOM }),
  visitLook: full(7446660, "visit-look", "#8d8a88", "A dermatoscope held to a person’s cheek, its light just touching the skin", { wideAt: "40% 50%", tallAt: "46% 50%", look: ROOM }),
  visitPlan: full(7446684, "visit-plan", "#cfccc8", "A practitioner showing a tablet to a smiling person sitting beside them", { wideAt: "0% 50%", tallAt: "60% 50%", look: ROOM }),

  // treatments by depth
  raking: full(36179334, "raking", "#663b31", "A closed eye in low sunlight that picks out every lash and pore", { tallAt: "50% 50%" }),
  folds: full(6642939, "folds", "#5b2e19", "Folds of brown skin in warm, soft light", { look: SKIN }),
  freckles: full(3142446, "freckles", "#8b6f5e", "Freckles across a closed eyelid and cheek"),
  contour: full(7018681, "contour", "#231c19", "A face turned to the light, half of it in deep shadow", { look: { relief: 2 } }),
  strands: full(2778832, "strands", "#222322", "Long hair sweeping across a black background", { look: { relief: 1, reach: 0.036 } }),
  brow: full(33380013, "brow", "#846752", "Brow and eyes in very close view, every pore and line in focus", { look: { relief: 1.8, reach: 0.03 } }),

  // one for each treatment
  hydrafacial: full(5899718, "water", "#313940", "A person with closed eyes as water splashes over their face", { tallAt: "50% 40%" }),
  "chemical-peel": full(5240292, "mask", "#5e534c", "Closed eyes and a face covered in a shining green mask"),
  "laser-skin-toning": full(39542894, "tone", "#4c2612", "A person with long dark hair glancing sideways in golden light", { wideAt: "50% 40%", tallAt: "50% 35%" }),
  electrosurgery: full(40594081, "lens", "#8e8785", "A gloved hand holding a large lit magnifier", { wideAt: "50% 40%", tallAt: "50% 30%" }),
  "co2-laser-microneedling-rf": full(39303923, "needle", "#48332c", "A microneedling pen resting on a person’s forehead against a black background"),
  mesotherapy: full(16100839, "serum", "#d7d7e6", "A glass pipette releasing clear lilac gel onto a white surface", { look: { relief: 0.8, reach: 0.034 } }),
  prp: full(33485852, "drop", "#bcc7c9", "A red drop resting above rings of ripples on still water", { look: { relief: 0, reach: 0.04 } }),
  "laser-hair-reduction": full(10822319, "handpiece", "#a27281", "A laser handpiece moving over the forearm of a person in an orange shirt"),
  "hair-and-scalp-assessment": full(41057961, "scalp", "#6b686d", "Gloved hands pressing a dermatoscope to a person’s scalp", { tallAt: "40% 60%" }),
  botox: full(13832849, "shade", "#5d4b3f", "A person looking away through patterned shade", { wideAt: "50% 40%" }),
  "dermal-fillers": full(13060606, "filler", "#5c5249", "Gloved hands beside the face of a person lying with closed eyes"),

  // about and visit
  listen: full(8989818, "listen", "#3a2b27", "A person in a white and blue sari turning towards the light", { wideAt: "50% 35%", tallAt: "50% 30%" }),
  kochi: full(12593493, "kochi", "#7ea6af", "Chinese fishing nets on the shore at Fort Kochi under a blue sky", { look: PLACE }),
  dusk: full(40063712, "kochi-dusk", "#565344", "Chinese fishing nets in Kochi against a low sun", { look: PLACE }),
  wetland: full(14216319, "kochi-green", "#838e74", "Green fields and a river at the edge of Kochi, the city skyline behind at sunset", { look: PLACE }),
  canoe: full(20830783, "canoe", "#7f8f95", "A person in a wooden canoe on still water at dawn in Kerala", { look: PLACE }),

  // journal
  "why-hair-falls-weeks-later": full(27555550, "wind", "#39342b", "A person with long hair blown across their face against a dark background"),
  "hydrafacial-aftercare": full(40393808, "gel", "#7b9f9e", "Rings of tiny bubbles in clear blue-green gel", { look: { relief: 1.6, reach: 0.03 } }),
  "chemical-peels-by-depth": full(5240316, "mask-lips", "#99826e", "The lower half of a face under a drying green mask"),
  "laser-toning-step-by-step": full(7446683, "toning", "#cfcac5", "A practitioner in gloves passing a handpiece over the face of a person lying down", { look: ROOM }),
  "understanding-dark-patches": full(7479970, "closer-macro", "#918076", "Brown skin under magnification, its fine creases crossing over a darker patch", { look: MACRO }),
} as const satisfies Record<string, FullPhoto>;

export type FullPhotoKey = keyof typeof fullPhotos;
export const getFullPhoto = (key: string): FullPhoto => fullPhotos[key as FullPhotoKey];
