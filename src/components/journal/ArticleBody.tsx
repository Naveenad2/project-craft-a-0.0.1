import type { Block } from "@/content/journal";
import { PeelDepth } from "./PeelDepth";
import { ShedLag } from "./ShedLag";

export function ArticleBody({ blocks }: { blocks: readonly Block[] }) {
  return (
    <div className="prose">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "p":
            return <p key={i}>{block.text}</p>;
          case "h":
            return <h2 key={i}>{block.text}</h2>;
          case "note":
            return (
              <aside key={i} className="prose-note">
                {block.text}
              </aside>
            );
          case "list":
            return (
              <ul key={i} className="prose-list">
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            );
          case "steps":
            return (
              <ol key={i} className="prose-steps">
                {block.items.map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </li>
                ))}
              </ol>
            );
          case "figure":
            return (
              <figure key={i} className="prose-figure">
                {block.figure === "shedding-lag" ? <ShedLag /> : <PeelDepth />}
              </figure>
            );
        }
      })}
    </div>
  );
}
