import type { Treatment } from "@/content/treatments";

/** Aftercare drawn to scale: each bar is as long as the advice lasts, out of seven days. */
export function Week({ items, accent }: { items: NonNullable<Treatment["aftercare"]>; accent: string }) {
  return (
    <div className="week" style={{ "--accent": accent }}>
      <p className="week-days" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i}>{i === 0 ? "Day 1" : i + 1}</span>
        ))}
      </p>
      <ol>
        {items.map((item) => (
          <li key={item.when} style={{ "--days": item.days }}>
            <span className="week-bar" aria-hidden />
            <h3 className="font-[450]">{item.when}</h3>
            <p className="mt-1 max-w-[46ch] text-ink/80">{item.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
