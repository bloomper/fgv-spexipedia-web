import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { withPolicyPage } from "@/utils/route.server";
import { Policies } from "@/utils/policy.server";
import { Page, PageHeader } from "@bloomper/fgv-web-ui/shell/page-header";
import { DiffView } from "@/components/wiki/diff-view";
import { RevisionActions } from "@/components/wiki/editor/revision-actions.client";
import { getArticleHistory, getRevision } from "@/lib/wiki/wiki.server";
import { getViewer } from "@/lib/wiki/viewer.server";
import { privateMetadata } from "@/lib/wiki/metadata.server";
import { formatInstant } from "@/utils/format";
import { cn } from "@bloomper/fgv-web-ui/utils";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ revision?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await getArticleHistory(decodeURIComponent((await params).slug));

  return privateMetadata((await getTranslations("Revisions"))("historyOf", { title: article?.title ?? "" }));
}

/**
 * An article's revisions, newest first. One chosen is compared with the one before it, and can be restored; an author
 * can hide a revision's text once the article no longer shows it. Where a text was hidden while the article still showed it
 * (possible before), authors are told so.
 */
export default async function ArticleHistoryPage({ params, searchParams }: Props) {
  return withPolicyPage(Policies.app.requireAccess, async () => {
    const [{ slug }, { revision: chosenId }] = await Promise.all([params, searchParams]);
    const [t, article, viewer] = await Promise.all([
      getTranslations("Revisions"),
      getArticleHistory(decodeURIComponent(slug)),
      getViewer(),
    ]);

    if (!article) {
      notFound();
    }
    const chosen = article.history.find((revision) => revision.id === chosenId) ?? article.history[0];
    const current = article.history[0]?.body;
    const editHref = `/articles/${article.slug}/edit`;
    const hiddenButShown =
      viewer.author && article.history.some((revision) => revision.hidden && revision.body === current);
    const previous = chosen?.previousId ? await getRevision(chosen.previousId) : null;

    return (
      <Page variant="content">
        <PageHeader
          title={t("historyOf", { title: article.title })}
          actions={
            <Link
              href={`/articles/${article.slug}`}
              className="text-link hover:text-link/80 text-sm"
            >
              {t("backToArticle")}
            </Link>
          }
        />
        {hiddenButShown && (
          <p
            role="status"
            className="border-destructive/50 rounded-lg border px-3 py-2 text-sm"
          >
            {t("hiddenButShown")}{" "}
            <Link
              href={editHref}
              className="text-link hover:text-link/80"
            >
              {t("editArticle")}
            </Link>
          </p>
        )}
        <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
          <ol className="divide-border border-border bg-card divide-y rounded-lg border text-sm">
            {article.history.map((revision) => (
              <li key={revision.id}>
                <Link
                  href={`?revision=${revision.id}`}
                  aria-current={revision.id === chosen?.id ? "true" : undefined}
                  className={cn("hover:bg-accent block px-3 py-2", revision.id === chosen?.id && "bg-accent")}
                >
                  <span className="text-muted-foreground block text-xs">{formatInstant(revision.createdAt)}</span>
                  {revision.authorName && <span className="block">{revision.authorName}</span>}
                  {revision.comment && <span className="text-muted-foreground block italic">{revision.comment}</span>}
                  {revision.hidden && <span className="text-muted-foreground block text-xs">{t("hidden")}</span>}
                </Link>
              </li>
            ))}
          </ol>
          {chosen && (
            <div className="min-w-0 space-y-3">
              <RevisionActions
                articleId={article.id}
                revisionId={chosen.id}
                hidden={chosen.hidden}
                latest={chosen.id === article.history[0]?.id}
                shown={chosen.body != null && chosen.body === current}
                author={viewer.author}
                editHref={editHref}
              />
              {chosen.body == null ? (
                <p className="text-muted-foreground text-sm">{t("hiddenText")}</p>
              ) : (
                <DiffView
                  before={previous?.body ?? ""}
                  after={chosen.body}
                  labels={{ removed: t("removed"), added: t("added") }}
                />
              )}
            </div>
          )}
        </div>
      </Page>
    );
  });
}
