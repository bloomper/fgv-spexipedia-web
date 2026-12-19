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
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import {
  FilterBar,
  FilterChoice,
  FilterReset,
  FilterSearch,
  FilterSelect,
} from "@bloomper/fgv-web-ui/shell/url-filters";
import { parseShown, SHOWN } from "@/utils/spex-filter";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const FIELDS = ["year", "title"] as const;
const DEFAULT: SortChoice<(typeof FIELDS)[number]> = { field: "year", dir: "asc" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const decadeOf = (year: string) => `${year.slice(0, 3)}0`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Browse");

  return publicMetadata(t("title"), t("metaDescription"));
}

/**
 * Every spex with a published page (and, for authors, the others), narrowed by text, category, decade and whether
 * revivals are shown, in the address: by year in decades, or by title in one list, either way round as the visitor
 * picks.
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
  const q = first(params.q)?.trim().slice(0, 100) || undefined;
  const category = data?.spexCategories.find((item) => item.id === first(params.category));
  const decade = /^\d{3}0$/.test(first(params.decade) ?? "") ? first(params.decade) : undefined;
  const visible = (data?.spexAll ?? []).filter(
    (s) =>
      !s.retired &&
      (s.published || viewer.author) &&
      (shown === "all" || (shown === "revivals") === s.revival) &&
      (!category || s.category?.id === category.id) &&
      (!decade || decadeOf(s.year) === decade) &&
      (!q || `${s.title} ${s.year}`.toLocaleLowerCase("sv").includes(q.toLocaleLowerCase("sv")))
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
  const decades = sort.field === "year" ? groupBy(spex, (s) => decadeOf(s.year)) : [];

  return (
    <Page variant="content">
      <PageHeader
        title={t("title")}
        actions={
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
        }
      />
      <FilterBar
        label={t("filters")}
        values={{
          q,
          category: category?.id,
          decade,
          show: shown === SHOWN[0] ? undefined : shown,
          sort: first(params.sort),
          dir: first(params.dir),
        }}
      >
        <FilterSearch
          name="q"
          label={t("search")}
        />
        <FilterSelect
          name="category"
          label={t("category")}
          allLabel={t("allCategories")}
          options={(data?.spexCategories ?? []).map((item) => ({ value: item.id, label: item.name }))}
        />
        <FilterSelect
          name="decade"
          label={t("decadeLabel")}
          allLabel={t("allDecades")}
          options={[...new Set((data?.spexAll ?? []).map((s) => decadeOf(s.year)))]
            .sort()
            .map((item) => ({ value: item, label: t("decade", { decade: item }) }))}
        />
        <FilterChoice
          name="show"
          label={t("show")}
          options={SHOWN.map((choice) => ({ value: choice, label: t(`shown.${choice}`) }))}
        />
        <FilterReset
          names={["q", "category", "decade", "show"]}
          label={t("resetFilters")}
        />
      </FilterBar>
      {category && (
        <p className="text-sm">
          <Link
            href={`/categories/${category.id}`}
            className="text-link hover:text-link/80"
          >
            {t("aboutCategory", { name: category.name })}
          </Link>
        </p>
      )}
      {spex.length === 0 && <DataEmpty title={t("none")} />}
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
