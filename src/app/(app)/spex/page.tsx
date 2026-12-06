import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { SpexCard } from "@/components/wiki/spex-card";
import { getViewer } from "@/lib/wiki/viewer.server";
import { getSpexBrowse } from "@/lib/wiki/wiki.server";
import { publicMetadata } from "@/lib/wiki/metadata.server";
import { groupBy } from "@/utils/wiki";
import { SortControl } from "@/components/sort-control";
import { parseSort, type SortChoice, sortItems } from "@/utils/sorting";
import { LinkSegments } from "@/components/link-tabs";
import { parseShown, SHOWN, shownHref } from "@/utils/spex-filter";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const FIELDS = ["year", "title"] as const;
const DEFAULT: SortChoice<(typeof FIELDS)[number]> = { field: "year", dir: "asc" };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Browse");

  return publicMetadata(t("title"), t("description"));
}

/**
 * Every spex with a published page (and, for authors, the others), with the categories to browse by: by year in
 * decades, or by title in one list, either way round as the visitor picks.
 */
export default async function BrowsePage({ searchParams }: Props) {
  const [t, ts, data, viewer, params] = await Promise.all([
    getTranslations("Browse"),
    getTranslations("Sort"),
    getSpexBrowse(),
    getViewer(),
    searchParams,
  ]);
  const sort = parseSort(params, FIELDS, DEFAULT);
  const shown = parseShown(params);
  // The server lists every spex, as base data; the pages of unpublished ones are for authors only. Originals only
  // unless the visitor asks for revivals too (?show=all) or only (?show=revivals).
  const visible = (data?.spexAll ?? []).filter(
    (s) => !s.retired && (s.published || viewer.author) && (shown === "all" || (shown === "revivals") === s.revival)
  );
  const spex =
    sort.field === "year"
      ? sortItems(
          visible,
          sort.dir,
          (s) => s.year,
          (s) => s.title
        )
      : sortItems(
          visible,
          sort.dir,
          (s) => s.title,
          (s) => s.year
        );
  const decades = sort.field === "year" ? groupBy(spex, (s) => `${s.year.slice(0, 3)}0`) : [];

  return (
    <Page
      variant="content"
      className="mx-auto w-full max-w-7xl"
    >
      <PageHeader
        title={t("title")}
        description={t("description")}
      />
      <div className="space-y-3">
        {(data?.spexCategories ?? []).length > 0 && (
          <nav
            aria-label={t("categories")}
            className="flex flex-wrap gap-2"
          >
            {(data?.spexCategories ?? []).map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.id}`}
                className="bg-secondary hover:text-link rounded-full px-3 py-1 text-sm"
              >
                {category.name}
              </Link>
            ))}
          </nav>
        )}
        {decades.length > 0 && (
          <nav
            aria-label={t("decades")}
            className="flex flex-wrap gap-2"
          >
            {decades.map(([decade]) => (
              <a
                key={decade}
                href={`#decade-${decade}`}
                className="border-border hover:border-primary hover:text-link rounded-full border px-3 py-1 text-sm"
              >
                {t("decade", { decade })}
              </a>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <LinkSegments
            label={t("show")}
            items={SHOWN.map((choice) => ({
              href: shownHref("/spex", params, choice),
              label: t(`shown.${choice}`),
              active: choice === shown,
            }))}
          />
          <SortControl
            path="/spex"
            params={params}
            current={sort}
            fallback={DEFAULT}
            fields={[
              { field: "year", label: ts("year") },
              { field: "title", label: ts("title") },
            ]}
          />
        </div>
      </div>
      {sort.field === "title" && (
        <div className="grid grid-cols-3 gap-2 sm:gap-4 md:grid-cols-4 xl:grid-cols-6">
          {spex.map((s) => (
            <SpexCard
              key={s.id}
              spex={s}
            />
          ))}
        </div>
      )}
      {decades.map(([decade, list]) => (
        <section
          key={decade}
          id={`decade-${decade}`}
          className="scroll-mt-20 space-y-3"
        >
          <h2 className="wiki-heading text-xl font-semibold">{t("decade", { decade })}</h2>
          <div className="grid grid-cols-3 gap-2 sm:gap-4 md:grid-cols-4 xl:grid-cols-6">
            {list.map((s) => (
              <SpexCard
                key={s.id}
                spex={s}
              />
            ))}
          </div>
        </section>
      ))}
    </Page>
  );
}
