import Link from "next/link";

interface Item {
  q: string;
  a: string;
  href?: string;
  link?: string;
}

/** Native details elements: keyboard, search-in-page and no-script all work without help. */
export function Accordion({ items, name }: { items: readonly Item[]; name: string }) {
  return (
    <div className="accordion">
      {items.map((item) => (
        <details key={item.q} name={name}>
          <summary>
            <span>{item.q}</span>
            <svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="1.3" aria-hidden>
              <path d="M0 9h18" />
              <path d="M9 0v18" className="accordion-bar" />
            </svg>
          </summary>
          <div className="accordion-body">
            <p className="max-w-[60ch]">{item.a}</p>
            {item.href && (
              <Link href={item.href} className="link mt-3 inline-block">
                {item.link}
              </Link>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
