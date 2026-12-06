import { describe, expect, it } from "vitest";
import { parseShown, shownHref } from "@/utils/spex-filter";

describe("parseShown", () => {
  it("shows originals only unless the address asks for revivals or both", () => {
    expect(parseShown({})).toBe("spex");
    expect(parseShown({ show: "revivals" })).toBe("revivals");
    expect(parseShown({ show: ["all", "spex"] })).toBe("all");
    expect(parseShown({ show: "nope" })).toBe("spex");
  });
});

describe("shownHref", () => {
  it("keeps the order and leaves the default out of the address", () => {
    expect(shownHref("/spex", { sort: "title", dir: "asc", show: "all" }, "spex")).toBe("/spex?sort=title&dir=asc");
    expect(shownHref("/spex", {}, "revivals")).toBe("/spex?show=revivals");
  });
});
