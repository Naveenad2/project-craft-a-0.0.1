import "react";

// Custom properties are allowed in `style` everywhere on this site.
declare module "react" {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
