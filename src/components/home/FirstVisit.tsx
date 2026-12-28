import Link from "next/link";
import type { ReactNode } from "react";
import { DepthPhoto } from "@/components/photo/DepthPhoto";
import { Arrow, Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { WhatsAppIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/Reveal";
import { clinic } from "@/content/clinic";
import { fullPhotos, type FullPhoto } from "@/content/full-photos";
import { greeting, whatsappLink } from "@/lib/whatsapp";
import { Scope } from "./Scope";

const ASKED = [
  { name: "What changed?", text: "Colour, texture, hair or comfort. Your own words are enough." },
  { name: "When did it start?", text: "Hair, for one, usually falls two to three months after its cause." },
  { name: "What have you tried?", text: "Bring the tubes. Some creams sold for glow contain steroids." },
  { name: "What would you like to be different?", text: "That shapes the plan as much as the diagnosis does." },
];

const PLAN = [
  { name: "The likely cause", text: "In plain words, and what else it could be." },
  { name: "Your options", text: "Including waiting, if that is better." },
  { name: "Time", text: "How many visits, and any recovery days." },
  { name: "Cost", text: "For each option, before you choose." },
];

/** Keeps "Dr" on the same line as the name that follows it. */
const together = (name: string) => name.replace(" ", "\u00a0");

/** Three full-screen photographs, one for each part of a first visit. On wide screens each slides over the last. */
export function FirstVisit() {
  return (
    <div className="first">
      <Part photo={fullPhotos.visitTalk} tone="light" side="right">
        <div className="first-copy">
          <Heading turn="Mostly listening.">Your first visit.</Heading>
          <Reveal>
            <h3 className="t-h3 first-step">You talk, we listen</h3>
            <p className="first-lead">Four questions come before anything else.</p>
            <Lines items={ASKED} />
            <Button href={whatsappLink(greeting)} tone="navy" icon={<WhatsAppIcon size={19} />}>
              Tell us on WhatsApp
            </Button>
          </Reveal>
        </div>
      </Part>

      <Part photo={fullPhotos.visitLook} tone="dark" side="both">
        <Scope>
          <Heading as="h3" size="h3" className="first-title" turn="Under two kinds of light.">
            We examine.
          </Heading>
          <p className="first-lead">
            A dermatoscope is a strong magnifier with a light of its own. We look closely at your skin, hair or scalp before suggesting anything, and ask for tests only when they would change the plan.
          </p>
        </Scope>
      </Part>

      <Part photo={fullPhotos.visitPlan} tone="light" side="left">
        <div className="first-copy">
          <Heading as="h3" size="h3" className="first-title" turn="You decide when to begin.">
            You get a plan.
          </Heading>
          <Reveal>
            <Lines items={PLAN} />
            <p className="first-led">
              The clinic is led by {together(clinic.doctors[0])} and {together(clinic.doctors[1])}, and was established under the auspices of {clinic.parent}.
            </p>
            <Link href="/about" className="group inline-flex min-h-11 items-center gap-2.5">
              <span className="link">About the clinic</span>
              <Arrow className="transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <p className="t-small first-models">The people in these photographs are models.</p>
          </Reveal>
        </div>
      </Part>
    </div>
  );
}

function Part({ photo, tone, side, children }: { photo: FullPhoto; tone: "light" | "dark"; side: "left" | "right" | "both"; children: ReactNode }) {
  return (
    <section data-tone={tone} data-side={side} data-photo-track className="first-part">
      <div className="first-pin">
        <DepthPhoto photo={photo} />
      </div>
      <div className="wrap first-body">{children}</div>
    </section>
  );
}

function Lines({ items }: { items: readonly { name: string; text: string }[] }) {
  return (
    <dl className="first-lines">
      {items.map((item) => (
        <div key={item.name}>
          <dt>{item.name}</dt>
          <dd>{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}
