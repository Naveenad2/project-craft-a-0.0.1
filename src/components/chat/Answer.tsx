import Link from "next/link";
import type { ReactNode } from "react";
import { linkKind } from "@/lib/assistant/links";

/** A link or bold run that has not finished arriving stays hidden until it has. */
const settle = (text: string) => text.replace(/\[[^\]]*(?:\](?:\([^)]*)?)?$/, "").replace(/\*\*[^*]*$/, "");

function inline(text: string, onFollow: () => void): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let from = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > from) out.push(text.slice(from, match.index));
    from = match.index + match[0].length;
    const [, label, href, strong] = match;
    if (strong) {
      out.push(<strong key={match.index}>{strong}</strong>);
      continue;
    }
    const kind = linkKind(href);
    if (kind === "page")
      out.push(
        <Link key={match.index} href={href} className="link" onClick={onFollow}>
          {label}
        </Link>,
      );
    else if (kind)
      out.push(
        <a key={match.index} href={href} className="link whitespace-nowrap" {...(kind === "whatsapp" ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {label}
        </a>,
      );
    // An address we do not recognise is shown as words only.
    else out.push(label);
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}

/** Paragraphs, lists, bold and links to this site: everything an answer needs and nothing more. */
export function Answer({ text, writing, onFollow }: { text: string; writing: boolean; onFollow: () => void }) {
  const blocks = (writing ? settle(text) : text).split(/\n+/).filter((line) => line.trim());
  const out: ReactNode[] = [];
  let items: ReactNode[] = [];
  const flush = () => {
    if (items.length) out.push(<ul key={`list-${out.length}`}>{items}</ul>);
    items = [];
  };
  blocks.forEach((line, i) => {
    const bullet = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
    if (bullet) items.push(<li key={i}>{inline(bullet[1], onFollow)}</li>);
    else {
      flush();
      out.push(<p key={i}>{inline(line.replace(/^#+\s*/, ""), onFollow)}</p>);
    }
  });
  flush();
  return <>{out}</>;
}
