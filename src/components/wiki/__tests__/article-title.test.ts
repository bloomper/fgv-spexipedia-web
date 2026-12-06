import { describe, expect, it } from "vitest";
import { splitLegacy } from "../article-title";

describe("splitLegacy", () => {
  it("takes the migration's suffix off a title", () => {
    expect(splitLegacy("Alexander (från gamla wikin)")).toEqual({ name: "Alexander", legacy: true });
  });

  it("leaves other titles as they are", () => {
    expect(splitLegacy("Alexander (1987)")).toEqual({ name: "Alexander (1987)", legacy: false });
  });
});
