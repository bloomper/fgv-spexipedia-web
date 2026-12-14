import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { withPolicyPage } from "@/utils/route.server";
import { Policies } from "@/utils/policy.server";
import { getUnresolvedCreditFilters, getUnresolvedCredits } from "@/lib/wiki/edit.server";
import { privateMetadata } from "@/lib/wiki/metadata.server";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { UnresolvedCredits } from "@/components/wiki/manage/unresolved-credits.client";
import { UnresolvedCreditFilters } from "@/components/wiki/manage/unresolved-credit-filters.client";
import { pageOf, pageSizeOf } from "@bloomper/fgv-web-ui/shell/pagination";

const DEFAULT_PAGE_SIZE = 50;

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Param = string | string[] | undefined;
type Props = {
  searchParams: Promise<{ page?: Param; size?: Param; q?: Param; kind?: Param; category?: Param }>;
};

/** The ids a filter in the address names, once each; others are left out. */
const ids = (param: Param) => [...new Set([param ?? []].flat().filter((value) => ID.test(value)))].slice(0, 50);

export async function generateMetadata(): Promise<Metadata> {
  return privateMetadata((await getTranslations("UnresolvedCredits"))("title"));
}

/**
 * Imported credits nobody has resolved yet (spec 5.3), for editors to resolve, a page at a time.
 */
export default async function UnresolvedCreditsPage({ searchParams }: Props) {
  return withPolicyPage(Policies.editor.requireEditor, async () => {
    const search = await searchParams;
    const page = pageOf(search.page);
    const pageSize = pageSizeOf(search.size, DEFAULT_PAGE_SIZE);
    const q = (typeof search.q === "string" ? search.q : "").trim().slice(0, 100);
    const kindIds = ids(search.kind);
    const categoryIds = ids(search.category);
    const filtered = Boolean(q || kindIds.length || categoryIds.length);
    const [t, data, filters] = await Promise.all([
      getTranslations("UnresolvedCredits"),
      getUnresolvedCredits(pageSize, (page - 1) * pageSize, { q, kindIds, categoryIds }),
      getUnresolvedCreditFilters(),
    ]);
    const total = data?.total ?? 0;
    const pages = Math.max(1, Math.ceil(total / pageSize));

    // Resolving the last credits of the last page, or an old link, leaves a page past the end: show the last one
    if (data && page > pages) {
      const params = new URLSearchParams({ page: String(pages), size: String(pageSize) });

      if (q) {
        params.set("q", q);
      }
      kindIds.forEach((id) => params.append("kind", id));
      categoryIds.forEach((id) => params.append("category", id));
      redirect(`/manage/credits?${params}`);
    }
    return (
      <Page
        variant="content"
        className="mx-auto w-full max-w-7xl"
      >
        <PageHeader
          title={t("title")}
          description={filtered ? t("descriptionFiltered", { count: total }) : t("description", { count: total })}
        />
        <UnresolvedCreditFilters
          q={q}
          kindIds={kindIds}
          categoryIds={categoryIds}
          kinds={filters?.kinds ?? []}
          categories={filters?.spexCategories ?? []}
        />
        <UnresolvedCredits
          data={data ?? { total: 0, credits: [] }}
          page={page}
          pageSize={pageSize}
          filtered={filtered}
        />
      </Page>
    );
  });
}
