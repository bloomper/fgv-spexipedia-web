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

import { BulkPublish } from "@/components/wiki/manage/bulk-publish.client";
import { DialogsProvider } from "@bloomper/fgv-web-ui/shell/dialogs";
import { ok, toast } from "@/test/manage-mocks";

const spex = [
  { id: "s1", href: "/spex/1984-lasse-maja", label: "1984 Lasse-Maja", detail: "Chalmersspexet", revival: false },
  { id: "s2", href: "/spex/2010-lasse-maja", label: "2010 Lasse-Maja", detail: null, revival: true },
  { id: "s3", href: "/spex/1985-napoleon", label: "1985 Napoleon", detail: "Chalmersspexet", revival: false },
];
const articles = [{ id: "a1", href: "/articles/vasten", label: "Västen", members: true }];

const show = (withSpex = true) =>
  render(
    <DialogsProvider>
      <BulkPublish
        spex={withSpex ? spex : null}
        articles={articles}
      />
    </DialogsProvider>
  );
const list = (name: string) => screen.getByRole("heading", { name: new RegExp(`^${name}`) }).closest("section")!;
const confirm = async () =>
  userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "publish" }));

describe("BulkPublish", () => {
  beforeEach(() => {
    Object.keys(actions).forEach((key) => delete actions[key]);
    vi.clearAllMocks();
  });

  it("publishes the selected spex pages after a confirmation", async () => {
    actions.publishSpexPagesAction = vi.fn(() => ok(2));
    show();

    const pages = within(list("spexPages"));

    expect(pages.getByRole("button", { name: /^publishSelected/ })).toBeDisabled();
    await userEvent.click(pages.getByRole("checkbox", { name: 'select:{"label":"1984 Lasse-Maja"}' }));
    await userEvent.click(pages.getByRole("checkbox", { name: 'select:{"label":"2010 Lasse-Maja"}' }));
    await userEvent.click(pages.getByRole("button", { name: 'publishSelected:{"count":2}' }));
    await confirm();
    await waitFor(() => expect(actions.publishSpexPagesAction).toHaveBeenCalledWith(["s1", "s2"]));
    expect(toast.success).toHaveBeenCalledWith('published:{"count":2}');
  });

  it("publishes every unpublished article, and asks first", async () => {
    show();

    const list_ = within(list("articles"));

    await userEvent.click(list_.getByRole("button", { name: 'publishAll:{"count":1}' }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: /cancel/i }));
    expect(actions.publishArticlesAction).not.toHaveBeenCalled();

    await userEvent.click(list_.getByRole("button", { name: 'publishAll:{"count":1}' }));
    await confirm();
    await waitFor(() => expect(actions.publishArticlesAction).toHaveBeenCalledWith(null));
  });

  it("shows authors who are no editors only the articles", () => {
    show(false);

    expect(screen.queryByRole("heading", { name: /^spexPages/ })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^articles/ })).toBeInTheDocument();
  });
});
