"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EyeOff, Eye, RotateCcw } from "lucide-react";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { useDialogs } from "@bloomper/fgv-web-ui/shell/dialogs";
import { restoreRevisionAction, setRevisionHiddenAction } from "@/app/(app)/articles/actions.server";

/**
 * Restoring a revision (as a new one), and for authors hiding its text, e.g. one that named someone in a public article.
 * A text the article still shows is edited before it is hidden, and a hidden one is shown again before it is restored; the
 * server refuses both otherwise.
 */
export function RevisionActions({
  articleId,
  revisionId,
  hidden,
  latest,
  shown,
  author,
  editHref,
}: {
  articleId: string;
  revisionId: string;
  hidden: boolean;
  latest: boolean;
  /** Whether the article shows this text: the latest revision's, or an earlier one's with the same text. */
  shown: boolean;
  author: boolean;
  editHref: string;
}) {
  const t = useTranslations("Revisions");
  const router = useRouter();
  const { confirm } = useDialogs();
  const [pending, startTransition] = useTransition();
  const editFirst = shown && !hidden;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!latest && !hidden && (
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={async () => {
            if (
              !(await confirm({ title: t("restoreTitle"), description: t("restoreText"), confirmLabel: t("restore") }))
            ) {
              return;
            }
            startTransition(async () => {
              const result = await restoreRevisionAction(articleId, revisionId);

              if (result.ok) {
                toast.success(t("restored"));
                router.push(`/articles/${result.data.slug}`);
              } else {
                toast.error(result.message);
              }
            });
          }}
        >
          <RotateCcw aria-hidden /> {t("restore")}
        </Button>
      )}
      {author && (
        <Button
          variant="ghost"
          size="sm"
          disabled={pending || editFirst}
          aria-describedby={editFirst ? "edit-before-hiding" : undefined}
          onClick={() =>
            startTransition(async () => {
              const result = await setRevisionHiddenAction(revisionId, !hidden);

              if (result.ok) {
                router.refresh();
              } else {
                toast.error(result.message);
              }
            })
          }
        >
          {hidden ? <Eye aria-hidden /> : <EyeOff aria-hidden />} {hidden ? t("unhide") : t("hide")}
        </Button>
      )}
      {author && editFirst && (
        <p
          id="edit-before-hiding"
          className="text-muted-foreground text-xs"
        >
          {t("editBeforeHiding")}{" "}
          <Link
            href={editHref}
            className="text-link hover:text-link/80"
          >
            {t("editArticle")}
          </Link>
        </p>
      )}
    </div>
  );
}
