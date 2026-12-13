"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@bloomper/fgv-web-ui/ui/button";
import { cn } from "@/utils/utils";
import { Input } from "@bloomper/fgv-web-ui/ui/input";
import { Label } from "@bloomper/fgv-web-ui/ui/label";
import { Textarea } from "@bloomper/fgv-web-ui/ui/textarea";
import { DatePicker, PartialDatePicker } from "@/components/date-picker.client";
import { NativeSelect, NativeSelectOption } from "@bloomper/fgv-web-ui/ui/native-select";
import { ImageSlot } from "@/components/wiki/editor/image-slot.client";
import { MarkdownEditor } from "@/components/wiki/editor/markdown-editor.client";
import {
  CreditPicker,
  toCreditInput,
  toCreditValue,
  type CreditValue,
} from "@/components/wiki/editor/credit-picker.client";
import { useSave } from "@/components/wiki/editor/use-save.client";
import {
  createRevivalAction,
  retireAction,
  saveSpexAction,
  savePageAction,
  setFactsAction,
  setPagePublishedAction,
  setPerformancesAction,
} from "@/app/(app)/manage/actions.server";
import type { EditKind, SpexEditData } from "@/lib/wiki/edit.server";
import { useServerState } from "@/hooks/use-server-state.client";
import { categoryYears, revivalYears } from "@/utils/spex-years";
import type { BaseData } from "@/lib/wiki/edit.server";

/**
 * The productions of a spex: the original and its revivals, one editing page each. A revival keeps only what it changes
 * (texts, facts, images, its own characters, scenes and numbers, and what it cuts); the rest is the original's. Editors
 * create revivals here; admins retire one.
 */
