import type { Metadata } from "next";
import { photographers } from "@/content/credits";
import { clinic } from "@/content/clinic";
import { shareImage } from "@/lib/share";

const description = "The photographers whose pictures appear on this site, and the open work it is built with.";

export const metadata: Metadata = {
  title: "Credits",
  description,
  alternates: { canonical: "/credits" },
  openGraph: { type: "website", siteName: clinic.name, locale: "en_IN", title: "Credits", description, url: "/credits", images: shareImage("home") },
};

export default function CreditsPage() {
  return (
    <section data-tone="light" className="bg-mist pt-[calc(var(--header)+clamp(2rem,7svh,5rem))] pb-[var(--section)]">
      <div className="wrap">
        <h1 className="t-display">
          Credits. <em className="turn">With thanks.</em>
        </h1>
        <div className="prose">
          <p>
            The photographs come from Pexels and are used under its free licence. The people in them are models. They are not patients, and they are not members of the clinic’s team. Some pictures have been cropped, relit or given more background, and none has been changed to suggest a result.
          </p>
          <h2>Photographers</h2>
          <ul className="credit-list">
            {photographers.map(({ name, ids }) => (
              <li key={name}>
                <span>{name}</span>
                <span className="credit-links">
                  {ids.map((id, i) => (
                    <a key={id} className="link" href={`https://www.pexels.com/photo/${id}/`} target="_blank" rel="noopener noreferrer" aria-label={`Photograph ${i + 1} by ${name} on Pexels`}>
                      {ids.length > 1 ? `Photo ${i + 1}` : "Photo"}
                    </a>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <h2>Models</h2>
          <p>
            The head on the skin map is based on the ICT Face Model Light by the USC Institute for Creative Technologies, under the{" "}
            <a className="link" href="/models/LICENSE.txt">
              MIT licence
            </a>
            . Depth in the photographs was estimated with Depth Anything V2 Small, under the Apache 2.0 licence. The cross-section of skin and the dermatoscope were made for this site.
          </p>
          <h2>The map</h2>
          <p>
            Map data ©{" "}
            <a className="link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
              OpenStreetMap contributors
            </a>
            , with building outlines from Google Open Buildings and Microsoft, all under the{" "}
            <a className="link" href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">
              Open Database Licence
            </a>
            . The{" "}
            <a className="link" href="/models/neighbourhood.json">
              simplified copy
            </a>{" "}
            behind the model is free to reuse on the same terms. Imperial Amity was drawn for this site, and most of the heights around it are estimates.
          </p>
          <h2>Type</h2>
          <p>Text is set in Inter Tight and Instrument Serif, both under the SIL Open Font Licence.</p>
        </div>
      </div>
    </section>
  );
}
