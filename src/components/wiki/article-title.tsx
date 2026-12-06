import { useTranslations } from "next-intl";
import { Archive } from "lucide-react";

/** What the migration appended to the title of the text beside an old wiki's infobox. */
const LEGACY = /\s*\(från gamla wikin\)\s*$/;

/** The title without the migration's suffix, and whether it had it. */
export function splitLegacy(title: string): { name: string; legacy: boolean } {
  const name = title.replace(LEGACY, "");

  return { name: name || title, legacy: name !== title };
}

/**
 * An article's title; one that was migrated from the old wiki carries a small icon, with a tooltip, in place of the
 * suffix its title has.
 */
export function ArticleTitle({ title }: { title: string }) {
  const t = useTranslations("Articles");
  const { name, legacy } = splitLegacy(title);

  if (!legacy) {
    return <>{title}</>;
  }
  return (
    <>
      {name}
      <Archive
        className="text-muted-foreground ml-1.5 inline size-[0.85em] align-baseline"
        role="img"
        aria-label={t("fromOldWiki")}
      >
        <title>{t("fromOldWiki")}</title>
      </Archive>
    </>
  );
}
