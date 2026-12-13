import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const actions = vi.hoisted(() => ({}) as Record<string, ReturnType<typeof vi.fn>>);

vi.mock("next/navigation", async () => {
  const mocks = await import("@/test/manage-mocks");

  return { useRouter: () => mocks.router, usePathname: () => "/manage", useSearchParams: () => new URLSearchParams() };
});
vi.mock("sonner", async () => ({ toast: (await import("@/test/manage-mocks")).toast }));
vi.mock("@/app/(app)/manage/actions.server", async () => (await import("@/test/manage-mocks")).actionsMock(actions));

import { BaseDataManager } from "@/components/wiki/manage/base-data-manager.client";
import { DialogsProvider } from "@bloomper/fgv-web-ui/shell/dialogs";
import type { BaseData } from "@/lib/wiki/edit.server";

const data = {
  spexCategories: [
    { id: "k1", name: "Chalmersspexet", firstYear: "1948", description: null, retired: false, logo: null },
    { id: "k2", name: "Gamla spexet", firstYear: "1930", description: "Före kriget", retired: true, logo: null },
  ],
  spexAll: [
    {
      id: "s1",
      slug: "1984-lasse-maja",
      year: "1984",
      title: "Lasse-Maja",
      revival: false,
      retired: false,
      published: true,
      parent: null,
      category: { id: "k1", name: "Chalmersspexet" },
    },
    {
      id: "s2",
      slug: "2010-lasse-maja",
      year: "2010",
      title: "Lasse-Maja",
      revival: true,
      retired: false,
      published: false,
      parent: { id: "s1" },
      category: null,
    },
  ],
  taskCategories: [
    {
      id: "t1",
      name: "Ensemble",
      actorPresent: true,
      instruments: false,
      personOrder: "TASK_LAST_NAME",
      showTitle: true,
      position: 0,
      retired: false,
    },
    {
      id: "t2",
      name: "Orkester",
      actorPresent: false,
      instruments: true,
      personOrder: "LAST_NAME",
      showTitle: false,
      position: 0,
      retired: false,
    },
  ],
  tasks: [
    {
      id: "u1",
      name: "Regissör",
      board: true,
      position: 0,
      showName: true,
      retired: false,
      category: { id: "t1", name: "Ensemble" },
    },
    {
      id: "u2",
      name: "Sufflör",
      board: false,
      position: 0,
      showName: false,
      retired: false,
      category: { id: "t1", name: "Ensemble" },
    },
    {
      id: "u3",
      name: "Fiol",
      board: false,
      position: 3,
      showName: true,
      retired: false,
      category: { id: "t2", name: "Orkester" },
    },
  ],
} as unknown as BaseData;

const show = (admin = true, highlight: string | null = null, tab: string | null = null) =>
  render(
    <DialogsProvider>
      <BaseDataManager
        data={data}
        admin={admin}
        highlight={highlight}
        initialTab={tab}
      />
    </DialogsProvider>
  );
const tab = (name: string) => screen.getByRole("tab", { name: new RegExp(`^sections.${name} `) });
const panel = (name: string) => screen.getByRole("tabpanel", { name: new RegExp(`^sections.${name} `) });
/** Opens a section's tab and returns its panel. */
const section = async (name: string) => {
  await userEvent.click(tab(name));

  return panel(name);
};
/** Opens a section's dialog for a new record. */
const add = async (name: string) => {
  await userEvent.click(within(await section(name)).getByRole("button", { name: `newTitles.${name}` }));

  return within(await screen.findByRole("dialog", { name: `newTitles.${name}` }));
};

