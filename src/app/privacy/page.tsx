import type { Metadata } from "next";
import { clinic } from "@/content/clinic";
import { pageMeta } from "@/lib/seo";

const description = "What this site does with your information: what stays on your device, and what leaves it.";

export const metadata: Metadata = pageMeta({ path: "/privacy", title: "Privacy", description, image: "home" });

export default function PrivacyPage() {
  return (
    <section data-tone="light" className="bg-mist pt-[calc(var(--header)+clamp(2rem,7svh,5rem))] pb-[var(--section)]">
      <div className="wrap">
        <h1 className="t-display">
          Privacy. <em className="turn">In plain words.</em>
        </h1>
        <div className="prose">
          <p>You can read this whole site without telling us anything. It has no accounts, sets no cookies and uses no analytics or advertising trackers.</p>
          <h2>Booking</h2>
          <p>The booking form writes a message for you and opens it in WhatsApp. This site does not store or receive what you type. Once you press send in WhatsApp, the message goes to the clinic and WhatsApp’s own privacy terms apply.</p>
          <h2>The assistant</h2>
          <p>Questions you type into the chat are sent to this site’s server so they can be answered. When the AI assistant is switched on, the conversation is passed to Anthropic, the company behind Claude, which may keep it for up to 30 days. This site does not save it, and it disappears from the page when you reload.</p>
          <p>Please do not type your name, phone number or medical records into the chat. Message the clinic for that. The assistant gives general information and cannot diagnose.</p>
          <p>To prevent misuse, the server counts requests from each internet address and forgets the count shortly afterwards.</p>
          <h2>Maps</h2>
          <p>The map on the visit page is part of this site and asks nothing of anyone else. If you press “Get directions”, Google Maps opens and Google’s own privacy terms apply there.</p>
          <h2>On your device</h2>
          <p>Your browser remembers, until you close the tab, that you have seen the opening animation. Nothing else is kept.</p>
          <p>On a phone or tablet, the photographs lean as you tilt it. The page reads that movement only to draw them. It does not save it or send it anywhere. iPhones and iPads ask you first, and you can say no.</p>
          <h2>Hosting</h2>
          <p>Like every website, this one is delivered by a hosting company that may keep standard technical logs, such as internet addresses and the time of a request.</p>
          <h2>Questions</h2>
          <p>
            Call{" "}
            <a className="link" href={`tel:${clinic.phone.dial}`}>
              {clinic.phone.display}
            </a>{" "}
            or write to {clinic.name}, {clinic.address.street}, {clinic.address.locality} {clinic.address.postalCode}.
          </p>
          <p className="t-small text-ink/75">Last updated December 2026.</p>
        </div>
      </div>
    </section>
  );
}
