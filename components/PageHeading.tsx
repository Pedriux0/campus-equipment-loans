// The heading card at the top of every page (Figma design: "PageHeading"):
// a small monospace label, the page title and an optional intro line.
// Typed props via an interface. Server component: no JavaScript is sent.
import type { ReactNode } from "react";

interface PageHeadingProps {
  eyebrow: string; // e.g. "EQUIPMENT DEPOT / CATALOG"
  title: string;
  lede?: ReactNode; // optional intro under the title
  children?: ReactNode; // optional extras (e.g. the tracking code above the title)
}

export default function PageHeading({ eyebrow, title, lede, children }: PageHeadingProps) {
  return (
    <header className="page-head">
      <p className="eyebrow">
        <span className="eyebrow__mark" aria-hidden="true" />
        {eyebrow}
      </p>
      {children}
      <h1 className="page__title">{title}</h1>
      {lede && <p className="page__lede">{lede}</p>}
    </header>
  );
}
