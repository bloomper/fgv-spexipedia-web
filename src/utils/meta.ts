/** How long a meta description may be before search engines cut it. */
export const META_DESCRIPTION_LENGTH = 155;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/**
 * The text of HTML from the server (a description or an article), for a meta description: tags dropped, entities
 * decoded, whitespace collapsed.
 */
export function htmlToText(html: string | null | undefined): string {
  if (!html) {
    return "";
  }

  return collapse(
    html
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]*>/g, " ")
      .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, name: string) => {
        if (name.startsWith("#")) {
          const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);

          return Number.isFinite(code) ? String.fromCodePoint(code) : entity;
        }

        return ENTITIES[name.toLowerCase()] ?? entity;
      })
  );
}

/**
 * Text for a meta description: whitespace collapsed and, if longer than `max`, cut at a word with an ellipsis.
 */
export function metaText(text: string | null | undefined, max = META_DESCRIPTION_LENGTH): string | undefined {
  const clean = collapse(text ?? "");

  if (!clean) {
    return undefined;
  }
  if (clean.length <= max) {
    return clean;
  }

  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  const words = space > max / 2 ? cut.slice(0, space) : cut;

  return `${words.replace(/[\s,.;:–—-]+$/, "")}…`;
}

/**
 * A meta description of a lead sentence (for a spex: its title, year and category) followed by a longer text when there
 * is one (its introduction), within `max`.
 */
export function leadDescription(
  lead: string,
  text: string | null | undefined,
  max = META_DESCRIPTION_LENGTH
): string | undefined {
  return metaText(`${lead} ${text ?? ""}`, max);
}

function collapse(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}
