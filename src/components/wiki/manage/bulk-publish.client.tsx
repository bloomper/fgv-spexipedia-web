"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Badge } from "@bloomper/fgv-web-ui/ui/badge";
import { Checkbox } from "@bloomper/fgv-web-ui/ui/checkbox";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { useDialogs } from "@bloomper/fgv-web-ui/shell/dialogs";
import { useSave } from "@/components/wiki/editor/use-save.client";
import { publishArticlesAction, publishSpexPagesAction } from "@/app/(app)/manage/actions.server";
import type { ActionResult } from "@/lib/graphql.server";

type Item = { id: string; href: string; label: string; detail?: string | null; revival?: boolean; members?: boolean };

/**
 * Unpublished spex pages (null when the viewer is no editor) and articles, each list with checkboxes to publish the
 * selected ones, or all of them, after a confirmation.
 */
export function BulkPublish({ spex, articles }: { spex: Item[] | null; articles: Item[] }) {
  const t = useTranslations("BulkPublish");

  if ((spex ?? []).length === 0 && articles.length === 0) {
    return (
      <DataEmpty
        title={t("none")}
        description={null}
      />
    );
  }
  return (
    <div className="space-y-8">
      {spex && spex.length > 0 && (
        <PublishList
          title={t("spexPages")}
          items={spex}
          confirmSelected={(count) => t("confirmSelected", { count })}
          publish={publishSpexPagesAction}
        />
      )}
      {articles.length > 0 && (
        <PublishList
          title={t("articles")}
          items={articles}
          confirmSelected={(count) => t("confirmArticles", { count })}
          publish={publishArticlesAction}
        />
      )}
    </div>
  );
}

function PublishList({
  title,
  items,
  confirmSelected,
  publish,
}: {
  title: string;
  items: Item[];
  confirmSelected: (count: number) => string;
  publish: (ids: string[] | null) => Promise<ActionResult<number>>;
}) {
  const t = useTranslations("BulkPublish");
  const { save, pending } = useSave();
  const { confirm } = useDialogs();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // Only what is still listed counts: a refresh leaves out what was published
  const chosen = items.filter((item) => selected.has(item.id)).map((item) => item.id);
  const allSelected = chosen.length === items.length;

  const run = async (ids: string[] | null, question: string) => {
    if (
      await confirm({
        title: question,
        description: t("confirmText"),
        confirmLabel: t("publish"),
      })
    ) {
      await save(() => publish(ids), {
        success: false,
        then: (count) => {
          toast.success(t("published", { count }));
          setSelected(new Set());
        },
      });
    }
  };

  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="wiki-heading mr-auto text-xl font-semibold">
          {title} <span className="text-muted-foreground text-sm tabular-nums">{items.length}</span>
        </h2>
        <Button
          size="sm"
          variant="outline"
          disabled={pending || chosen.length === 0}
          onClick={() => run(chosen, confirmSelected(chosen.length))}
        >
          <Send aria-hidden /> {t("publishSelected", { count: chosen.length })}
        </Button>
        <Button
          size="sm"
          disabled={pending}
          onClick={() => run(null, t("confirmAll", { count: items.length }))}
        >
          <Send aria-hidden /> {t("publishAll", { count: items.length })}
        </Button>
      </div>
      <ul className="divide-border border-border bg-card max-h-[36rem] divide-y overflow-y-auto rounded-lg border text-sm">
        <li className="flex items-center gap-3 px-3 py-2">
          <label className="text-muted-foreground flex items-center gap-2">
            <Checkbox
              checked={allSelected}
              indeterminate={!allSelected && chosen.length > 0}
              onCheckedChange={(checked) => setSelected(new Set(checked ? items.map((item) => item.id) : []))}
            />
            {t("selectAll")}
          </label>
        </li>
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center gap-3 px-3 py-2"
          >
            <Checkbox
              aria-label={t("select", { label: item.label })}
              checked={selected.has(item.id)}
              onCheckedChange={(checked) =>
                setSelected((current) => {
                  const next = new Set(current);

                  if (checked) {
                    next.add(item.id);
                  } else {
                    next.delete(item.id);
                  }
                  return next;
                })
              }
            />
            <Link
              href={item.href}
              className="hover:text-link font-medium"
            >
              {item.label}
            </Link>
            {item.revival && <Badge variant="secondary">{t("revival")}</Badge>}
            {item.members && <Badge variant="outline">{t("members")}</Badge>}
            {item.detail && <span className="text-muted-foreground text-xs">{item.detail}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