export function SpexProductions({ spex, editor, admin }: { spex: SpexEditData; editor: boolean; admin: boolean }) {
  const t = useTranslations("Manage");
  const router = useRouter();
  const { save, pending } = useSave();
  const [revivalYear, setRevivalYear] = useState("");
  const original = spex.parent ?? spex;
  const revivals = spex.parent?.revivals ?? spex.revivals;
  const current = revivals.find((revival) => revival.id === spex.id);
  const pill = (active: boolean, retired = false) =>
    cn(
      "rounded-full border px-3 py-1 text-sm",
      active
        ? "border-primary bg-primary/10 font-medium text-link"
        : "border-border hover:border-primary hover:text-link",
      retired && "text-muted-foreground line-through"
    );

  return (
    <div className="border-border bg-card space-y-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <nav
          aria-label={t("productions")}
          className="flex flex-wrap items-center gap-2"
        >
          <Link
            href={`/manage/spex/${original.id}`}
            aria-current={!spex.parent ? "page" : undefined}
            className={pill(!spex.parent)}
          >
            {t("originalProduction", { year: original.year })}
          </Link>
          {revivals.length > 0 && <span className="text-muted-foreground text-sm">{t("revivals")}:</span>}
          {revivals.map((revival) => (
            <Link
              key={revival.id}
              href={`/manage/spex/${revival.id}`}
              aria-current={revival.id === spex.id ? "page" : undefined}
              title={revival.retired ? t("retired") : undefined}
              className={pill(revival.id === spex.id, revival.retired)}
            >
              {revival.year}
            </Link>
          ))}
        </nav>
        {editor && (
          <div className="ml-auto flex items-center gap-2">
            <NativeSelect
              aria-label={t("newRevival")}
              size="sm"
              className="w-28"
              value={revivalYear}
              onChange={(event) => setRevivalYear(event.target.value)}
            >
              <NativeSelectOption
                value=""
                disabled
              >
                {t("chooseYear")}
              </NativeSelectOption>
              {revivalYears(original.year, revivals).map((y) => (
                <NativeSelectOption
                  key={y}
                  value={y}
                >
                  {y}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending || !revivalYear}
              onClick={() =>
                save(() => createRevivalAction(original.id, revivalYear), {
                  then: (revival) => router.push(`/manage/spex/${revival.id}`),
                })
              }
            >
              <Plus aria-hidden /> {t("createRevival")}
            </Button>
          </div>
        )}
      </div>
      {current && (
        <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <p className="text-muted-foreground text-sm">
            {t("editingRevival", { year: current.year, originalYear: original.year })}
          </p>
          {admin && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => save(() => retireAction("SPEX", current.id, !current.retired))}
            >
              {current.retired ? <ArchiveRestore aria-hidden /> : <Archive aria-hidden />}{" "}
              {current.retired ? t("unretireRevival") : t("retireRevival")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * The spex's base data, for editors: year, title and category (a revival takes its parent's) and the poster.
 */
export function SpexBaseDataEditor({
  spex,
  categories,
  allSpex,
  editor,
}: {
  spex: SpexEditData;
  categories: BaseData["spexCategories"];
  allSpex: BaseData["spexAll"];
  editor: boolean;
}) {
  const t = useTranslations("Manage");
  const router = useRouter();
  const { save, pending } = useSave();
  const [year, setYear] = useState(spex.year);
  const [title, setTitle] = useState(spex.title);
  const [categoryId, setCategoryId] = useState(spex.category?.id ?? "");
  // An original keeps before its revivals
  const firstRevival = Math.min(...spex.revivals.map((revival) => Number(revival.year)));
  const ownYears = spex.parent
    ? revivalYears(spex.parent.year, spex.parent.revivals, spex.id)
    : categoryYears(
        categories.find((c) => c.id === categoryId),
        allSpex,
        spex.id
      ).filter((y) => Number(y) < firstRevival);

  return (
    <div className="grid gap-6 md:grid-cols-[12rem_1fr]">
      <ImageSlot
        label={t("poster")}
        kind="POSTER"
        image={spex.poster}
        disabled={!editor}
        onChange={(imageId) =>
          save(() =>
            saveSpexAction(
              spex.id,
              { year: spex.year, title: spex.revival ? null : spex.title, categoryId: spex.category?.id ?? null },
              imageId
            )
          )
        }
      />
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void save(
            () =>
              saveSpexAction(spex.id, {
                year,
                title: spex.revival ? null : title,
                categoryId: spex.revival ? null : categoryId,
              }),
            {
              then: (saved) => saved.slug !== spex.slug && router.refresh(),
            }
          );
        }}
      >
        <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
          <div className="space-y-1.5">
            <Label htmlFor="year">{t("year")}</Label>
            <NativeSelect
              id="year"
              required
              className="w-full"
              value={year}
              disabled={!editor}
              onChange={(event) => setYear(event.target.value)}
            >
              <NativeSelectOption
                value=""
                disabled
              >
                {t("chooseYear")}
              </NativeSelectOption>
              {year && !ownYears.includes(year) && <NativeSelectOption value={year}>{year}</NativeSelectOption>}
              {ownYears.map((y) => (
                <NativeSelectOption
                  key={y}
                  value={y}
                >
                  {y}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          {!spex.revival && (
            <div className="space-y-1.5">
              <Label htmlFor="spex-title">{t("title")}</Label>
              <Input
                id="spex-title"
                required
                value={title}
                disabled={!editor}
                onChange={(event) => setTitle(event.target.value)}
              />
            </div>
          )}
        </div>
        {!spex.revival && (
          <div className="space-y-1.5">
            <Label htmlFor="category">{t("category")}</Label>
            <NativeSelect
              id="category"
              required
              value={categoryId}
              disabled={!editor}
              onChange={(event) => {
                const next = event.target.value;

                setCategoryId(next);
                // A year the new category already has is not kept
                if (
                  !categoryYears(
                    categories.find((c) => c.id === next),
                    allSpex,
                    spex.id
                  ).includes(year)
                ) {
                  setYear("");
                }
              }}
            >
              <NativeSelectOption
                value=""
                disabled
              >
                {t("chooseCategory")}
              </NativeSelectOption>
              {categories
                .filter((c) => !c.retired || c.id === categoryId)
                .map((c) => (
                  <NativeSelectOption
                    key={c.id}
                    value={c.id}
                  >
                    {c.name}
                  </NativeSelectOption>
                ))}
            </NativeSelect>
          </div>
        )}
        {editor && (
          <Button
            type="submit"
            disabled={pending}
          >
            <Save aria-hidden /> {t("save")}
          </Button>
        )}
      </form>
    </div>
  );
}

type Page = NonNullable<SpexEditData["page"]>;

/**
 * The texts of the page, for authors: every changed text is a revision. Saving over texts someone else changed since
 * the page was opened is refused; the server says so, and the author reloads to see theirs.
 */
export function SpexTextsEditor({ spex }: { spex: SpexEditData }) {
  const t = useTranslations("Manage");
  const { save, pending } = useSave();
  const page: Partial<Page> = spex.page ?? {};
  const [values, setValues] = useState({
    premiere: page.premiere ?? "",
    introduction: page.introduction ?? "",
    shortDescription: page.shortDescription ?? "",
    description: page.description ?? "",
    synopsis: page.synopsis ?? "",
    vestDescription: page.vestDescription ?? "",
  });
  const [wornBy, setWornBy] = useState<CreditValue[]>(page.vestWornBy ? [toCreditValue(page.vestWornBy)] : []);
  const set = (field: keyof typeof values) => (value: string) => setValues({ ...values, [field]: value });

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        void save(() =>
          savePageAction(spex.id, {
            premiere: values.premiere || null,
            introduction: values.introduction.trim() || null,
            shortDescription: values.shortDescription.trim() || null,
            description: values.description.trim() || null,
            synopsis: values.synopsis.trim() || null,
            vestDescription: values.vestDescription.trim() || null,
            vestWornBy: wornBy[0] ? toCreditInput(wornBy[0]) : null,
            baseRevisionIds: page.revisionIds
              ? {
                  introduction: page.revisionIds.introduction ?? null,
                  description: page.revisionIds.description ?? null,
                  synopsis: page.revisionIds.synopsis ?? null,
                }
              : null,
          })
        );
      }}
    >
      <div className="border-border bg-muted/30 flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2">
        <p className="text-sm">{page.published ? t("pagePublished") : t("pageUnpublished")}</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => save(() => setPagePublishedAction(spex.id, !page.published))}
        >
          {page.published ? <EyeOff aria-hidden /> : <Eye aria-hidden />}{" "}
          {page.published ? t("unpublish") : t("publish")}
        </Button>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="premiere">{t("premiere")}</Label>
        <DatePicker
          id="premiere"
          defaultMonth={spex.year}
          value={values.premiere}
          onChange={set("premiere")}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="introduction">{t("introduction")}</Label>
        <Textarea
          id="introduction"
          rows={3}
          maxLength={1000}
          value={values.introduction}
          onChange={(event) => set("introduction")(event.target.value)}
        />
        <p className="text-muted-foreground text-xs">{t("introductionHelp")}</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="shortDescription">{t("shortDescription")}</Label>
        <Textarea
          id="shortDescription"
          rows={2}
          maxLength={1000}
          value={values.shortDescription}
          onChange={(event) => set("shortDescription")(event.target.value)}
        />
        <p className="text-muted-foreground text-xs">{t("shortDescriptionHelp")}</p>
      </div>
      <MarkdownEditor
        id="description"
        label={t("description")}
        value={values.description}
        onChange={set("description")}
        rows={10}
      />
      <MarkdownEditor
        id="synopsis"
        label={t("synopsis")}
        value={values.synopsis}
        onChange={set("synopsis")}
        rows={10}
      />
      <MarkdownEditor
        id="vestDescription"
        label={t("vestDescription")}
        value={values.vestDescription}
        onChange={set("vestDescription")}
        rows={5}
      />
      <CreditPicker
        label={t("vestWornBy")}
        value={wornBy}
        onChange={setWornBy}
        single
      />
      <Button
        type="submit"
        disabled={pending}
      >
        <Save aria-hidden /> {t("saveTexts")}
      </Button>
    </form>
  );
}

/** What a date fact accepts: as precise as known. */
const DATE = "\\d{4}(-\\d{2}(-\\d{2})?)?";

/**
 * The facts of the spex (spec 4.2), one per fact kind in the kinds' order: text, or a date for kinds marked as dates.
 * A new kind of fact is a kind an admin adds, not a change here. Empty values are left out when saved.
 */
export function FactsEditor({ spex, factKinds }: { spex: SpexEditData; factKinds: EditKind[] }) {
  const t = useTranslations("Manage");
  const { save, pending } = useSave();
  const facts = spex.page?.facts ?? [];
  const [values, setValues] = useServerState<Record<string, string>>(
    Object.fromEntries(facts.map((fact) => [fact.kind.id, fact.value])),
    (value) => JSON.stringify(value)
  );
  const kinds = factKinds.filter((kind) => !kind.retired || values[kind.id]);

  if (kinds.length === 0) {
    return <p className="text-muted-foreground text-sm">{t("noFactKinds")}</p>;
  }
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save(() =>
          setFactsAction(
            spex.id,
            kinds
              .map((kind) => ({ kindId: kind.id, value: values[kind.id]?.trim() || null }))
              .filter((fact) => fact.value)
          )
        );
      }}
    >
      {spex.revival && <p className="text-muted-foreground text-xs">{t("factsRevivalHelp")}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {kinds.map((kind) => (
          <div
            key={kind.id}
            className="space-y-1.5"
          >
            <Label htmlFor={`fact-${kind.id}`}>
              {kind.name}
              {kind.retired && ` (${t("retired")})`}
            </Label>
            <Input
              id={`fact-${kind.id}`}
              maxLength={1000}
              value={values[kind.id] ?? ""}
              {...(kind.valueType === "DATE" ? { pattern: DATE, placeholder: "1984-05-12" } : {})}
              onChange={(event) => setValues({ ...values, [kind.id]: event.target.value })}
            />
            {kind.valueType === "DATE" && <p className="text-muted-foreground text-xs">{t("factDateHelp")}</p>}
          </div>
        ))}
      </div>
      <Button
        type="submit"
        disabled={pending}
      >
        <Save aria-hidden /> {t("saveFacts")}
      </Button>
    </form>
  );
}

type TourRow = { place: string; from: string; to: string; performances: string; note: string };

const emptyTour = (): TourRow => ({ place: "", from: "", to: "", performances: "", note: "" });

/** A whole number from a field, or null when it is empty. */
const wholeNumber = (value: string) => (value.trim() === "" ? null : Number(value));

/**
 * Where and how often the production played (spec 4.2): the number of performances, kept by hand (home and on tour
 * together), the home venues in order and the tours. They are the production's own: a revival never shows its
 * original's, and Nyuppsättning fills in a revival's premiere, venues and number when it is closed there.
 */
export function PerformancesEditor({ spex }: { spex: SpexEditData }) {
  const t = useTranslations("Manage");
  const { save, pending } = useSave();
  const page = spex.page;
  // The calendars open on the production's premiere, else its own year (a revival's, not the original's).
  const opening = page?.premiere || spex.year;
  const [values, setValues] = useServerState(
    {
      performances: page?.performances?.toString() ?? "",
      venues: (page?.venues ?? []).join("\n"),
      tours: (page?.tours ?? []).map((tour) => ({
        place: tour.place,
        from: tour.from ?? "",
        to: tour.to ?? "",
        performances: tour.performances?.toString() ?? "",
        note: tour.note ?? "",
      })),
    },
    (value) => JSON.stringify(value)
  );
  const setTour = (index: number, field: keyof TourRow, value: string) =>
    setValues({
      ...values,
      tours: values.tours.map((tour, i) => (i === index ? { ...tour, [field]: value } : tour)),
    });
  const move = (index: number, by: number) => {
    const tours = [...values.tours];

    [tours[index], tours[index + by]] = [tours[index + by], tours[index]];
    setValues({ ...values, tours });
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        void save(() =>
          setPerformancesAction(spex.id, {
            performances: wholeNumber(values.performances),
            venues: values.venues.split("\n").map((venue) => venue.trim()).filter(Boolean),
            tours: values.tours
              .filter((tour) => tour.place.trim())
              .map((tour) => ({
                place: tour.place.trim(),
                from: tour.from.trim() || null,
                to: tour.to.trim() || null,
                performances: wholeNumber(tour.performances),
                note: tour.note.trim() || null,
              })),
          })
        );
      }}
    >
      {spex.revival && <p className="text-muted-foreground text-xs">{t("performancesRevivalHelp")}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="performances">{t("performances")}</Label>
          <Input
            id="performances"
            type="number"
            inputMode="numeric"
            min={0}
            max={100000}
            step={1}
            value={values.performances}
            onChange={(event) => setValues({ ...values, performances: event.target.value })}
          />
          <p className="text-muted-foreground text-xs">{t("performancesHelp")}</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="venues">{t("venues")}</Label>
          <Textarea
            id="venues"
            rows={3}
            value={values.venues}
            onChange={(event) => setValues({ ...values, venues: event.target.value })}
          />
          <p className="text-muted-foreground text-xs">{t("venuesHelp")}</p>
        </div>
      </div>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">{t("tours")}</legend>
        <p className="text-muted-foreground text-xs">{t("toursHelp")}</p>
        {values.tours.length === 0 && <p className="text-muted-foreground text-sm">{t("noTours")}</p>}
        {values.tours.map((tour, index) => (
          <div
            key={index}
            className="border-border grid gap-3 rounded-md border p-3 sm:grid-cols-[2fr_1fr_1fr_1fr]"
          >
            <div className="space-y-1.5">
              <Label htmlFor={`tour-${index}-place`}>{t("tourPlace")}</Label>
              <Input
                id={`tour-${index}-place`}
                maxLength={200}
                value={tour.place}
                onChange={(event) => setTour(index, "place", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`tour-${index}-from`}>{t("tourFrom")}</Label>
              <PartialDatePicker
                id={`tour-${index}-from`}
                placeholder={spex.year}
                defaultMonth={opening}
                value={tour.from}
                onChange={(value) => setTour(index, "from", value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`tour-${index}-to`}>{t("tourTo")}</Label>
              <PartialDatePicker
                id={`tour-${index}-to`}
                placeholder={spex.year}
                defaultMonth={tour.from || opening}
                value={tour.to}
                onChange={(value) => setTour(index, "to", value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`tour-${index}-performances`}>{t("tourPerformances")}</Label>
              <Input
                id={`tour-${index}-performances`}
                type="number"
                inputMode="numeric"
                min={0}
                max={100000}
                step={1}
                value={tour.performances}
                onChange={(event) => setTour(index, "performances", event.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-3">
              <Label htmlFor={`tour-${index}-note`}>{t("tourNote")}</Label>
              <Input
                id={`tour-${index}-note`}
                maxLength={1000}
                value={tour.note}
                onChange={(event) => setTour(index, "note", event.target.value)}
              />
            </div>
            <div className="flex items-end gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={t("moveTourUp")}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUp aria-hidden />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={t("moveTourDown")}
                disabled={index === values.tours.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDown aria-hidden />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={t("removeTour")}
                onClick={() => setValues({ ...values, tours: values.tours.filter((_, i) => i !== index) })}
              >
                <Trash2 aria-hidden />
              </Button>
            </div>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setValues({ ...values, tours: [...values.tours, emptyTour()] })}
        >
          <Plus aria-hidden /> {t("addTour")}
        </Button>
      </fieldset>
      <Button
        type="submit"
        disabled={pending}
      >
        <Save aria-hidden /> {t("savePerformances")}
      </Button>
    </form>
  );
}
