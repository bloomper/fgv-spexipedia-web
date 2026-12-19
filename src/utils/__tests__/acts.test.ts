import { describe, expect, it } from "vitest";
import { hasActs } from "@/utils/wiki";

describe("hasActs", () => {
  it("is false when everything is in act 1, as lists that do not say are", () => {
    expect(hasActs([{ act: 1 }, { act: 1 }])).toBe(false);
    expect(hasActs([{ act: 1 }, { act: 2 }])).toBe(true);
    expect(hasActs([{ act: 2 }])).toBe(true);
    expect(hasActs([])).toBe(false);
  });
});
