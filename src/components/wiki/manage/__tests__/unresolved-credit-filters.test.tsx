import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UnresolvedCreditFilters } from "@/components/wiki/manage/unresolved-credit-filters.client";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const params = vi.hoisted(() => ({ current: new URLSearchParams() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/manage/credits",
  useSearchParams: () => params.current,
}));

const LYRICS = "00000000-0000-7000-8000-0000000000a1";
const MUSIC = "00000000-0000-7000-8000-0000000000a2";
const GAMLA = "00000000-0000-7000-8000-0000000000c1";

const show = (props: Partial<Parameters<typeof UnresolvedCreditFilters>[0]> = {}) =>
  render(
    <UnresolvedCreditFilters
      q=""
      kindIds={[]}
      categoryIds={[]}
      kinds={[
        { id: LYRICS, name: "Textförfattare", retired: false },
        { id: MUSIC, name: "Kompositör", retired: false },
      ]}
      categories={[{ id: GAMLA, name: "Gamla Chalmersspexet", retired: false }]}
      {...props}
    />
  );

beforeEach(() => {
  router.replace.mockReset();
  params.current = new URLSearchParams();
});

describe("The unresolved credits' filters", () => {
  it("search as one types, from the first page, keeping the other filters", async () => {
    params.current = new URLSearchParams(`page=3&size=50&kind=${LYRICS}`);
    show({ kindIds: [LYRICS] });

    await userEvent.type(screen.getByRole("searchbox", { name: "search" }), "Nobel");

    await waitFor(() =>
      expect(router.replace).toHaveBeenLastCalledWith(`/manage/credits?size=50&kind=${LYRICS}&q=Nobel`, {
        scroll: false,
      })
    );
  });

  it("narrow to the kinds chosen", async () => {
    show();

    await userEvent.click(screen.getByRole("button", { name: /kind/ }));
    await userEvent.click(await screen.findByText("Kompositör"));

    expect(router.replace).toHaveBeenLastCalledWith(`/manage/credits?kind=${MUSIC}`, { scroll: false });
  });

  it("are cleared all at once", async () => {
    params.current = new URLSearchParams(`q=Nobel&kind=${LYRICS}&category=${GAMLA}&page=2`);
    show({ q: "Nobel", kindIds: [LYRICS], categoryIds: [GAMLA] });

    await userEvent.click(screen.getByRole("button", { name: "reset" }));

    expect(router.replace).toHaveBeenLastCalledWith("/manage/credits", { scroll: false });
    expect(screen.getByRole("searchbox", { name: "search" })).toHaveValue("");
  });
});
