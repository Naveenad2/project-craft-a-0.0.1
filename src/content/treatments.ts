/** Where in the skin a treatment does its work. Matches the stations of the 3D cross-section. */
export type Layer = "surface" | "epidermis" | "dermis" | "follicle" | "deep";
export type Area = "Skin" | "Hair" | "Body";

export interface Treatment {
  slug: string;
  name: string;
  /** One line, used in lists. */
  line: string;
  /** What people type when they look for this, and the lines shown under it in search results. */
  search: { title: string; description: string };
  summary: string;
  areas: readonly Area[];
  layer: Layer;
  depth: string;
  photo: string;
  /** The one thing to remember, set over a full-screen photograph. */
  say: { line: string; turn: string };
  facts: readonly { label: string; value: string }[];
  helps: readonly string[];
  steps: readonly { title: string; text: string }[];
  /** `days`: how much of the first week it covers. */
  aftercare?: readonly { when: string; days: number; text: string }[];
  know: readonly string[];
  questions: readonly { q: string; a: string }[];
  related: readonly string[];
}

export const treatments: readonly Treatment[] = [
  {
    slug: "hydrafacial",
    name: "HydraFacial",
    line: "A vortex tip cleanses, extracts and hydrates in one visit",
    search: {
      title: "HydraFacial in Kochi: steps and aftercare",
      description: "HydraFacial cleanses, clears blackheads and hydrates in one visit, with no recovery time. See each step and how to look after your skin in the first week.",
    },
    summary:
      "A spiral tip spins fluid into a small vortex. It lifts away dead cells and debris while it lays serum down, so cleansing, exfoliation, extraction and hydration happen in one pass.",
    areas: ["Skin"],
    layer: "surface",
    depth: "Works at the surface, about 0.02 mm",
    photo: "hydrafacial",
    say: { line: "No squeezing.", turn: "No time off." },
    facts: [
      { label: "Technology", value: "Patented vortex tip with booster serums" },
      { label: "Recovery", value: "None needed" },
      { label: "Skin types", value: "All" },
    ],
    helps: ["Dull or tired skin", "Dryness", "Blackheads and congested pores", "Uneven texture", "Early fine lines"],
    steps: [
      { title: "Cleanse", text: "The tip loosens and lifts away surface oil, make-up and dead cells." },
      { title: "Extract", text: "Gentle suction clears blackheads and congestion without squeezing." },
      { title: "Hydrate", text: "Serums go in as the vortex works. We choose boosters for your skin on the day." },
    ],
    aftercare: [
      { when: "First 24 hours", days: 1, text: "Skip make-up so your pores stay clear." },
      { when: "48 hours", days: 2, text: "No acids, retinoids or scrubs. Avoid very hot showers and heavy exercise." },
      { when: "1 week", days: 7, text: "Keep out of strong sun, wear SPF 30 or higher, and leave peels and laser for later." },
    ],
    know: [
      "It is a good choice before an event, because there is no recovery time.",
      "Tell us if you use retinoids or have had a peel or laser recently.",
    ],
    questions: [
      { q: "How is this different from a facial at a salon?", a: "Extraction is done by controlled suction instead of by hand, and serums are delivered while the skin is being cleansed. Someone who works with a dermatologist looks at your skin first." },
      { q: "When can I wear make-up again?", a: "Give it 24 hours. After that a gentle cleanser and sunscreen are all you need for the first week." },
    ],
    related: ["chemical-peel", "laser-skin-toning", "mesotherapy"],
  },
  {
    slug: "chemical-peel",
    name: "Chemical peel",
    line: "Fruit acids that lift away dull surface skin",
    search: {
      title: "Chemical peel in Kochi: depth and recovery",
      description: "Superficial, medium and deep peels for dark spots, acne, dull skin and fine lines, chosen by a dermatologist for your skin tone. What happens, and how skin heals.",
    },
    summary:
      "A solution of fruit acids or plant extracts loosens the outermost layer of skin so it sheds evenly. How deep it goes is chosen for your skin and for what you want to change.",
    areas: ["Skin"],
    layer: "surface",
    depth: "Superficial peels stay in the epidermis. Medium peels reach about 0.45 mm",
    photo: "chemical-peel",
    say: { line: "How deep it goes", turn: "is chosen for your skin." },
    facts: [
      { label: "Strength", value: "Superficial, medium or deep" },
      { label: "Before an event", value: "Instant-glow party peel" },
      { label: "Made from", value: "Fruit acids and natural extracts" },
    ],
    helps: ["Dark spots and uneven tone", "Acne and clogged pores", "Dull skin", "Fine lines", "Sun damage"],
    steps: [
      { title: "Choose the depth", text: "Your dermatologist looks at your skin type, tone and concern before selecting a peel." },
      { title: "Apply", text: "The solution is brushed on for a set time. Expect tingling or warmth." },
      { title: "Shed and settle", text: "Skin may feel tight, then flake lightly. Deeper peels take longer to settle." },
    ],
    know: [
      "Sunscreen every day matters more after a peel than at any other time.",
      "Do not pick at flaking skin. It can leave marks, especially on medium and deep tones.",
      "Tell us if you are pregnant, get cold sores, or have taken isotretinoin.",
    ],
    questions: [
      { q: "Which peel do I need?", a: "It depends on how deep the concern sits. Dullness usually needs only a superficial peel. Pigmentation or lines may need more. We decide after looking at your skin." },
      { q: "What is a party peel?", a: "A light peel chosen for quick brightness before a social event, with little or no visible flaking." },
    ],
    related: ["hydrafacial", "laser-skin-toning", "co2-laser-microneedling-rf"],
  },
  {
    slug: "laser-skin-toning",
    name: "Laser skin toning",
    line: "Short pulses of light for pigment, tan and uneven tone",
    search: {
      title: "Laser skin toning and carbon peel in Kochi",
      description: "Short laser pulses for tan, freckles, melasma and uneven tone, including the carbon (Hollywood) peel. Settings are matched to deeper skin tones.",
    },
    summary:
      "Very short pulses of laser light break pigment into particles small enough for your body to clear. The same device performs the carbon peel, often called the Hollywood peel.",
    areas: ["Skin", "Body"],
    layer: "epidermis",
    depth: "Works mainly where pigment is made, about 0.1 mm down",
    photo: "laser-skin-toning",
    say: { line: "The aim is an even tone,", turn: "not a different one." },
    facts: [
      { label: "Includes", value: "Carbon peel (Hollywood peel)" },
      { label: "Also used for", value: "Tattoo removal and some birthmarks" },
      { label: "Recovery", value: "Usually little or none" },
    ],
    helps: ["Dull or uneven tone", "Sun tan", "Melasma", "Freckles", "Rough texture and fine lines"],
    steps: [
      { title: "Read the pigment", text: "Melasma, freckles and tan behave differently, so we identify the cause first." },
      { title: "Treat", text: "The laser passes over the area in quick pulses. For a carbon peel, a thin layer of carbon goes on first." },
      { title: "Protect", text: "Sunscreen starts the same day. Most plans are a short series of sessions." },
    ],
    know: [
      "Melasma can come back, particularly with sun and hormonal change. We plan for control, not a single cure.",
      "The aim is an even tone, not a different one.",
    ],
    questions: [
      { q: "Is it safe for deeper skin tones?", a: "It can be, with the right wavelength and energy. That is why the first step is an assessment and not a laser." },
      { q: "What does a carbon peel do?", a: "Carbon settles into the pores and absorbs the laser. As it lifts, it takes dead skin and debris with it, which leaves skin looking brighter and feeling smoother." },
    ],
    related: ["chemical-peel", "hydrafacial", "co2-laser-microneedling-rf"],
  },
  {
    slug: "co2-laser-microneedling-rf",
    name: "CO₂ laser and microneedling RF",
    line: "Scars, stretch marks and lines, treated at the depth they start",
    search: {
      title: "Acne scar treatment in Kochi: CO₂ laser and RF",
      description: "CO₂ laser and microneedling RF for acne scars, stretch marks, open pores and lines, treated at the depth they start. What happens and how skin recovers.",
    },
    summary:
      "One device, two approaches. Fine needles carry radio-frequency heat into the dermis, where collagen is made. The CO₂ laser resurfaces from the top down.",
    areas: ["Skin", "Body"],
    layer: "dermis",
    depth: "Microneedling RF typically works between 0.5 and 3.5 mm",
    photo: "co2-microneedling",
    say: { line: "Scars soften over a series.", turn: "They rarely vanish in one." },
    facts: [
      { label: "Technology", value: "Dual CO₂ laser and microneedling radio-frequency" },
      { label: "Depth", value: "Adjusted for the area and the scar" },
      { label: "Surgical handpiece", value: "Warts, freckles, lentigines and moles" },
    ],
    helps: ["Acne scars and other scars", "Stretch marks", "Fine lines and wrinkles", "Open pores", "Uneven texture"],
    steps: [
      { title: "Map the scars", text: "Ice-pick, rolling and boxcar scars respond differently. We look at type and depth first." },
      { title: "Numb and treat", text: "Numbing cream goes on before treatment. Needles, laser or both are used, area by area." },
      { title: "Rebuild", text: "Skin repairs itself over the following weeks and lays down new collagen. Change is gradual." },
    ],
    know: [
      "Plan for redness and a few days of recovery. Your dermatologist will tell you what to expect at your settings.",
      "Scars usually soften over a series. They rarely vanish in one session.",
      "Tell us if you have ever had a raised or keloid scar.",
    ],
    questions: [
      { q: "Needles or laser: which will I have?", a: "It depends on the scar, the area and your skin tone. Some plans use one, others use both." },
      { q: "Can it treat stretch marks?", a: "Yes, stretch marks are one of the main reasons people have it. Newer marks tend to respond better than old, pale ones." },
    ],
    related: ["laser-skin-toning", "prp", "dermal-fillers"],
  },
  {
    slug: "mesotherapy",
    name: "Mesotherapy",
    line: "Vitamins and plant extracts delivered beneath the surface",
    search: {
      title: "Mesotherapy for skin in Kochi",
      description: "Vitamins and plant extracts delivered just beneath the surface with a dermapen, for dry, tired or uneven skin. How it feels, and what happens at each step.",
    },
    summary:
      "A fine microneedling pen opens tiny channels and carries a blend of vitamins and plant extracts beneath the skin, where a cream cannot reach.",
    areas: ["Skin"],
    layer: "dermis",
    depth: "Works in the upper dermis",
    photo: "mesotherapy",
    say: { line: "It begins", turn: "where a cream stops." },
    facts: [
      { label: "Technique", value: "Synchronised microneedling with a dermapen" },
      { label: "Contains", value: "Vitamins and natural plant extracts" },
      { label: "Approach", value: "Minimally invasive" },
    ],
    helps: ["Uneven tone and texture", "Fine lines", "Open pores", "Superficial scars", "Dry, tired skin"],
    steps: [
      { title: "Choose the blend", text: "Ingredients are matched to your skin and to any allergies you have." },
      { title: "Deliver", text: "The pen passes over the skin in even strokes. It feels like light prickling." },
      { title: "Settle", text: "Mild redness usually fades quickly. We will tell you how to look after your skin at home." },
    ],
    know: ["Bring a list of allergies and any medicines you take.", "It is usually planned as a series of sessions."],
    questions: [
      { q: "Does it hurt?", a: "The needles are very fine, and most of the sensation is a light prickling. Numbing cream can be used on sensitive areas." },
    ],
    related: ["hydrafacial", "prp", "co2-laser-microneedling-rf"],
  },
  {
    slug: "prp",
    name: "Platelet-rich plasma",
    line: "Your own plasma, used to support hair and skin",
    search: {
      title: "PRP treatment for hair and skin in Kochi",
      description: "Platelet-rich plasma uses your own blood to support thinning hair and skin renewal. How a session works, and why the cause of hair fall comes first.",
    },
    summary:
      "A small sample of your blood is spun to separate the plasma, which is rich in platelets and growth factors. It then goes back into your scalp or skin, where it supports the follicles.",
    areas: ["Hair", "Skin"],
    layer: "follicle",
    depth: "Delivered around the follicle",
    photo: "prp",
    say: { line: "One small sample.", turn: "Entirely your own." },
    facts: [
      { label: "Source", value: "Your own blood" },
      { label: "Delivery", value: "Microinjections, dermapen or dermaroller" },
      { label: "Used for", value: "Thinning hair and skin renewal" },
    ],
    helps: ["Thinning hair", "Hair fall, once the cause is known", "Tired or dull skin", "Fine lines"],
    steps: [
      { title: "Draw", text: "A blood sample is taken, as it would be for a routine test." },
      { title: "Separate", text: "It is spun to concentrate the platelets in the plasma." },
      { title: "Return", text: "The plasma is placed in the scalp or skin with fine needles." },
    ],
    know: [
      "PRP supports hair that is still growing. It cannot replace follicles that are gone.",
      "Finding the reason for hair fall comes first. Treating the wrong cause wastes months.",
      "Tell us about blood thinners or any bleeding or platelet disorder.",
    ],
    questions: [
      { q: "Will PRP work for my hair?", a: "That depends on why your hair is falling and how long it has been thinning. We assess hair and scalp before recommending it." },
    ],
    related: ["hair-and-scalp-assessment", "mesotherapy", "co2-laser-microneedling-rf"],
  },
  {
    slug: "laser-hair-reduction",
    name: "Laser hair reduction",
    line: "Three wavelengths, for fine and coarse hair on any area",
    search: {
      title: "Laser hair reduction in Kochi",
      description: "Diode laser hair reduction, often called laser hair removal, for face and body. Three wavelengths, with 1060 nm for deeper skin tones. Vyttila, Kochi.",
    },
    summary:
      "Light travels down the hair, and pigment in the shaft turns it to heat at the root. Treated hair sheds, and regrowth is slower and finer over a course of sessions.",
    areas: ["Body", "Hair"],
    layer: "follicle",
    depth: "Reaches the follicle through 810, 940 and 1060 nm light",
    photo: "laser-hair",
    say: { line: "Light looks for pigment.", turn: "We match it to yours." },
    facts: [
      { label: "Technology", value: "High-powered diode laser" },
      { label: "Wavelengths", value: "810, 940 and 1060 nm" },
      { label: "Areas", value: "Face and body" },
    ],
    helps: ["Upper lip, chin and facial hair", "Underarms, arms and legs", "Fine and coarse hair", "Irritation from shaving or waxing"],
    steps: [
      { title: "Match the light", text: "We choose the wavelength and mode for your skin tone and hair type." },
      { title: "Trim and treat", text: "Hair is trimmed short so the light goes to the root. Several modes and cooling keep discomfort low." },
      { title: "Repeat with the cycle", text: "Hair grows in phases, so sessions are spaced to catch each one." },
    ],
    know: [
      "This is hair reduction. Some regrowth is normal, and hormones can influence it.",
      "Light works on pigment, so grey, white and very fair hair responds poorly.",
      "Avoid waxing or plucking between sessions. Shaving is fine.",
    ],
    questions: [
      { q: "Is it suitable for deeper skin tones?", a: "Yes, with the right settings. The 1060 nm wavelength is absorbed less by pigment in the skin, which gives deeper tones a wider margin of safety." },
      { q: "How many sessions will I need?", a: "It varies with the area, your hair and your hormones. We will give you a realistic number after an assessment." },
    ],
    related: ["laser-skin-toning", "electrosurgery", "hydrafacial"],
  },
  {
    slug: "electrosurgery",
    name: "Electrosurgery",
    line: "Precise removal of warts, skin tags and moles",
    search: {
      title: "Wart, skin tag and mole removal in Kochi",
      description: "Electrosurgery removes warts, skin tags and moles with fine radio waves and little bleeding. A dermatologist examines every growth before it is removed.",
    },
    summary:
      "A fine tip delivers high-frequency radio waves that separate soft tissue precisely and with minimal bleeding. It is a small, controlled procedure for growths you want removed.",
    areas: ["Skin", "Body"],
    layer: "epidermis",
    depth: "Limited to the growth being removed",
    photo: "electrosurgery",
    say: { line: "First we look.", turn: "Only then do we remove." },
    facts: [
      { label: "Technology", value: "RF cautery with high-frequency radio waves" },
      { label: "Removes", value: "Warts, skin tags, moles and similar growths" },
      { label: "Bleeding", value: "Minimal" },
    ],
    helps: ["Skin tags", "Warts", "Moles, after examination", "Other small soft-tissue growths"],
    steps: [
      { title: "Examine", text: "A dermatologist looks at the growth before anything is removed." },
      { title: "Remove", text: "The area is numbed and the growth is lifted away with a fine tip." },
      { title: "Heal", text: "A small scab forms and falls away by itself. Keep it clean and out of the sun." },
    ],
    know: [
      "A mole that has changed in size, shape or colour, or that bleeds, needs an examination first. Please do not wait.",
      "Leave the scab alone. Picking is the most common cause of a mark.",
    ],
    questions: [
      { q: "Will it leave a mark?", a: "The aim is to keep scarring to a minimum. How you heal, where the growth is and how you care for it all play a part." },
    ],
    related: ["co2-laser-microneedling-rf", "laser-hair-reduction", "laser-skin-toning"],
  },
  {
    slug: "botox",
    name: "Botox",
    line: "Softens frown lines, crow’s feet and forehead lines",
    search: {
      title: "Botox in Kochi: frown and forehead lines",
      description: "A few very small injections soften frown lines, crow’s feet and forehead lines without stopping your expressions. Little to no recovery, and never permanent.",
    },
    summary:
      "Small injections of botulinum toxin relax the muscles that fold the skin when you frown, squint or raise your brows. As the muscle rests, the lines over it soften.",
    areas: ["Skin"],
    layer: "deep",
    depth: "Placed in the muscle beneath the skin",
    photo: "botox",
    say: { line: "Softer lines.", turn: "The same expressions." },
    facts: [
      { label: "Visit", value: "Short enough for a lunch break" },
      { label: "Recovery", value: "Little to none" },
      { label: "Effect", value: "Temporary" },
    ],
    helps: ["Frown lines", "Crow’s feet", "Forehead lines"],
    steps: [
      { title: "Watch you move", text: "We look at how your face moves before we decide where, and how little, to treat." },
      { title: "Place", text: "A few very small injections go into the chosen muscles." },
      { title: "Settle", text: "The effect builds over the following days and wears off gradually over months." },
    ],
    know: [
      "It is not suitable during pregnancy or breastfeeding, or with some nerve and muscle conditions.",
      "It treats lines made by movement. Lines caused by lost volume may need a different approach.",
    ],
    questions: [
      { q: "Will my face still move?", a: "Yes. The aim is to soften lines, not to stop expression. We start conservatively." },
    ],
    related: ["dermal-fillers", "mesotherapy", "hydrafacial"],
  },
  {
    slug: "dermal-fillers",
    name: "Dermal fillers",
    line: "Restores volume to lips, under-eyes, contours and deep scars",
    search: {
      title: "Dermal fillers in Kochi",
      description: "Fillers restore volume to lips, under-eyes, contours and deep scars. A visit takes 30 to 60 minutes, and results last from 4 months to 2 years, by type.",
    },
    summary:
      "A soft gel is placed beneath the skin with a fine needle to restore lost volume, soften creases and support contours, from the under-eyes to the lips and jaw.",
    areas: ["Skin"],
    layer: "deep",
    depth: "Placed in the deep dermis or just beneath it",
    photo: "dermal-fillers",
    say: { line: "We would sooner do too little", turn: "than too much." },
    facts: [
      { label: "Visit", value: "30 to 60 minutes" },
      { label: "Settles", value: "In about a week" },
      { label: "Lasts", value: "4 months to 2 years, by type" },
    ],
    helps: ["Hollow under-eyes", "Thin or dry lips", "Lines and creases", "Deep scars", "Facial contours"],
    steps: [
      { title: "Plan the shape", text: "We talk through what you would like to change, and what you would like to keep." },
      { title: "Place", text: "Gel is introduced through a fine needle in small, measured amounts." },
      { title: "Review", text: "You will see a difference straight away. The full effect takes about a week to settle." },
    ],
    know: [
      "The clinic uses FDA-approved fillers.",
      "Swelling and small bruises are common for a few days, so allow a week before a big event.",
      "Call us at once if you notice severe pain, blanching skin or any change in vision after filler.",
    ],
    questions: [
      { q: "Will it look natural?", a: "That is the aim. Each plan is drawn for your own face and expressions, and we would sooner do too little than too much." },
      { q: "How long does it last?", a: "From about 4 months to 2 years, depending on the filler and the area." },
    ],
    related: ["botox", "co2-laser-microneedling-rf", "prp"],
  },
];

