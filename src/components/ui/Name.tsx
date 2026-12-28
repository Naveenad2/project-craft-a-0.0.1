import { Fragment } from "react";

/** Keeps hyphenated words such as “Platelet-rich” on one line. */
export function Name({ children }: { children: string }) {
  return children.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      {word.includes("-") ? <span className="whitespace-nowrap">{word}</span> : word}
    </Fragment>
  ));
}
