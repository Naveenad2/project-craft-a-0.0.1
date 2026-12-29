export type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "list"; items: readonly string[] }
  | { type: "steps"; items: readonly { title: string; text: string }[] }
  | { type: "note"; text: string }
  | { type: "figure"; figure: "shedding-lag" | "peel-depth" };

export interface Article {
  slug: string;
  title: string;
  /** Second half of the title, set in italic. */
  turn?: string;
  intro: string;
  /** What people type when they look for this, and the lines shown under it in search results. */
  search: { title: string; description: string };
  published: string;
  updated: string;
  photo: string;
  topic: string;
  body: readonly Block[];
  sources: readonly { label: string; href: string }[];
  related: readonly string[];
}

export const articles: readonly Article[] = [
  {
    slug: "why-hair-falls-weeks-later",
    title: "Your hair is falling today.",
    turn: "The reason may be months old.",
    intro: "Shedding rarely starts when something goes wrong. It starts 8 to 12 weeks later, which is why the cause is so easy to miss.",
    search: {
      title: "Why hair falls 2 to 3 months after illness or stress",
      description: "Shedding usually starts 8 to 12 weeks after its cause: illness, childbirth, stress, low iron or a new medicine. What to look for, and when to see a doctor.",
    },
    published: "2026-12-28",
    updated: "2026-12-29",
    photo: "hair-scalp",
    topic: "Hair",
    body: [
      { type: "p", text: "Each hair on your head follows its own cycle. It grows for years, rests for a few months, then falls so a new one can take its place. On any day a small share of your hair is resting." },
      { type: "p", text: "A shock to the body can push many more hairs into the resting phase at once. Nothing seems to happen at first. Then, two or three months later, they all let go together. Doctors call this telogen effluvium." },
      { type: "figure", figure: "shedding-lag" },
      { type: "h", text: "What to look for in that window" },
      { type: "list", items: ["Low iron, low protein or a strict diet", "Hormonal changes, including stopping or starting the pill", "Thyroid changes", "The months after childbirth", "A stretch of heavy stress", "Fever, surgery or another recent illness", "A new medicine"] },
      { type: "h", text: "What usually happens next" },
      { type: "p", text: "When the trigger has passed, shedding of this kind often settles without a procedure. New hair grows from the same follicles, though it takes months to reach a length you will notice." },
      { type: "p", text: "If shedding goes on, or your parting is slowly widening, something else may be involved. Pattern thinning, for example, needs a different plan, and starting early helps." },
      { type: "note", text: "See a doctor soon if hair is falling in patches, or if your scalp is painful, scaly or scarred." },
      { type: "h", text: "Before your appointment" },
      { type: "list", items: ["Write down when the shedding began, then count back three months", "Bring recent blood reports", "List your medicines and supplements", "Come with your hair as it normally is, without heavy oil or styling products"] },
    ],
    sources: [
      { label: "DermNet: Telogen effluvium", href: "https://dermnetnz.org/topics/telogen-effluvium" },
    ],
    related: ["hair-and-scalp-assessment", "prp"],
  },
  {
    slug: "hydrafacial-aftercare",
    title: "The first week",
    turn: "after a HydraFacial.",
    intro: "There is no recovery time, but your skin has just been exfoliated. A few simple habits help the result last.",
    search: {
      title: "HydraFacial aftercare: the first week, day by day",
      description: "When you can wear make-up, exercise and use acids again after a HydraFacial, and the signs that mean you should call the clinic.",
    },
    published: "2026-12-28",
    updated: "2026-12-29",
    photo: "gel",
    topic: "Skin",
    body: [
      { type: "p", text: "You can go back to work straight after a HydraFacial. For the next few days your skin is fresh and a little more sensitive than usual, so treat it gently." },
      { type: "steps", items: [
        { title: "Day 1", text: "Leave make-up off for 24 hours so your skin can absorb the serums. Keep your hands away from your face." },
        { title: "Days 1 and 2", text: "Use a gentle, hydrating cleanser. No acids, retinoids or scrubs. Avoid very hot showers and exercise that makes you sweat heavily." },
        { title: "Days 1 to 7", text: "Moisturise twice a day. Wear a broad-spectrum sunscreen of SPF 30 or higher and stay out of strong sun. Leave peels and laser for another week." },
      ] },
      { type: "h", text: "Keep the routine short" },
      { type: "p", text: "Cleanse, moisturise, protect. This is not the week to try something new. If your skin reacts you will want to know why, and one change at a time makes that possible." },
      { type: "note", text: "Mild pinkness should fade within a day. If redness, burning or swelling gets worse instead of better, call us." },
    ],
    sources: [],
    related: ["hydrafacial", "mesotherapy"],
  },
  {
    slug: "chemical-peels-by-depth",
    title: "Chemical peels,",
    turn: "explained by depth.",
    intro: "Superficial, medium and deep are not marketing words. They describe how far a peel travels, and depth decides both the result and the recovery.",
    search: {
      title: "Superficial, medium and deep chemical peels explained",
      description: "How far each chemical peel travels into the skin, what it can help with, how long recovery takes, and why skin tone changes the plan.",
    },
    published: "2026-12-28",
    updated: "2026-12-29",
    photo: "chemical-peel",
    topic: "Skin",
    body: [
      { type: "p", text: "A peel loosens the bonds between skin cells so the treated layer sheds and new skin takes its place. The stronger the solution and the longer it stays on, the deeper it goes." },
      { type: "figure", figure: "peel-depth" },
      { type: "h", text: "Superficial" },
      { type: "p", text: "Stays within the epidermis. It suits dullness, uneven texture and light pigmentation. You may see fine flaking for a few days, or nothing at all." },
      { type: "h", text: "Medium" },
      { type: "p", text: "Reaches into the upper dermis. It is used for sun spots, some acne scars and moderate lines. Expect several days of peeling." },
      { type: "h", text: "Deep" },
      { type: "p", text: "Goes further into the dermis, for deep lines and severe sun damage. Recovery is longer and the risks are higher, so it is used rarely and with great care on deeper skin tones." },
      { type: "h", text: "Why your skin tone changes the plan" },
      { type: "p", text: "Skin with more melanin is more likely to mark after irritation. A gentle peel repeated a few times is often safer than one strong peel, and it can reach the same place." },
      { type: "note", text: "Use sunscreen every day after any peel. New skin burns and darkens easily." },
    ],
    sources: [
      { label: "StatPearls: Chemical peels", href: "https://www.ncbi.nlm.nih.gov/books/NBK547752/" },
    ],
    related: ["chemical-peel", "laser-skin-toning"],
  },
  {
    slug: "laser-toning-step-by-step",
    title: "What happens",
    turn: "in a laser toning session.",
    intro: "Laser toning is quick, and most of the work is in the preparation. Here is a visit from start to finish.",
    search: {
      title: "What happens in a laser toning session, step by step",
      description: "A laser toning visit from start to finish: working out the pigment, eye protection, the carbon layer, quick pulses and the sunscreen that follows.",
    },
    published: "2026-12-28",
    updated: "2026-12-29",
    photo: "laser-skin-toning",
    topic: "Laser",
    body: [
      { type: "steps", items: [
        { title: "We work out what the pigment is", text: "Tan, freckles and melasma can look alike. They sit at different depths and respond differently, so this decides whether laser is right for you at all." },
        { title: "Your skin is cleaned and your eyes are covered", text: "Everyone in the room wears eye protection made for the laser being used." },
        { title: "For a carbon peel, carbon goes on first", text: "A thin layer settles into the pores and is left for a few minutes to dry." },
        { title: "The laser passes over in quick pulses", text: "You will hear a light tapping and feel warmth. Settings are adjusted as we go." },
        { title: "Sunscreen goes on before you leave", text: "Pigment that has been broken up takes weeks to clear. Sun during that time can undo the work." },
      ] },
      { type: "h", text: "How it works" },
      { type: "p", text: "Each pulse is extremely short. Pigment absorbs the energy and shatters into fine particles, which your body then clears. The tissue around it is barely heated." },
      { type: "h", text: "What to expect" },
      { type: "p", text: "Change is gradual and builds over a series of sessions. Tan and dullness respond soonest. Melasma needs patience: it can be controlled well, but it tends to return with sun and hormonal change." },
    ],
    sources: [
      { label: "DermNet: Nd:YAG laser treatment", href: "https://dermnetnz.org/topics/ndyag-laser-treatment" },
    ],
    related: ["laser-skin-toning", "chemical-peel"],
  },
  {
    slug: "understanding-dark-patches",
    title: "Dark patches:",
    turn: "what causes them, and what helps.",
    intro: "Hyperpigmentation is one of the most common reasons people see a dermatologist, and one of the easiest to treat wrongly.",
    search: {
      title: "Dark patches on skin: causes, and what helps",
      description: "Sun, hormones, inflammation and some medicines can all darken skin. What helps, from daily sunscreen to peels and laser, and which creams to be careful with.",
    },
    published: "2026-12-28",
    updated: "2026-12-29",
    photo: "lines",
    topic: "Skin",
    body: [
      { type: "p", text: "Skin darkens when it makes more melanin than usual in one place. That can happen for several reasons, and the right treatment depends on which one is yours." },
      { type: "h", text: "Common causes" },
      { type: "list", items: ["Sun exposure, over years or in a single season", "Hormones, including pregnancy and the pill, which can trigger melasma", "Inflammation: marks left after acne, eczema, insect bites or picking", "Some medicines"] },
      { type: "h", text: "What helps" },
      { type: "steps", items: [
        { title: "Sunscreen, every day", text: "Without it, nothing else lasts. Choose broad-spectrum, SPF 30 or higher, and reapply when you are outdoors." },
        { title: "Creams on prescription", text: "Retinoids, vitamin C and pigment-reducing creams can fade patches over months. Some must not be used for long, so follow your dermatologist’s plan." },
        { title: "Peels", text: "Superficial peels speed up the shedding of pigmented cells." },
        { title: "Laser", text: "Breaks pigment into smaller particles. It works best once the skin has been prepared with sunscreen and creams." },
      ] },
      { type: "note", text: "Be careful with fairness creams bought over the counter. Some contain strong steroids that thin the skin and make pigmentation worse." },
      { type: "p", text: "The goal is an even version of your own skin tone. That is a realistic aim, and a healthy one." },
    ],
    sources: [],
    related: ["laser-skin-toning", "chemical-peel", "hydrafacial"],
  },
];

export const findArticle = (slug: string) => articles.find((a) => a.slug === slug);

/** Both halves of the title as one line, without the full stop. */
export const fullTitle = ({ title, turn }: Article) => [title, turn].filter(Boolean).join(" ").replace(/\.$/, "");

/** Reading time from the words on the page, at 200 words a minute. */
export function readingMinutes(article: Article) {
  const words = JSON.stringify(article.body).split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}
