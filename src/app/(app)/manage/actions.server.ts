"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, toActionResult } from "@/lib/graphql.server";
import * as edit from "@/lib/wiki/edit.server";
import { getSpexgramAlbums } from "@/lib/wiki/edit.server";
import { spexareSearch } from "@/lib/wiki/wiki.server";
import type {
  BaseDataKind,
  CharacterInput,
  CreditInput,
  FactInput,
  ImageInput,
  ImageRefInput,
  NumberInput,
  OrderInput,
  PageSectionInput,
  PerformancesInput,
  PhotoSection,
  RevivalChangeInput,
  RevivalChangeKind,
  SceneInput,
  SpexCategoryInput,
  SpexInput,
  SpexPageInput,
  TaskCategoryInput,
  TaskInput,
} from "@/gql/graphql";
import type { AuthzResult } from "@/types/auth";
import { withPolicyAction } from "@/utils/route.server";
import { Policies } from "@/utils/policy.server";
import { ID } from "@/utils/ids";
import { personLabel } from "@/utils/wiki";

/*
 * The editing pages' actions. Each is held to the role the server holds it to (AUTHOR for spex page texts, images and
 * photos; EDITOR for base data and the structured parts; ADMIN for retiring and merging), and refreshes the pages
 * that show what it changed. The whole site is revalidated, as a spex's change shows on the start page, its category,
 * its revivals.
 */

function requireIds(...ids: (string | null | undefined)[]) {
  if (ids.some((id) => id != null && !ID.test(id))) {
    throw new Error("Invalid id");
  }
}

const run = <T>(policy: () => Promise<AuthzResult>, work: () => Promise<T>) =>
  withPolicyAction(policy, () =>
    toActionResult(async () => {
      const result = await work();

      revalidatePath("/", "layout");
      return result;
    })
  );

const author = <T>(work: () => Promise<T>): Promise<ActionResult<T>> => run(Policies.author.requireAuthor, work);
const editor = <T>(work: () => Promise<T>): Promise<ActionResult<T>> => run(Policies.editor.requireEditor, work);
const admin = <T>(work: () => Promise<T>): Promise<ActionResult<T>> => run(Policies.admin.requireAdmin, work);

// Lookups for pickers ---------------------------------------------------------------------------------------------------

/** Published spexare by name, for credits: names need USER, which every author has. */
export async function searchSpexareAction(q: string): Promise<ActionResult<{ id: string | null; label: string }[]>> {
  return withPolicyAction(Policies.author.requireAuthor, () =>
    toActionResult(async () => {
      if (q.trim().length < 2) {
        return [];
      }
      return (await spexareSearch(q.trim().slice(0, 100))).map((person) => ({
        id: person.id ?? null,
        label: personLabel(person) ?? "",
      }));
    })
  );
}

/** The spex's albums in Spexgram with their items, for picking photos. */
export async function spexgramAlbumsAction(spexId: string) {
  requireIds(spexId);
  return withPolicyAction(Policies.author.requireAuthor, () => toActionResult(() => getSpexgramAlbums(spexId)));
}

// Base data -------------------------------------------------------------------------------------------------------------

export async function saveSpexCategoryAction(
  id: string | null,
  input: SpexCategoryInput,
  logoId: string | null | undefined
) {
  requireIds(id, logoId);
  return editor(async () => {
    const saved = id ? (await edit.spexCategoryUpdate(id, input), { id }) : await edit.spexCategoryCreate(input);

    if (logoId !== undefined) {
      await edit.spexCategorySetLogo(saved.id, logoId);
    }
    return null;
  });
}

export async function saveSpexAction(id: string | null, input: SpexInput, posterId?: string | null) {
  requireIds(id, input.categoryId, posterId);
  return editor(async () => {
    const saved = id ? { id, slug: (await edit.spexUpdate(id, input))!.spexUpdate.slug } : await edit.spexCreate(input);

    if (posterId !== undefined) {
      await edit.spexSetPoster(saved.id, posterId);
    }
    return saved;
  });
}

export async function createRevivalAction(parentId: string, year: string) {
  requireIds(parentId);
  return editor(() => edit.spexRevivalCreate(parentId, year));
}

export async function saveTaskCategoryAction(id: string | null, input: TaskCategoryInput) {
  requireIds(id);
  return editor(async () => {
    await (id ? edit.taskCategoryUpdate(id, input) : edit.taskCategoryCreate(input));
    return null;
  });
}

export async function saveTaskAction(id: string | null, input: TaskInput) {
  requireIds(id, input.categoryId);
  return editor(async () => {
    await (id ? edit.taskUpdate(id, input) : edit.taskCreate(input));
    return null;
  });
}

