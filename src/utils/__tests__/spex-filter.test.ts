import { describe, expect, it } from "vitest";
import { parseShown } from "@/utils/spex-filter";

describe("parseShown", () => {
  it("shows originals only unless the address asks for revivals or both", () => {
    expect(parseShown({})).toBe("spex");
    expect(parseShown({ show: "revivals" })).toBe("revivals");
    expect(parseShown({ show: ["all", "spex"] })).toBe("all");
    expect(parseShown({ show: "nope" })).toBe("spex");
  });
});
