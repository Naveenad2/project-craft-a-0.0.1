/**
 * Photographs, all free-licence images from Pexels. The people shown are models, not patients.
 * `focus` is the object-position used when a crop is needed.
 */
export interface Photo {
  id: number;
  src: string;
  width: number;
  height: number;
  alt: string;
  focus?: string;
}

const photo = (id: number, name: string, size: readonly [number, number], alt: string, focus?: string): Photo => ({
  id,
  src: `/images/${name}.webp`,
  width: size[0],
  height: size[1],
  alt,
  focus,
});

export const photos = {
  // one per service
  "laser-hair": photo(37079563, "treatments/laser-hair", [1500, 2667], "A gloved hand guiding a laser handpiece over skin covered with clear gel", "50% 46%"),
  "co2-microneedling": photo(34302340, "treatments/co2-microneedling", [1500, 2000], "Golden light raking across skin, picking out its fine texture", "62% 36%"),
  "laser-skin-toning": photo(14438367, "treatments/laser-skin-toning", [1800, 1201], "Gloved hands passing a slim handpiece over the face of a person lying down", "58% 50%"),
  hydrafacial: photo(18209809, "treatments/hydrafacial", [1500, 2249], "A practitioner holding a glowing handpiece to a person’s face, with the machine behind", "42% 62%"),
  electrosurgery: photo(5701545, "treatments/electrosurgery", [1500, 2250], "A magnifying glass held over a mole on a person’s forearm", "46% 42%"),
  "dermal-fillers": photo(27666913, "treatments/dermal-fillers", [1500, 2250], "A fine needle held beside a person’s lips while a gloved hand steadies the chin", "50% 42%"),
  mesotherapy: photo(5069612, "treatments/mesotherapy", [1500, 2250], "A handpiece resting on the forehead of a person wearing a white headband", "52% 34%"),
  "chemical-peel": photo(14996840, "treatments/chemical-peel", [1500, 2248], "A green peel being brushed over a person’s face", "50% 40%"),
  botox: photo(34220539, "treatments/botox", [1500, 2667], "Gloved hands placing a small injection in a person’s forehead", "50% 46%"),
  prp: photo(8442021, "treatments/prp", [1800, 1202], "A rack of blood sample tubes beside a centrifuge, seen from above", "72% 50%"),
  "hair-scalp": photo(9755382, "treatments/hair-scalp", [1800, 1201], "Hands holding a comb and a small tangle of fallen hair", "66% 60%"),

  // home and about
  skin: photo(7479540, "home/skin", [1500, 2250], "Brown skin in very close view, every fold in focus", "50% 50%"),
  hair: photo(5301566, "home/hair", [1500, 2250], "Long, straight dark hair seen from behind", "50% 34%"),
  body: photo(16032366, "home/body", [1500, 2250], "A laser handpiece moving across skin with cooling gel", "50% 50%"),
  examination: photo(7446660, "home/examination", [1800, 1200], "A practitioner using a tablet camera to look closely at a person’s face", "50% 50%"),

  // the names behind the clinic's name, and the opening portrait
  p7: photo(17184889, "people/p7", [1500, 1000], "A person in a bright pink sari with long curly hair", "64% 40%"),
  hero: photo(3768163, "hero/portrait", [1600, 2400], "A person with closed eyes and dark hair, face raised to a band of sunlight"),

  // journal
  gel: photo(6496467, "journal/gel", [1500, 1875], "Air bubbles in clear blue gel"),
  lines: photo(7479561, "journal/lines", [1500, 2250], "Close view of the fine lines in a person’s skin"),
} as const satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof photos;
export const getPhoto = (key: string): Photo => photos[key as PhotoKey];
