import type { ReactNode } from "react";

/**
 * A section of a spex page: an anchor for the rail, a serif heading with a subtitle, and its content.
 */
export function SpexSection({
  id,
  title,
  subtitle,
  children,
}: {
  id: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      data-section
      // The section bar has a line of its own, and one is enough: the first section, right below it, has none, and a
      // section one jumps to stops with its line behind the bar
      className="border-border/60 scroll-mt-[calc(7rem+var(--spex-edge,0px))] space-y-4 border-t pt-8 xl:scroll-mt-[calc(5rem+var(--spex-edge,0px))] max-xl:[[data-section-bar]+&]:scroll-mt-[calc(8.5rem+var(--spex-edge,0px))] max-xl:[[data-section-bar]+&]:border-t-0 max-xl:[[data-section-bar]+&]:pt-0"
    >
      <header className="space-y-1">
        <h2
          id={`${id}-heading`}
          className="wiki-heading text-foreground text-2xl font-semibold"
        >
          {title}
        </h2>
        {subtitle && <p className="text-link text-sm tracking-[0.18em] uppercase">{subtitle}</p>}
      </header>
      {children}
    </section>
  );
}
