/** What the migration appended to the title of the text beside an old wiki's infobox, to keep it apart from the spex. */
const LEGACY = /\s*\(från gamla wikin\)\s*$/;

/** The title without the migration's suffix, and whether it had it. */
export function splitLegacy(title: string): { name: string; legacy: boolean } {
  const name = title.replace(LEGACY, "");

  return { name: name || title, legacy: name !== title };
}

/**
 * An article's title as people read it: without the suffix the migration gave the text of an old wiki's spex page so
 * that its title does not clash with the spex and its redirects. The stored title keeps it (the address is made from it).
 */
export function ArticleTitle({ title }: { title: string }) {
  return <>{splitLegacy(title).name}</>;
}
