"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { CreditResolver } from "@/components/wiki/editor/credit-picker.client";
import { useSave } from "@/components/wiki/editor/use-save.client";
import { DataEmpty } from "@bloomper/fgv-web-ui/shell/data-empty";
import { resolveCreditAction } from "@/app/(app)/manage/actions.server";
import type { UnresolvedCreditsData } from "@/lib/wiki/edit.server";
import { groupBy } from "@/utils/wiki";
import { ServerPagination } from "@bloomper/fgv-web-ui/shell/server-pagination";

/**
 * Credits that an import brought as names nobody has resolved (spec 5.3), by spex, a page at a time: an editor picks
 * the spexare each means, or marks it as someone outside FGV. Until then the name is shown to editors only. A resolved
 * credit leaves the list, so the ones after it move up a place.
 */
export function UnresolvedCredits({
  data,
  page,
  pageSize,
  filtered = false,
}: {
  data: UnresolvedCreditsData;
  /** Whether the filters narrow the list, so that an empty one says that nothing matches. */
  filtered?: boolean;
  /** The page shown, counted from 1. */
  page: number;
  pageSize: number;
}) {
  const t = useTranslations("UnresolvedCredits");
  const { save, pending } = useSave();
  const pages = Math.max(1, Math.ceil(data.total / pageSize));

  if (data.credits.length === 0) {
    return <DataEmpty title={filtered ? t("noneMatch") : t("empty")} />;
  }
  return (
    <div className="space-y-6">
      {groupBy(data.credits, (credit) => credit.number.spex.id).map(([spexId, credits]) => (
        <section
          key={spexId}
          className="space-y-2"
        >
          <h2 className="wiki-heading text-xl font-semibold">
            <Link
              href={`/manage/spex/${spexId}#edit-numbers`}
              className="hover:text-link"
            >
              {credits[0].number.spex.title} ({credits[0].number.spex.year})
            </Link>
          </h2>
          <ul className="divide-border border-border bg-card divide-y rounded-lg border text-sm">
            {credits.map((credit) => (
              <li
                key={`${credit.number.id}-${credit.kind?.id}-${credit.position}`}
                className="flex flex-wrap items-center gap-2 px-3 py-2"
              >
                <Link
                  href={`/manage/spex/${spexId}#number-${credit.number.id}`}
                  className="hover:text-link font-medium"
                >
                  {credit.number.title}
                </Link>
                {credit.kind && <span className="text-muted-foreground">· {credit.kind.name}</span>}
                <span className="font-semibold">”{credit.name}”</span>
                <span className="ml-auto">
                  {credit.kind && (
                    <CreditResolver
                      name={credit.name}
                      disabled={pending}
                      onResolve={(value) =>
                        save(() => resolveCreditAction(credit.number.id, credit.kind!.id, credit.position, value), {
                          success: t("resolved"),
                        })
                      }
                    />
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <ServerPagination
        page={page}
        pageSize={pageSize}
        pages={pages}
      />
    </div>
  );
}

