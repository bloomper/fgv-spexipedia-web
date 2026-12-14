import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { AnchorTarget } from "@/components/wiki/anchor-target.client";

const page = (hash: string) => {
  window.history.replaceState(null, "", `/spex/1996-nobel${hash}`);
  return render(
    <>
      <ol>
        <li id="number-a">Ouvertyr</li>
        <li id="number-b">Ståndsmässig reklam</li>
      </ol>
      <AnchorTarget />
    </>
  );
};

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("The anchor target", () => {
  it("brings the element the anchor names into view and marks it once the page has arrived", () => {
    const scroll = vi.fn();

    Element.prototype.scrollIntoView = scroll;
    const { container } = page("#number-b");

    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.contexts[0]).toBe(container.querySelector("#number-b"));
    expect(container.querySelector("[data-anchor-target]")?.id).toBe("number-b");
  });

  it("does nothing without an anchor, or for one the page does not have", () => {
    const scroll = vi.fn();

    Element.prototype.scrollIntoView = scroll;
    const { container, unmount } = page("");

    unmount();
    page("#number-x");

    expect(scroll).not.toHaveBeenCalled();
    expect(container.querySelector("[data-anchor-target]")).toBeNull();
  });
});
