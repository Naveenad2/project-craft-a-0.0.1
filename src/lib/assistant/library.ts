import { clinic } from "@/content/clinic";
import { faqs } from "@/content/faqs";
import { findService, services, type Treatment } from "@/content/treatments";
import { whatsappLink } from "@/lib/whatsapp";
import type { Turn } from "./protocol";

/**
 * Answers without a language model, from the same words as the rest of the site.
 * Used when no Claude API credentials are set, and when the API cannot be reached.
 */

const clean = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f’']/g, "")
    .replace(/₂/g, "2")
    .replace(/[^\p{L}\p{N}%+ ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const page = (item: Treatment, label = item.name) => `[${label}](/treatments/${item.slug})`;
const write = (question: string) => whatsappLink(question ? `Hello Craft Aesthetic Labs, I have a question: ${question.slice(0, 300)}` : "Hello Craft Aesthetic Labs, I have a question.");
const phone = `[${clinic.phone.display}](tel:${clinic.phone.dial})`;

/** Most specific first: "laser hair" must win over "laser". */
const NAMES: readonly [slug: string, pattern: RegExp][] = [
  ["laser-hair-reduction", /\b(?:hair (?:removal|reduction|remove)|laser hair|remove (?:my |the )?(?:body |facial |unwanted )?hair|unwanted hair|(?:facial|body|lip|chin|arm|leg|underarm|chest|back) hair|under ?arms?|bikini|waxing|threading|diode)\b/],
  ["co2-laser-microneedling-rf", /\b(?:co2|micro ?needling|mnrf|rf|radio ?frequency|fractional|resurfacing|derma ?roller)\b/],
  ["hydrafacial", /\b(?:hydra ?facials?|hydro ?facials?|facials?|vortex)\b/],
  ["chemical-peel", /\b(?:chemical peels?|peels?|peeling|glycolic|tca)\b/],
  ["laser-skin-toning", /\b(?:toning|q ?switch(?:ed)?|carbon|hollywood)\b/],
  ["mesotherapy", /\bmeso(?:therapy)?\b/],
  ["prp", /\b(?:prp|platelets?|plasma|gfc)\b/],
  ["electrosurgery", /\b(?:electro ?surgery|electrocautery|cautery|warts?|skin tags?|moles?)\b/],
  ["botox", /\b(?:botox|botulinum|baby ?tox|anti ?wrinkle)\b/],
  ["dermal-fillers", /\b(?:fillers?|lip (?:job|augmentation|enhancement)|juvederm|hyaluronic)\b/],
  ["hair-and-scalp-assessment", /\b(?:hair (?:and scalp )?assessment|trichoscopy|trichologist|scalp (?:test|analysis|check))\b/],
];

/** What people say when they do not know the name of a treatment. */
const CONCERNS: readonly { match: RegExp; say: string; start: readonly string[] }[] = [
  { match: /\b(?:acne|pimple) (?:scars?|marks?|pits?)\b|\b(?:scars?|pits|pitted|boxcar|ice ?pick)\b/, say: "Scars begin in the dermis, so treatment has to reach it. They usually soften over a series and rarely vanish in one session.", start: ["co2-laser-microneedling-rf", "dermal-fillers"] },
  { match: /\bstretch ?marks?\b/, say: "Stretch marks sit in the dermis, where collagen is made. Newer marks tend to respond better than old, pale ones.", start: ["co2-laser-microneedling-rf"] },
  { match: /\btattoos?\b/, say: "Yes, tattoo removal is one of the things the toning laser is used for. How well it works depends on the ink, its depth and your skin tone, so we look at it first.", start: ["laser-skin-toning"] },
  { match: /\b(?:acne|pimples?|break ?outs?|zits?|mukhakuru)\b/, say: "Breakouts have different causes, and along the jaw they are often hormonal, so we treat the cause as well as the skin. A dermatologist should look first.", start: ["chemical-peel", "hydrafacial"] },
  { match: /\b(?:melasma|pigment(?:ation|ed)?|hyperpigmentation|dark (?:patch(?:es)?|spots?|marks?|skin patches)|daag|tan(?:ning|ned)?|freckles?|uneven (?:tone|skin)|blemish(?:es)?|discolou?ration)\b/, say: "Melasma, freckles and tan can look alike but behave differently, so the first step is finding out which one it is. Melasma can come back, so we plan for control.", start: ["laser-skin-toning", "chemical-peel"] },
  { match: /\b(?:fair(?:er|ness)?|whiten(?:ing)?|white skin|lighten(?:ing)?|brighter skin tone|glutathione)\b/, say: "We work towards even, healthy skin at your own tone, not a lighter one. If tan, dark patches or dullness are bothering you, those can be treated.", start: ["laser-skin-toning", "hydrafacial"] },
  { match: /\b(?:dandruff|itchy scalp|flak(?:y|ing) scalp|sore scalp)\b/, say: "An itchy, flaky or sore scalp has several possible causes, and it is worth having it looked at before trying more products.", start: ["hair-and-scalp-assessment"] },
  { match: /\bhair ?(?:fall|loss)\b|\bhair\b.{0,18}\b(?:fall\w*|shed\w*|thin\w*|coming out|breaking)\b|\blosing\b.{0,14}\bhair\b|\b(?:thinning|bald(?:ness|ing)?|receding|alopecia|parting|mudi|kozhich\w*|baal)\b/, say: "Hair fall is a symptom, and shedding usually starts 8 to 12 weeks after its cause. So the first step is an assessment, where we ask what changed two or three months ago.", start: ["hair-and-scalp-assessment", "prp"] },
  { match: /\b(?:dark circles?|under ?eyes?|eye ?bags?|hollow)\b/, say: "A tired look under the eyes can come from lost volume, pigment or thin skin, and each is handled differently. Where it is lost volume, a small amount of filler can soften the shadow.", start: ["dermal-fillers"] },
  { match: /\b(?:wrinkles?|crows? feet|frown|forehead lines?|expression lines?)\b/, say: "Lines made by movement are treated by relaxing the muscle beneath them. Lines from lost volume may need a different approach.", start: ["botox", "dermal-fillers"] },
  { match: /\b(?:fine lines?|age?ing|anti ?age?ing|sagging|loose skin)\b/, say: "Early lines often respond to gentle, repeated care. Deeper ones need treatment where collagen is made.", start: ["mesotherapy", "co2-laser-microneedling-rf", "botox"] },
  { match: /\b(?:pores?|black ?heads?|white ?heads?|congest(?:ed|ion)|oily)\b/, say: "Pores look larger when they are full, or when the skin around them loses firmness. Suction can clear them without squeezing.", start: ["hydrafacial", "chemical-peel"] },
  { match: /\b(?:dull(?:ness)?|glow(?:ing)?|dry(?:ness)?|dehydrated|tired skin|party|wedding|event|bride|bridal|function)\b/, say: "Dullness is often a build-up of dead cells at the surface, which responds to the lightest treatments. HydraFacial needs no recovery time, so it suits the days before an event.", start: ["hydrafacial", "chemical-peel"] },
  { match: /\b(?:thin lips?|lips?|jaw ?line|contour(?:ing)?|cheeks?|volume)\b/, say: "A soft gel can restore shape and volume. We plan it for your own face, and would sooner do too little than too much.", start: ["dermal-fillers"] },
  { match: /\b(?:razor (?:burn|bumps)|ingrown|shaving)\b/, say: "If shaving or waxing keeps irritating your skin, reducing the hair at the root can help.", start: ["laser-hair-reduction"] },
];

const URGENT = {
  emergency: /\b(?:cant|cannot|trouble|difficult(?:y)?|hard to|struggling to) breath|\bbreathless|\b(?:swollen|swelling)\b.{0,24}\b(?:face|lips?|tongue|throat|eyes?)\b|\b(?:face|lips?|tongue|throat)\b.{0,24}\b(?:swollen|swelling)\b|\b(?:vision|eyesight)\b.{0,30}\b(?:blur\w*|loss|lost|chang\w*|gone|double)\b|\b(?:blurr(?:y|ed)|double|lost) (?:my )?vision\b|\bcant see\b|\banaphyla/,
  call: /\b(?:severe|unbearable|extreme|terrible) pain\b|\bskin\b.{0,20}\b(?:turn(?:ed|ing)?|gone|going) (?:white|pale|blue|black|grey|purple)\b|\bblanch|\bblister\w*\b|\bpus\b|\binfect(?:ed|ion)\b|\bburn(?:t|ed)\b.{0,20}\b(?:laser|peel)\b/,
  soon: /\bmoles?\b.{0,40}\b(?:chang\w*|grow\w*|bleed\w*|bigger|itch\w*|dark\w*|shape|irregular)\b|\b(?:bleeding|changing|growing|irregular) moles?\b|\bhair\b.{0,30}\bpatch(?:es|y)?\b.{0,40}|\bbald patch\w*\b/,
};

type Topic = "cost" | "sessions" | "pain" | "aftercare" | "prepare" | "tone" | "pregnancy" | "lasting";
const TOPICS: readonly [Topic, RegExp][] = [
  ["cost", /\b(?:cost|costs|price|prices|pricing|charges?|rates?|fees?|how much|offers?|discounts?|packages?|emi|expensive|cheap|budget|ethra|kitna)\b/],
  ["pregnancy", /\b(?:pregnan\w*|breast ?feed\w*|nursing|expecting|trying for a baby)\b/],
  ["sessions", /\b(?:how many|sessions?|sittings?|number of (?:visits|times)|how often)\b/],
  ["tone", /\b(?:(?:dark|darker|deep|deeper|brown|dusky|indian|wheatish|black) (?:skin|complexion|tones?)|skin (?:tone|type|colou?r))\b/],
  ["pain", /\b(?:pain|painful|painless|hurts?|numb(?:ing)?|ouch|uncomfortable)\b/],
  ["lasting", /\b(?:how long|lasts?|lasting|permanent\w*|forever|duration|wear off|come back|grow back)\b/],
  ["aftercare", /\b(?:after ?care|afterwards?|after (?:a|an|the|my|getting|doing|having|treatment|laser|peel|hydra\w*|filler\w*|botox|prp|micro\w*)|recover\w*|heal(?:ing|s)?|downtime|down time|days? off|off work|make ?up|sunscreen|gym|exercise|swim\w*|wash(?:ing)?|redness|side effects?)\b/],
  ["prepare", /\b(?:prepar\w*|before (?:a|an|the|my|coming|treatment|laser|appointment)|what (?:should|do) i bring|bring)\b/],
];

const topicOf = (text: string) => TOPICS.find(([, pattern]) => pattern.test(text))?.[0];
const serviceIn = (text: string) => {
  const slug = NAMES.find(([, pattern]) => pattern.test(text))?.[0];
  return slug ? findService(slug) : undefined;
};

const PAIN: Record<string, string> = {
  hydrafacial: "Most people find it comfortable. It clears pores with gentle suction, so there is no squeezing.",
  "chemical-peel": "Expect tingling or warmth while the solution is on. Skin may feel tight afterwards.",
  "laser-skin-toning": "The pulses are very quick, and most people find them mild.",
  "co2-laser-microneedling-rf": "Numbing cream goes on first. You may feel pressure and warmth, and your skin can feel hot and look red afterwards.",
  mesotherapy: "The needles are very fine, and most of the sensation is a light prickling. Numbing cream can be used on sensitive areas.",
  prp: "You will feel a blood test, then small pricks from fine needles. Tell us if you are nervous about either.",
  "laser-hair-reduction": "Several modes and cooling keep discomfort low. Coarse hair and sensitive areas can feel sharper.",
  electrosurgery: "The area is numbed before anything is removed.",
  botox: "It is a few very small injections, so expect brief pricks and little more.",
  "dermal-fillers": "The gel goes in through a fine needle in small amounts. If you are nervous, ask us about numbing beforehand.",
  "hair-and-scalp-assessment": "No. We look closely at your hair and scalp. Blood tests are suggested only if they would change the plan.",
};

/** Questions and notes on a treatment page that speak to one topic. */
function about(item: Treatment, topic: Topic): string | null {
  const find = (pattern: RegExp) => {
    const question = item.questions.find(({ q }) => pattern.test(clean(q)));
    if (question) return question.a;
    const fact = item.facts.find(({ label }) => pattern.test(clean(label)));
    if (fact) return `${fact.label}: ${fact.value.charAt(0).toLowerCase()}${fact.value.slice(1)}.`;
    const notes = [...item.know, ...item.steps.map((step) => step.text)].filter((text) => pattern.test(clean(text)));
    return notes.length ? notes.slice(0, 2).join(" ") : null;
  };
  switch (topic) {
    case "pain":
      return PAIN[item.slug] ?? null;
    case "sessions":
      return find(/\b(?:how many sessions|sessions?|series)\b/);
    case "tone":
      return find(/\b(?:deeper skin tones?|skin tones?|skin types?|deep tones?)\b/);
    case "lasting":
      return find(/\b(?:how long|lasts?|effect|regrowth|come back|wears off|temporary)\b/);
    case "prepare":
      return find(/\b(?:bring|tell us|trimmed|avoid waxing)\b/);
    case "aftercare":
      if (item.aftercare) return item.aftercare.map((step) => `- **${step.when}:** ${step.text}`).join("\n");
      return find(/\b(?:recovery|settles?|redness|swelling|heal|scab|sunscreen|flak\w*|make up)\b/);
    default:
      return null;
  }
}

const faq = (pattern: RegExp) => faqs.find(({ q }) => pattern.test(q))!.a;
const GENERAL: Partial<Record<Topic, string>> = {
  sessions: faq(/how many sessions/i),
  tone: faq(/deeper skin/i),
  aftercare:
    "That depends on the treatment. HydraFacial and Botox need little or no recovery, though make-up should wait 24 hours after a HydraFacial. Fillers take about a week to settle. Microneedling RF and CO₂ laser can leave you red for a few days. Sunscreen matters after all of them.",
  pain: "It depends on the treatment. HydraFacial and laser toning are mild for most people, and numbing cream is used before needles or CO₂ laser. Tell us if you are nervous, and we will go at your pace.",
  prepare: "Bring any recent blood reports and a list of your medicines, supplements and allergies. For skin, come without make-up if you can. For hair, come with it as it normally is, without heavy oil or styling products.",
  lasting: "It varies by treatment. Botox wears off over months, fillers last from about 4 months to 2 years by type, and laser hair reduction slows regrowth over a course of sessions.",
};

/** Where the clinic is and when it is open. */
function placeAnswer(text: string, question: string): string | null {
  if (/\b(?:where|evide\w*|kahan|address|location|located|directions?|map|landmark|reach you|how (?:do i|to) (?:get|come)|parking|near)\b/.test(text))
    return `We are on the ${clinic.address.lines[0]}, ${clinic.address.lines[1]}, ${clinic.address.lines[2]}. Coming from Vyttila on NH 66, the building is on your left, just after Croma, and our floor is one below the top. The [map](/contact#find-us) shows both and has directions.`;
  if (/\b(?:open(?:ing)?|hours?|timings?|time ?table|clos(?:e|ed|ing)|sunday|today|tomorrow|holiday|weekend)\b/.test(text))
    return `Hours can change, so please confirm before you set out. Send us a [WhatsApp message](${write(question)}) or call ${phone} and we will tell you when we are in.`;
  return null;
}

/** Booking, the doctors, and how to reach a person. */
function clinicAnswer(text: string, question: string): string | null {
  if (/\b(?:book|booking|appointments?|consult(?:ation|ing)?|visit|slots?|schedule)\b/.test(text))
    return `You can ask for a time on [WhatsApp](${write(question || "I would like to book a consultation.")}), call ${phone}, or use the short form on the [visit page](/contact). Every treatment starts with a consultation.`;
  if (/\b(?:doctors?|dermatologists?|dr|physician|who (?:runs|treats|will)|qualified|experience)\b/.test(text))
    return `The clinic is led by ${clinic.doctors.join(" and ")}, and it was established under the auspices of ${clinic.parent}. To ask who is in on a given day, send a [WhatsApp message](${write(question)}).`;
  if (/\b(?:phone|number|call|contact|whats ?app|email|mail|instagram|human|person|someone|staff|talk to)\b/.test(text))
    return `Call ${phone}, or write to us on [WhatsApp](${write("")}), the same number. A person will reply there.`;
  if (/\b(?:are you (?:a )?(?:bot|robot|human|real|ai|doctor)|who are you|chatbot)\b/.test(text))
    return "I am an automated assistant, not a doctor. I can explain treatments, preparation and aftercare, and tell you how to reach the clinic.";
  return null;
}

const starters = (slugs: readonly string[]) => {
  const links = slugs.map((slug) => page(findService(slug)!));
  return links.length > 1 ? `Worth asking about: ${links.slice(0, -1).join(", ")} or ${links.at(-1)}.` : `Worth asking about: ${links[0]}.`;
};

export function answerFromLibrary(turns: readonly Turn[]): string {
  const question = turns.at(-1)?.text.trim() ?? "";
  const text = clean(question);

  if (/[\u0D00-\u0D7F]/.test(question))
    return `ക്ഷമിക്കണം, ഈ ചാറ്റ് ഇപ്പോൾ ഇംഗ്ലീഷിൽ മാത്രമേ മറുപടി നൽകൂ. നിങ്ങളുടെ ചോദ്യം [WhatsApp](${write(question)}) വഴി ഞങ്ങൾക്ക് അയയ്ക്കാം, അല്ലെങ്കിൽ ${phone} എന്ന നമ്പറിൽ വിളിക്കാം.`;
  if (/[\u0900-\u097F]/.test(question))
    return `माफ़ कीजिए, यह चैट अभी केवल अंग्रेज़ी में जवाब देती है। आप अपना सवाल [WhatsApp](${write(question)}) पर भेज सकते हैं या ${phone} पर कॉल कर सकते हैं।`;

  if (URGENT.emergency.test(text))
    return `Please get medical help now. Trouble breathing, swelling of the face or throat, or a change in vision needs the nearest emergency department, or a call to [112](tel:112). If this followed a treatment with us, call ${phone} on the way.`;
  if (URGENT.call.test(text)) return `Please don’t wait for a chat reply. Call the clinic now on ${phone}. If nobody answers and it is getting worse, go to the nearest emergency department.`;
  if (URGENT.soon.test(text))
    return `That should be looked at soon, before any treatment is planned. Please send a [WhatsApp message](${write(question)}) or call ${phone} and say what you have noticed, so we can see you early.`;

  const since = /\bafter (?:my |the |having )?(?:a )?(?:pregnan\w*|deliver\w*|child ?birth|baby)\b/.test(text) && !/\b(?:breast ?feed\w*|nursing)\b/.test(text);
  const topic = topicOf(since ? text.replace(/\bpregnan\w*/g, "") : text);
  const named = serviceIn(text);
  const concern = CONCERNS.find(({ match }) => match.test(text));
  // "How many sessions?" on its own is about whatever was being discussed.
  const earlier = topic && !named && !concern ? [...turns].slice(0, -1).reverse().map((turn) => serviceIn(clean(turn.text))).find(Boolean) : undefined;
  const item = named ?? earlier;

  if (topic === "cost") return `Cost depends on the area and the number of sessions, so we do not publish a price list. Tell us what you have in mind on [WhatsApp](${write(question)}) and we will tell you what to expect.`;
  if (topic === "pregnancy")
    return `${item?.slug === "botox" ? "Botox is not suitable during pregnancy or breastfeeding." : "Several treatments are best left until after pregnancy or breastfeeding, and others need adjusting."} Tell us before you book, and check with your own doctor too. You can ask us on [WhatsApp](${write(question)}).`;

  if (item && topic) {
    const found = about(item, topic) ?? GENERAL[topic];
    if (found) return `${topic === "aftercare" && item.aftercare ? `After ${item.name}:\n${found}\n` : `${found} `}\nMore on the ${page(item)} page.`;
  }
  // A named concern says more about what someone needs than a treatment heard of in passing.
  if (concern && !named) return `${concern.say} ${topic && GENERAL[topic] ? `${GENERAL[topic]} ` : ""}\n${starters(concern.start)}`;
  if (item) return `${item.summary}\nMore on the ${page(item)} page.`;

  const place = placeAnswer(text, question);
  if (place) return place;
  if (topic && GENERAL[topic]) return topic === "prepare" ? GENERAL[topic] : `${GENERAL[topic]}\nTell me which treatment you mean and I can be more exact.`;
  const clinical = clinicAnswer(text, question);
  if (clinical) return clinical;
  if (/\b(?:treatments?|services?|what (?:do|can) you (?:do|offer|treat)|laser|list)\b/.test(text))
    return `We treat skin, hair and body concerns: ${services
      .slice(0, 6)
      .map((service) => page(service))
      .join(", ")} and more. The full list is on the [treatments page](/treatments), from the surface down.`;
  if (/^(?:hi|hii+|hello|hey|good (?:morning|afternoon|evening)|namaste|namaskaram|vanakkam)\b/.test(text)) return "Hello. What would you like to know? You can ask about a treatment, a concern, aftercare or how to find us.";
  if (/\b(?:thanks?|thank you|thx|nandi|great|ok(?:ay)?|perfect|got it)\b/.test(text)) return "You’re welcome. If anything else comes to mind, ask here or on WhatsApp.";
  return `I don’t have a good answer to that. I can help with treatments, preparation, aftercare and finding the clinic. For anything else, send your question on [WhatsApp](${write(question)}) and a person will reply.`;
}