export async function reorderTaskCategoriesAction(ids: string[]) {
  requireIds(...ids);
  return editor(async () => (await edit.taskCategoriesReorder(ids), null));
}

export async function reorderTasksAction(categoryId: string, ids: string[]) {
  requireIds(categoryId, ...ids);
  return editor(async () => (await edit.tasksReorder(categoryId, ids), null));
}

export async function retireAction(kind: BaseDataKind, id: string, retired: boolean) {
  requireIds(id);
  return admin(async () => (await edit.baseDataRetire(kind, id, retired), null));
}

export async function mergeAction(kind: BaseDataKind, id: string, intoId: string) {
  requireIds(id, intoId);
  return admin(async () => (await edit.baseDataMerge(kind, id, intoId), null));
}

// Spex pages ------------------------------------------------------------------------------------------------------------

export async function savePageAction(spexId: string, input: SpexPageInput) {
  requireIds(spexId);
  return author(async () => (await edit.spexPageUpdate(spexId, input), null));
}

/** The images of an image section's kind, or of the vest (kindId null), in order. */
export async function setPageImagesAction(
  spexId: string,
  sectionId: string,
  kindId: string | null,
  images: ImageRefInput[]
) {
  requireIds(spexId, sectionId, kindId, ...images.map((image) => image.imageId));
  return author(async () => (await edit.spexPageSetImages(spexId, sectionId, kindId, images), null));
}

/**
 * The spex' own order of the sections of its page (spec 4.2), with the sections of the other applications; an empty
 * list goes back to the default order.
 */
export async function setSectionsAction(spexId: string, sections: PageSectionInput[]) {
  requireIds(
    spexId,
    ...sections.flatMap((section) => [section.id, section.kindId, section.refId, ...(section.itemIds ?? [])])
  );
  if (sections.length > 100) {
    throw new Error("Too many sections");
  }
  return author(
    async () => (
      await edit.spexSetSections(
        spexId,
        sections.map((section) => ({
          id: section.id ?? null,
          kindId: section.kindId,
          hidden: !!section.hidden,
          title: section.title?.trim().slice(0, 200) || null,
          refId: section.refId ?? null,
          itemIds: section.itemIds?.slice(0, 100) ?? null,
          startSeconds: section.startSeconds == null ? null : Math.max(0, Math.round(section.startSeconds)),
        }))
      ),
      null
    )
  );
}

/** The facts of the spex (spec 4.2), at most one per fact kind; empty values are left out. */
export async function setFactsAction(spexId: string, facts: FactInput[]) {
  requireIds(spexId, ...facts.map((fact) => fact.kindId));
  return author(
    async () => (
      await edit.spexPageSetFacts(
        spexId,
        facts.map((fact) => ({ kindId: fact.kindId, value: fact.value?.trim().slice(0, 1000) || null }))
      ),
      null
    )
  );
}

/** The number of performances, the home venues and the tours of a production (spec 4.2). */
export async function setPerformancesAction(spexId: string, input: PerformancesInput) {
  requireIds(spexId);
  const text = (value: string | null | undefined, max: number) => value?.trim().slice(0, max) || null;

  return author(
    async () => (
      await edit.spexPageSetPerformances(spexId, {
        performances: input.performances ?? null,
        venues: input.venues.map((venue) => venue.trim().slice(0, 200)).filter(Boolean),
        tours: input.tours.map((tour) => ({
          place: tour.place.trim().slice(0, 200),
          from: text(tour.from, 10),
          to: text(tour.to, 10),
          performances: tour.performances ?? null,
          note: text(tour.note, 1000),
        })),
      }),
      null
    )
  );
}

export async function setPagePhotosAction(
  spexId: string,
  section: PhotoSection,
  characterId: string | null,
  itemIds: string[]
) {
  requireIds(spexId, characterId, ...itemIds);
  return author(async () => (await edit.spexPageSetPhotos(spexId, section, characterId, itemIds), null));
}

export async function setRebusAction(
  spexId: string,
  rebusImageId: string | null,
  solutionImageId: string | null,
  solutionText: string | null
) {
  requireIds(spexId, rebusImageId, solutionImageId);
  return author(async () => (await edit.spexPageSetRebus(spexId, rebusImageId, solutionImageId, solutionText), null));
}

export async function setPagePublishedAction(spexId: string, published: boolean) {
  requireIds(spexId);
  return author(async () => (await edit.spexPageSetPublished(spexId, published), null));
}

export async function saveCharacterAction(spexId: string, id: string | null, input: CharacterInput) {
  requireIds(spexId, id);
  return editor(async () => (await (id ? edit.characterUpdate(id, input) : edit.characterCreate(spexId, input)), null));
}

