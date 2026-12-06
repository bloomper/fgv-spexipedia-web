import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { withPolicyPage } from "@/utils/route.server";
import { Policies } from "@/utils/policy.server";
import { getUnpublished } from "@/lib/wiki/edit.server";
import { getViewer } from "@/lib/wiki/viewer.server";
import { privateMetadata } from "@/lib/wiki/metadata.server";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { BulkPublish } from "@/components/wiki/manage/bulk-publish.client";

export async function generateMetadata(): Promise<Metadata> {
  return privateMetadata((await getTranslations("BulkPublish"))("title"));
}

/**
 * Unpublished spex pages (for editors, who publish them) and articles (for authors), to publish several or all at
 * once, e.g. after a migration.
 */
export default async function BulkPublishPage() {
  return withPolicyPage(Policies.author.requireAuthor, async () => {
    const viewer = await getViewer();
    const [t, data] = await Promise.all([getTranslations("BulkPublish"), getUnpublished(viewer.editor)]);

    return (
      <Page
        variant="content"
        className="mx-auto w-full max-w-7xl"
      >
        <PageHeader
          title={t("title")}
          description={t("description")}
        />
        <BulkPublish
          spex={
            viewer.editor
              ? (data?.spex ?? []).map((s) => ({
                  id: s.id,
                  href: `/spex/${s.slug}`,
                  label: `${s.year} ${s.title}`,
                  detail: s.category?.name,
                  revival: s.revival,
                }))
              : null
          }
          articles={(data?.articles ?? []).map((article) => ({
            id: article.id,
            href: `/articles/${article.slug}`,
            label: article.title,
            members: article.visibility === "MEMBERS",
          }))}
        />
      </Page>
    );
  });
}
