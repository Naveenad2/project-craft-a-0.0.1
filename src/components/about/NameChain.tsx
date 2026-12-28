"use client";

import { useState } from "react";
import { PhotoChain } from "@/components/brand/PhotoChain";
import { photos } from "@/content/photos";

const CELLS = [
  { key: "craft", name: "Craft", line: "Care in the hands, and the hospital we came from", photo: { ...photos["laser-skin-toning"], focus: "50% 46%" } },
  { key: "aesthetic", name: "Aesthetic", line: "You, looking like yourself on a good day", photo: { ...photos.p7, focus: "50% 32%" } },
  { key: "labs", name: "Labs", line: "Cause, depth and dose, worked out before we begin", photo: { ...photos.gel, focus: "50% 50%" } },
] as const;

/** What each word in the name stands for, in the three cells of the logo. */
export function NameChain() {
  const [active, setActive] = useState(1);
  return <PhotoChain cells={CELLS} active={active} onChange={setActive} eager />;
}
