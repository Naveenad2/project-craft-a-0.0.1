import Link from "next/link";
import { BookingForm } from "@/components/booking/BookingForm";
import { DepthPhoto } from "@/components/photo/DepthPhoto";
import { TiltButton } from "@/components/photo/TiltButton";
import { Heading } from "@/components/ui/Heading";
import { clinic } from "@/content/clinic";
import { fullPhotos, type FullPhoto } from "@/content/full-photos";

interface Props {
  id?: string;
  /** On the contact page this is the page's own heading, and the first thing seen. */
  lead?: boolean;
  photo?: FullPhoto;
}

export function Visit({ id = "visit", lead = false, photo = fullPhotos.kochi }: Props) {
  return (
    <section id={id} tabIndex={-1} data-tone="dark" data-photo-track className="visit">
      <div className="visit-pin">
        <DepthPhoto photo={photo} first={lead} decorative />
      </div>
      <div className="wrap visit-body">
        <div className="visit-words">
          <div className="visit-head">
            <Heading as={lead ? "h1" : "h2"} className="lg:max-w-[11ch]" turn="Begin with a message.">
              Come and see us in Kochi.
            </Heading>
            {lead && <TiltButton />}
          </div>
          <div>
            <address className="t-lead not-italic">
              {clinic.address.lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
              <span className="block text-white/80">{clinic.address.landmark}</span>
            </address>
            <p className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
              <a className="link" href={`tel:${clinic.phone.dial}`}>
                {clinic.phone.display}
              </a>
              <a className="link" href={clinic.maps.link} target="_blank" rel="noopener noreferrer">
                Get directions
              </a>
              <Link className="link" href="/contact#find-us">
                See the building
              </Link>
            </p>
          </div>
        </div>
        <BookingForm as={lead ? "h2" : "h3"} />
      </div>
    </section>
  );
}
