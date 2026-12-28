
import { Closer } from "@/components/home/Closer";
import { Descent } from "@/components/home/Descent";
import { EverySkin } from "@/components/home/EverySkin";
import { FirstVisit } from "@/components/home/FirstVisit";
import { Hero } from "@/components/home/Hero";
import { Questions } from "@/components/home/Questions";
import { SkinMap } from "@/components/home/SkinMap";
import { TreatmentIndex } from "@/components/home/TreatmentIndex";
import { Triad } from "@/components/home/Triad";
import { Visit } from "@/components/home/Visit";

export default function Home() {
  return (
    <>
      <Hero />
      <Triad />
      <Closer />
      <Descent />
      <SkinMap />
      <TreatmentIndex />
      <EverySkin />
      <FirstVisit />
      <Questions />
      <Visit />
    </>
  );
}
