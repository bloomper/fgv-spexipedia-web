import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { withPolicyPage } from "@/utils/route.server";
import { Policies } from "@/utils/policy.server";
import { getUnresolvedCredits } from "@/lib/wiki/edit.server";
import { privateMetadata } from "@/lib/wiki/metadata.server";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { UnresolvedCredits } from "@/components/wiki/manage/unresolved-credits.client";
import { pageOf, pageSizeOf } from "@bloomper/fgv-web-ui/shell/pagination";

const DEFAULT_PAGE_SIZE = 50;

type Props = { searchParams: Promise<{ page?: string | string[]; size?: string | string[] }> };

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
    const [t, data] = await Promise.all([
      getTranslations("UnresolvedCredits"),
      getUnresolvedCredits(pageSize, (page - 1) * pageSize),
    ]);
    const total = data?.total ?? 0;
    const pages = Math.max(1, Math.ceil(total / pageSize));

    // Resolving the last credits of the last page, or an old link, leaves a page past the end: show the last one
    if (data && page > pages) {
      redirect(`/manage/credits?${new URLSearchParams({ page: String(pages), size: String(pageSize) })}`);
    }
    return (
      <Page
        variant="content"
        className="mx-auto w-full max-w-7xl"
      >
        <PageHeader
          title={t("title")}
          description={t("description", { count: total })}
        />
        <UnresolvedCredits
          data={data ?? { total: 0, credits: [] }}
          page={page}
          pageSize={pageSize}
        />
      </Page>
    );
  });
}
