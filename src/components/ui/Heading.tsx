import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

interface Props {
  children: ReactNode;
  /** The answering half of the line, set in italic serif. */
  turn?: ReactNode;
  as?: "h1" | "h2" | "h3";
  size?: "display" | "h2" | "h3";
  className?: string;
  id?: string;
}

/** Two-part statements are how the clinic writes: a plain line, then its answer. */
export function Heading({ children, turn, as = "h2", size = "h2", className = "", id }: Props) {
  return (
    <Reveal as={as} kind="light" id={id} className={`t-${size} ${className}`}>
      {children}
      {turn && (
        <>
          {" "}
          <em className="turn">{turn}</em>
        </>
      )}
    </Reveal>
  );
}
