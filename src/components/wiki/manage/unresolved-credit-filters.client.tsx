"use client";

import { useEffect, useRef, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { Input } from "@bloomper/fgv-web-ui/ui/input";
import { DataFilter } from "@bloomper/fgv-web-ui/shell/data-filter";
import { useServerState } from "@bloomper/fgv-web-ui/hooks/use-server-state";

const SEARCH_DELAY = 400;

type Option = { id: string; name: string; retired: boolean };

/**
 * The filters of the unresolved credits, as the change log has them: a text (in the name, the number, the spex or its
 * year), credit kinds and spex categories. They live in the address, since the server pages through the list; a change
 * starts from the first page.
 */
export function UnresolvedCreditFilters({
  q,
  kindIds,
  categoryIds,
  kinds,
  categories,
}: {
  q: string;
  kindIds: string[];
  categoryIds: string[];
  kinds: Option[];
  categories: Option[];
}) {
  const t = useTranslations("UnresolvedCredits");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [text, setText] = useServerState(q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (changes: { q?: string; kind?: string[]; category?: string[] }) => {
    const params = new URLSearchParams(searchParams.toString());

    if ("q" in changes) {
      params.delete("q");
      if (changes.q) {
        params.set("q", changes.q);
      }
    }
    for (const key of ["kind", "category"] as const) {
      if (key in changes) {
        params.delete(key);
        changes[key]!.forEach((value) => params.append(key, value));
      }
    }
    params.delete("page");
    startTransition(() => router.replace(params.size ? `${pathname}?${params}` : pathname, { scroll: false }));
  };
  const searchFor = (value: string) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => go({ q: value.trim() }), SEARCH_DELAY);
  };
  // Retired ones are offered only while something still uses them, i.e. when they are chosen
  const options = (all: Option[], chosen: string[]) =>
    all
      .filter((option) => !option.retired || chosen.includes(option.id))
      .map((option) => ({ value: option.id, label: option.name }));
  const filtered = Boolean(q || kindIds.length || categoryIds.length);

  return (
    <div
      role="search"
      aria-label={t("filters")}
      className="flex flex-wrap items-center gap-2"
    >
      <div className="relative w-full sm:w-64">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input
          type="search"
          value={text}
          maxLength={100}
          onChange={(event) => searchFor(event.target.value)}
          placeholder={t("search")}
          aria-label={t("search")}
          className="h-8 pl-8"
        />
      </div>
      <DataFilter
        title={t("kind")}
        options={options(kinds, kindIds)}
        selectedValues={new Set(kindIds)}
        onSelect={(values) => go({ kind: [...values] })}
        onClear={() => go({ kind: [] })}
      />
      <DataFilter
        title={t("category")}
        options={options(categories, categoryIds)}
        selectedValues={new Set(categoryIds)}
        onSelect={(values) => go({ category: [...values] })}
        onClear={() => go({ category: [] })}
      />
      {filtered && (
        <Button
          variant="ghost"
          onClick={() => {
            clearTimeout(timer.current);
            setText("");
            go({ q: "", kind: [], category: [] });
          }}
          className="h-8 px-2 lg:px-3"
        >
          <X />
          {t("reset")}
        </Button>
      )}
    </div>
  );
}