describe("BaseDataManager", () => {
  beforeEach(() => {
    Object.keys(actions).forEach((key) => delete actions[key]);
    vi.clearAllMocks();
  });

  it("lists only originals, each with its revivals' years, and links them to their editors", async () => {
    show();

    expect(tab("spex")).toHaveAttribute("aria-selected", "true");
    expect(tab("spex")).toHaveTextContent("1");

    const rows = within(await section("spex")).getAllByRole("listitem");

    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent("1984 Lasse-Maja");
    expect(rows[0]).toHaveTextContent("revivals");
    expect(rows[0]).not.toHaveTextContent("unpublished");
    expect(within(rows[0]).getByRole("link", { name: "edit" })).toHaveAttribute("href", "/manage/spex/s1");
    expect(within(rows[0]).getByRole("link", { name: "2010" })).toHaveAttribute("href", "/manage/spex/s2");
  });

  it("highlights a revival's original", async () => {
    show(true, "s2");

    expect(within(panel("spex")).getByRole("listitem")).toHaveClass("bg-primary/10");
  });

  it("creates a spex in a category", async () => {
    show();

    const dialog = await add("spex");

    expect(dialog.getByLabelText("year")).toBeDisabled();
    await userEvent.selectOptions(dialog.getByLabelText("category"), "k1");
    await userEvent.selectOptions(dialog.getByLabelText("year"), "2026");
    await userEvent.type(dialog.getByLabelText("spexTitle"), " Abraham Lincoln ");
    await userEvent.click(dialog.getByRole("button", { name: "save" }));
    await waitFor(() =>
      expect(actions.saveSpexAction).toHaveBeenCalledWith(null, {
        year: "2026",
        title: "Abraham Lincoln",
        categoryId: "k1",
      })
    );
  });

  it("hides retired records until asked, and edits a category", async () => {
    show();

    const categories = within(await section("spex-categories"));

    expect(categories.queryByText("Gamla spexet")).not.toBeInTheDocument();
    await userEvent.click(categories.getByRole("checkbox"));
    expect(categories.getByText("Gamla spexet")).toBeInTheDocument();

    await userEvent.click(categories.getAllByRole("button", { name: "edit" })[0]);
    await userEvent.clear(categories.getByLabelText("name"));
    await userEvent.type(categories.getByLabelText("name"), "Chalmersspexet Bob");
    await userEvent.type(categories.getByLabelText("description"), "Spexet");
    await userEvent.click(categories.getByRole("button", { name: "save" }));
    await waitFor(() =>
      expect(actions.saveSpexCategoryAction).toHaveBeenCalledWith(
        "k1",
        { name: "Chalmersspexet Bob", firstYear: "1948", description: "Spexet" },
        undefined
      )
    );
  });

  it("retires a record and merges one into another after confirming", async () => {
    show();

    const tasks = await section("tasks");

    await userEvent.click(within(tasks).getAllByRole("button", { name: "retire" })[0]);
    await waitFor(() => expect(actions.retireAction).toHaveBeenCalledWith("TASK", "u1", true));

    await userEvent.click(within(tasks).getAllByRole("button", { name: "merge" })[1]);
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Regissör" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "merge" }));
    await waitFor(() => expect(actions.mergeAction).toHaveBeenCalledWith("TASK", "u2", "u1"));
  });

  it("saves task categories with their markers, and tasks", async () => {
    show();

    const category = await add("task-categories");

    await userEvent.type(category.getByLabelText("name"), "Kommitté");
    await userEvent.click(category.getByRole("checkbox", { name: "actorPresent" }));
    await userEvent.click(category.getByRole("checkbox", { name: "showTitle" }));
    await userEvent.selectOptions(category.getByLabelText(/personOrder/), "FIRST_NAME");
    await userEvent.click(category.getByRole("button", { name: "save" }));
    await waitFor(() =>
      expect(actions.saveTaskCategoryAction).toHaveBeenCalledWith(null, {
        name: "Kommitté",
        actorPresent: true,
        instruments: false,
        personOrder: "FIRST_NAME",
        showTitle: false,
      })
    );

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    const task = await add("tasks");

    await userEvent.type(task.getByLabelText("name"), "Kostymör");
    await userEvent.selectOptions(task.getByLabelText("category"), "t2");
    await userEvent.click(task.getByRole("checkbox", { name: "board" }));
    await userEvent.clear(task.getByLabelText("position"));
    await userEvent.type(task.getByLabelText("position"), "5");
    await userEvent.click(task.getByRole("checkbox", { name: "showName" }));
    await userEvent.click(task.getByRole("button", { name: "save" }));
    await waitFor(() =>
      expect(actions.saveTaskAction).toHaveBeenCalledWith(null, {
        name: "Kostymör",
        categoryId: "t2",
        board: true,
        position: 5,
        showName: false,
      })
    );
  });

  it("orders a category's tasks, by position then name, and saves a move at once", async () => {
    show();

    const categories = within(await section("task-categories"));

    await userEvent.click(categories.getAllByRole("button", { name: "edit" })[0]);

    const order = within(categories.getByRole("list", { name: "taskOrder" }));

    expect(order.getAllByRole("listitem").map((row) => row.textContent)).toEqual([
      expect.stringContaining("Regissör"),
      expect.stringContaining("Sufflör"),
    ]);
    expect(categories.getByRole("button", { name: "moveUp: Regissör" })).toBeDisabled();
    await userEvent.click(categories.getByRole("button", { name: "moveUp: Sufflör" }));
    await waitFor(() => expect(actions.reorderTasksAction).toHaveBeenCalledWith("t1", ["u2", "u1"]));
  });

  it("orders the task categories, by position then name, and saves a move at once", async () => {
    show();

    const categories = within(await section("task-categories"));

    await userEvent.click(categories.getByRole("button", { name: "categoryOrder" }));
    expect(
      within(categories.getByRole("list", { name: "categoryOrder" }))
        .getAllByRole("listitem")
        .map((row) => row.textContent)
    ).toEqual([expect.stringContaining("Ensemble"), expect.stringContaining("Orkester")]);
    await userEvent.click(categories.getByRole("button", { name: "moveDown: Ensemble" }));
    await waitFor(() => expect(actions.reorderTaskCategoriesAction).toHaveBeenCalledWith(["t2", "t1"]));
  });

  it("marks a task whose name spex pages leave out", async () => {
    show();

    const tasks = await section("tasks");

    expect(within(tasks).getAllByRole("listitem")[1]).toHaveTextContent("noName");
    expect(within(tasks).getAllByRole("listitem")[0]).not.toHaveTextContent("noName");
  });

  it("marks the board's tasks and narrows tasks and spex to a category", async () => {
    show();

    const tasks = await section("tasks");

    expect(within(tasks).getAllByRole("listitem")[0]).toHaveTextContent("board");
    expect(within(tasks).getAllByRole("listitem")).toHaveLength(3);
    await userEvent.selectOptions(within(tasks).getByRole("combobox", { name: "filterCategory" }), "t2");
    expect(
      within(tasks)
        .getAllByRole("listitem")
        .map((row) => row.textContent)
    ).toEqual([expect.stringContaining("Fiol")]);

    const spex = within(await section("spex")).getByRole("combobox", { name: "filterCategory" });

    expect(within(spex).queryByRole("option", { name: "Gamla spexet" })).not.toBeInTheDocument();
    await userEvent.selectOptions(spex, "k1");
    expect(within(panel("spex")).getAllByRole("listitem")).toHaveLength(1);
  });

  it("offers retiring and merging to admins only, and opens a highlighted record", () => {
    show(false, "u2");

    expect(screen.queryByRole("button", { name: "retire" })).not.toBeInTheDocument();
    expect(tab("tasks")).toHaveAttribute("aria-selected", "true");
    expect(within(panel("tasks")).getByLabelText("name")).toHaveValue("Sufflör");
  });

  it("opens the tab in the address", () => {
    show(true, null, "task-categories");

    expect(
      within(panel("task-categories"))
        .getAllByRole("listitem")
        .map((row) => row.textContent)
    ).toEqual([expect.stringContaining("Ensemble"), expect.stringContaining("Orkester")]);
  });
});
