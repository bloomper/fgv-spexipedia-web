import { describe, expect, it } from "vitest";
import { creditsPageHref, creditsPageOf } from "@/utils/credits-pages";

describe("Pages of unresolved credits", () => {
  it("read the page from the address, the first for anything else", () => {
    expect(creditsPageOf("3")).toBe(3);
    expect(creditsPageOf(["2", "5"])).toBe(2);
    expect(creditsPageOf(undefined)).toBe(1);
    expect(creditsPageOf("0")).toBe(1);
    expect(creditsPageOf("-2")).toBe(1);
    expect(creditsPageOf("2.5")).toBe(1);
    expect(creditsPageOf("x")).toBe(1);
    expect(creditsPageOf("99999999")).toBe(1);
  });

  it("link the first page without a parameter", () => {
    expect(creditsPageHref(1)).toBe("/manage/credits");
    expect(creditsPageHref(4)).toBe("/manage/credits?page=4");
  });
});
