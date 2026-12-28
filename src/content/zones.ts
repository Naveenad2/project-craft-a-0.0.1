import type { ZoneView } from "@/gl/skinmap/scene";

export interface Concern {
  label: string;
  note: string;
  /** Services worth discussing first, in order. */
  start: readonly string[];
}

export interface Zone extends ZoneView {
  label: string;
  concerns: readonly Concern[];
}

export const zones: readonly Zone[] = [
  {
    id: "scalp",
    label: "Scalp and hair",
    anchor: [0, 0.93, 0.1],
    radius: 0.42,
    yaw: -0.5,
    pitch: 0.42,
    distance: 4.35,
    concerns: [
      { label: "Hair fall", note: "Shedding usually starts 8 to 12 weeks after its cause, so we look back before we look ahead.", start: ["hair-and-scalp-assessment", "prp"] },
      { label: "Thinning", note: "Slow thinning and sudden shedding have different causes. An assessment tells them apart.", start: ["hair-and-scalp-assessment", "prp"] },
    ],
  },
  {
    id: "forehead",
    label: "Forehead",
    anchor: [0.02, 0.64, 0.49],
    radius: 0.23,
    yaw: -0.16,
    pitch: 0.12,
    distance: 3.7,
    concerns: [
      { label: "Lines when I raise my brows", note: "These come from movement, so the muscle is treated and the skin above it relaxes.", start: ["botox", "mesotherapy"] },
      { label: "Dullness", note: "Often a build-up of dead cells at the surface, which responds to the lightest treatments.", start: ["hydrafacial", "chemical-peel"] },
    ],
  },
  {
    id: "eyes",
    label: "Around the eyes",
    anchor: [-0.27, 0.33, 0.41],
    radius: 0.15,
    yaw: -0.5,
    pitch: 0.05,
    distance: 3.35,
    concerns: [
      { label: "Crow’s feet", note: "Fine lines at the corners that deepen when you smile or squint.", start: ["botox"] },
      { label: "Hollow or tired look", note: "Usually lost volume, not tiredness. Small amounts of filler can soften the shadow.", start: ["dermal-fillers"] },
    ],
  },
  {
    id: "nose",
    label: "Nose and T-zone",
    anchor: [0.0, 0.2, 0.64],
    radius: 0.16,
    yaw: -0.3,
    pitch: 0.02,
    distance: 3.35,
    concerns: [
      { label: "Blackheads", note: "Suction clears them without squeezing, which protects the skin around them.", start: ["hydrafacial", "chemical-peel"] },
      { label: "Open pores", note: "Pores look larger when they are full or when the skin around them loses firmness.", start: ["hydrafacial", "co2-laser-microneedling-rf"] },
    ],
  },
  {
    id: "cheeks",
    label: "Cheeks",
    anchor: [0.29, 0.12, 0.43],
    radius: 0.21,
    yaw: 0.6,
    pitch: 0.02,
    distance: 3.6,
    concerns: [
      { label: "Acne scars", note: "Scars begin in the dermis, so treatment has to reach it.", start: ["co2-laser-microneedling-rf", "dermal-fillers"] },
      { label: "Dark patches", note: "Melasma, freckles and tan look alike but behave differently. Identifying which one comes first.", start: ["laser-skin-toning", "chemical-peel"] },
    ],
  },
  {
    id: "lips",
    label: "Lips",
    anchor: [0, -0.06, 0.54],
    radius: 0.14,
    yaw: -0.24,
    pitch: -0.02,
    distance: 3.25,
    concerns: [
      { label: "Lost volume or dryness", note: "A soft gel can restore shape and hold moisture.", start: ["dermal-fillers"] },
      { label: "Upper-lip hair", note: "A small area that suits laser well, with less irritation than threading.", start: ["laser-hair-reduction"] },
    ],
  },
  {
    id: "jaw",
    label: "Jaw and chin",
    anchor: [-0.2, -0.27, 0.42],
    radius: 0.2,
    yaw: -0.55,
    pitch: -0.04,
    distance: 3.5,
    concerns: [
      { label: "Breakouts", note: "Along the jaw these are often hormonal, so we treat the cause as well as the skin.", start: ["chemical-peel", "hydrafacial"] },
      { label: "Facial hair", note: "Laser targets the root. If growth is new or fast, we may suggest a hormone test first.", start: ["laser-hair-reduction"] },
    ],
  },
  {
    id: "neck",
    label: "Neck",
    anchor: [0.17, -0.52, 0.16],
    radius: 0.24,
    yaw: 0.5,
    pitch: -0.02,
    distance: 3.9,
    concerns: [
      { label: "Skin tags", note: "Common and harmless. They can be removed precisely in one visit.", start: ["electrosurgery"] },
      { label: "Fine lines and texture", note: "Neck skin is thin and shows sun early. It does well with gentle, repeated care.", start: ["mesotherapy", "laser-skin-toning"] },
    ],
  },
];
