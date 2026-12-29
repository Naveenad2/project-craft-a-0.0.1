"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { clinic } from "@/content/clinic";
import { services } from "@/content/treatments";
import { greeting, whatsappLink } from "@/lib/whatsapp";

const DAYS = ["Any day", "Weekday", "Weekend"] as const;
const TIMES = ["Any time", "Morning", "Afternoon", "Evening"] as const;

/** Writes the message for the visitor and hands it to WhatsApp. Nothing is sent to, or kept by, this site. */
export function BookingForm({ about = "", as: Title = "h3" }: { about?: string; as?: "h2" | "h3" }) {
  const id = useId();
  const [name, setName] = useState("");
  const [concern, setConcern] = useState(about);
  const [note, setNote] = useState("");
  const [day, setDay] = useState<(typeof DAYS)[number]>(DAYS[0]);
  const [time, setTime] = useState<(typeof TIMES)[number]>(TIMES[0]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const when = [day, time].filter((v) => !v.startsWith("Any")).join(", ").toLowerCase();
    const lines = [
      `Hello Craft Aesthetic Labs, ${name.trim() ? `I’m ${name.trim()} and ` : ""}I would like to book a consultation.`,
      concern && `About: ${concern}`,
      note.trim() && `Details: ${note.trim()}`,
      `Best time for me: ${when || "any day, any time"}`,
    ].filter(Boolean);
    window.open(whatsappLink(lines.join("\n")), "_blank", "noopener");
  };

  return (
    <form className="book" action={`https://wa.me/${clinic.whatsapp}`} target="_blank" onSubmit={submit}>
      <input type="hidden" name="text" value={greeting} />
      <Title className="t-h3">Ask for a time that suits you</Title>
      <div className="mt-6 grid gap-6">
        <div>
          <label htmlFor={`${id}-name`}>Your name</label>
          <input id={`${id}-name`} className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor={`${id}-concern`}>What is it about?</label>
          <select id={`${id}-concern`} className="field select" value={concern} onChange={(e) => setConcern(e.target.value)}>
            <option value="">I’m not sure yet</option>
            {services.map((item) => (
              <option key={item.slug}>{item.name}</option>
            ))}
          </select>
        </div>
        <Choice legend="Which day?" name={`${id}-day`} options={DAYS} value={day} onChange={setDay} />
        <Choice legend="What time?" name={`${id}-time`} options={TIMES} value={time} onChange={setTime} />
        <div>
          <label htmlFor={`${id}-note`}>Anything we should know? (optional)</label>
          <textarea id={`${id}-note`} className="field resize-none" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>
      <div className="mt-7">
        <Button tone="navy" size="lg">
          Continue on WhatsApp
        </Button>
      </div>
      <p className="t-small mt-5 text-ink/75">This opens WhatsApp with your message ready to send. Nothing you type is stored on this site.</p>
    </form>
  );
}

interface ChoiceProps<T extends string> {
  legend: string;
  name: string;
  options: readonly T[];
  value: T;
  onChange(value: NoInfer<T>): void;
}

function Choice<T extends string>({ legend, name, options, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend className="mb-2.5">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="choice">
            <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} />
            <span className="chip">{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