/** The first appointment for anyone losing hair. Listed on its own because it is a diagnosis, not a treatment. */
export const assessment: Treatment = {
  slug: "hair-and-scalp-assessment",
  name: "Hair and scalp assessment",
  line: "Find the cause before choosing the treatment",
  search: {
    title: "Hair fall and scalp assessment in Kochi",
    description: "Hair falling or thinning? We examine your hair and scalp to find the cause first, from low iron to hormones, then choose the treatment. Vyttila, Kochi.",
  },
  summary:
    "Hair fall is a symptom. Low iron, hormones, thyroid changes, the months after childbirth, stress and recent illness can all cause it, and each needs a different answer.",
  areas: ["Hair"],
  layer: "follicle",
  depth: "Scalp and follicle",
  photo: "hair-scalp",
  say: { line: "Hair fall is a symptom.", turn: "We look for the cause." },
  facts: [
    { label: "Led by", value: "Dermatology and trichology" },
    { label: "Shedding lags the cause by", value: "8 to 12 weeks" },
    { label: "Bring", value: "Recent blood reports, if you have them" },
  ],
  helps: ["Sudden shedding", "Gradual thinning", "Hair fall after childbirth or illness", "Itching, flaking or a sore scalp"],
  steps: [
    { title: "Look back", text: "We ask what changed two to three months before the shedding began." },
    { title: "Look closely", text: "Your hair, hairline and scalp are examined. Blood tests are suggested only if they would change the plan." },
    { title: "Plan", text: "You leave knowing the likely cause and what to do next, whether or not that includes a procedure." },
  ],
  know: [
    "Shedding after illness or childbirth often settles once the trigger has passed.",
    "Patchy loss, pain or scarring on the scalp should be seen soon.",
  ],
  questions: [
    { q: "Why does it matter what happened three months ago?", a: "Hair does not fall at the moment something goes wrong. Shedding usually follows 8 to 12 weeks later, so the cause is often already behind you." },
    { q: "Will I need PRP?", a: "Not necessarily. Some causes need nutrition, medicine or simply time. We recommend PRP only where it is likely to help." },
  ],
  related: ["prp", "laser-hair-reduction", "mesotherapy"],
};

export const services: readonly Treatment[] = [assessment, ...treatments];
export const findService = (slug: string) => services.find((t) => t.slug === slug);