export async function deleteCharacterAction(id: string) {
  requireIds(id);
  return editor(async () => (await edit.characterDelete(id), null));
}

export async function pasteCharactersAction(spexId: string, text: string) {
  requireIds(spexId);
  return editor(async () => (await edit.charactersPaste(spexId, text.slice(0, 20_000)), null));
}

export async function reorderCharactersAction(spexId: string, ids: string[]) {
  requireIds(spexId, ...ids);
  return editor(async () => (await edit.charactersReorder(spexId, ids), null));
}

export async function setCharacterImagesAction(id: string, images: ImageRefInput[]) {
  requireIds(id, ...images.map((image) => image.imageId));
  return author(async () => (await edit.characterSetImages(id, images), null));
}

export async function saveSceneAction(spexId: string, id: string | null, input: SceneInput) {
  requireIds(spexId, id);
  return editor(async () => (await (id ? edit.sceneUpdate(id, input) : edit.sceneCreate(spexId, input)), null));
}

export async function deleteSceneAction(id: string) {
  requireIds(id);
  return editor(async () => (await edit.sceneDelete(id), null));
}

export async function pasteScenesAction(spexId: string, text: string) {
  requireIds(spexId);
  return editor(async () => (await edit.scenesPaste(spexId, text.slice(0, 20_000)), null));
}

export async function reorderScenesAction(spexId: string, items: OrderInput[]) {
  requireIds(spexId, ...items.map((item) => item.id));
  return editor(async () => (await edit.scenesReorder(spexId, items), null));
}

export async function saveNumberAction(spexId: string, id: string | null, input: NumberInput) {
  requireIds(
    spexId,
    id,
    input.kindId,
    ...(input.characterIds ?? []),
    ...(input.credits ?? []).flatMap((credit) => [credit.kindId, credit.spexareId])
  );
  return editor(async () => (await (id ? edit.numberUpdate(id, input) : edit.numberCreate(spexId, input)), null));
}

/** Resolves an imported credit nobody has resolved (spec 5.3): the spexare it means, or the name as someone outside FGV. */
export async function resolveCreditAction(numberId: string, kindId: string, position: number, credit: CreditInput) {
  requireIds(numberId, kindId, credit.spexareId);
  if (!Number.isInteger(position) || position < 0 || (!credit.spexareId && !credit.name?.trim())) {
    throw new Error("Invalid credit");
  }
  return editor(
    async () => (
      await edit.creditResolve(
        numberId,
        kindId,
        position,
        credit.spexareId ? { spexareId: credit.spexareId } : { name: credit.name!.trim() }
      ),
      null
    )
  );
}

export async function deleteNumberAction(id: string) {
  requireIds(id);
  return editor(async () => (await edit.numberDelete(id), null));
}

export async function pasteNumbersAction(spexId: string, text: string) {
  requireIds(spexId);
  return editor(async () => (await edit.numbersPaste(spexId, text.slice(0, 20_000)), null));
}

export async function reorderNumbersAction(spexId: string, items: OrderInput[]) {
  requireIds(spexId, ...items.map((item) => item.id));
  return editor(async () => (await edit.numbersReorder(spexId, items), null));
}

export async function setRevivalChangesAction(
  revivalId: string,
  kind: RevivalChangeKind,
  changes: RevivalChangeInput[]
) {
  requireIds(revivalId, ...changes.map((change) => change.recordId));
  return editor(async () => (await edit.revivalSetChanges(revivalId, kind, changes), null));
}

// Images and the trash ----------------------------------------------------------------------------------------------------

export async function updateImageAction(id: string, input: ImageInput) {
  requireIds(id);
  return author(async () => (await edit.imageUpdate(id, input), null));
}

export async function trashImageAction(id: string) {
  requireIds(id);
  return author(async () => (await edit.imageTrash(id), null));
}

export async function restoreImageAction(id: string) {
  requireIds(id);
  return author(async () => (await edit.imageRestore(id), null));
}

export async function restoreArticleAction(id: string) {
  requireIds(id);
  return author(async () => (await edit.articleRestoreFromTrash(id), null));
}

export async function emptyTrashAction() {
  return admin(() => edit.trashEmpty());
}

/** EDITOR. Publishes the pages of the spex given, or with null every unpublished one; how many were published. */
export async function publishSpexPagesAction(spexIds: string[] | null) {
  requireIds(...(spexIds ?? []));
  return editor(() => edit.spexPagesPublish(spexIds));
}

/** AUTHOR. Publishes the articles given, or with null every unpublished one; how many were published. */
export async function publishArticlesAction(ids: string[] | null) {
  requireIds(...(ids ?? []));
  return author(() => edit.articlesPublish(ids));
}
