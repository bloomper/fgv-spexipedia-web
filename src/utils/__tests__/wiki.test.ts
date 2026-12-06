import { describe, expect, it } from "vitest";
import { creditLabel, groupBy, melodyMessage, personLabel, personNameParts, sceneLabel } from "@/utils/wiki";
import sv from "../../../messages/sv.json";
import en from "../../../messages/en.json";
import { diffLines } from "@/utils/diff";

describe("people on pages", () => {
  it("shows members the name with the nickname, visitors the nickname, and nothing without either", () => {
    expect(personLabel({ name: "Bertil Basson", nickname: "Basen" })).toBe("Bertil ”Basen” Basson");
    expect(personLabel({ name: "David Dirigentsson", nickname: null })).toBe("David Dirigentsson");
    expect(personLabel({ name: null, nickname: "Basen" })).toBe("Basen");
    expect(personLabel({ name: null, nickname: null })).toBeNull();
    expect(personLabel(null)).toBeNull();
    expect(creditLabel({ name: "ABBA" })).toBe("ABBA");
    expect(creditLabel({ person: { nickname: "Evita" }, name: null })).toBe("Evita");
    expect(creditLabel({ person: { nickname: null } })).toBeNull();
  });

  it("puts the nicknames between the given names and the surname", () => {
    expect(personNameParts({ name: "Bertil Basson", nickname: "Basen" })).toEqual({
      first: "Bertil",
      nicknames: ["Basen"],
      last: "Basson",
    });
    expect(personLabel({ name: "Per Olof Andersson", nickname: "Pelle" })).toBe("Per Olof ”Pelle” Andersson");
    expect(personLabel({ name: "Hans von Essen", nickname: "Hasse" })).toBe("Hans ”Hasse” von Essen");
    expect(personLabel({ name: "  Bertil   Basson ", nickname: " Basen " })).toBe("Bertil ”Basen” Basson");
    expect(personLabel({ name: "Cher", nickname: "Diva" })).toBe("Cher ”Diva”");
  });

  it("takes the given names and the surname as the server sends them apart", () => {
    expect(
      personNameParts({ name: "Anna Maria van der Berg", firstName: "Anna Maria", lastName: "van der Berg", nickname: "Ankan" })
    ).toEqual({ first: "Anna Maria", nicknames: ["Ankan"], last: "van der Berg" });
    // Where the last word would be wrong
    expect(personLabel({ name: "Lars Erik Lind Holm", firstName: "Lars Erik", lastName: "Lind Holm", nickname: "Lasse" })).toBe(
      "Lars Erik ”Lasse” Lind Holm"
    );
    expect(personLabel({ name: "Lars Erik Lind Holm", nickname: "Lasse" })).toBe("Lars Erik Lind ”Lasse” Holm");
    expect(personLabel({ firstName: "Lars Erik", lastName: "Lind Holm", nickname: "lind" })).toBe("Lars Erik Lind Holm");
    expect(personLabel({ firstName: null, lastName: "Cher", nickname: "Diva" })).toBe("Cher ”Diva”");
    expect(personLabel({ firstName: " ", lastName: "", name: "Bertil Basson", nickname: "Basen" })).toBe("Bertil ”Basen” Basson");
  });

  it("leaves out a nickname that only repeats the given name or the surname", () => {
    expect(personLabel({ name: "Bertil Basson", nickname: "bertil" })).toBe("Bertil Basson");
    expect(personLabel({ name: "Bertil Basson", nickname: " BASSON " })).toBe("Bertil Basson");
    expect(personLabel({ name: "Per Olof Andersson", nickname: "Per Olof" })).toBe("Per Olof Andersson");
    expect(personLabel({ name: "Per Olof Andersson", nickname: "Olof" })).toBe("Per Olof Andersson");
    expect(personNameParts({ name: "Bertil Basson", nickname: "Bertil" })).toEqual({
      first: "Bertil",
      nicknames: [],
      last: "Basson",
    });
  });

  it("shows several nicknames each on its own, without the commas", () => {
    expect(personNameParts({ name: "Bertil Basson", nickname: "Basen, Bettan,Bert" })?.nicknames).toEqual([
      "Basen",
      "Bettan",
      "Bert",
    ]);
    expect(personLabel({ name: "Bertil Basson", nickname: "Basen, Bettan" })).toBe("Bertil ”Basen” ”Bettan” Basson");
    expect(personLabel({ name: "Bertil Basson", nickname: "Basen, Bertil, basson, , basen" })).toBe(
      "Bertil ”Basen” Basson"
    );
    expect(personLabel({ name: null, nickname: "Basen, Bettan" })).toBe("Basen Bettan");
    expect(personLabel({ name: null, nickname: " , " })).toBeNull();
  });

  it("groups in the order first seen", () => {
    expect(groupBy([1, 2, 3, 4], (n) => n % 2)).toEqual([
      [1, [1, 3]],
      [0, [2, 4]],
    ]);
  });
});

describe("numbers", () => {
  it("puts the original artist in parentheses, and leaves the parentheses out without one", () => {
    expect(melodyMessage({ originalTitle: "Waterloo", originalArtist: "ABBA" })).toEqual({
      key: "melodyBy",
      values: { title: "Waterloo", artist: "ABBA" },
    });
    expect(melodyMessage({ originalTitle: "Waterloo", originalArtist: null })).toEqual({
      key: "melody",
      values: { title: "Waterloo" },
    });
    expect(melodyMessage({ originalTitle: "Waterloo", originalArtist: "  " })?.key).toBe("melody");
    expect(melodyMessage({ originalTitle: " ", originalArtist: "ABBA" })).toBeNull();
    expect(melodyMessage({ originalTitle: null })).toBeNull();
    for (const messages of [sv, en]) {
      expect(messages.SpexPage.melody).not.toMatch(/[()]/);
      expect(messages.SpexPage.melodyBy).toContain("({artist})");
    }
  });
});

describe("differences", () => {
  it("keeps the common lines and marks what was removed and added", () => {
    expect(diffLines("a\nb\nc", "a\nx\nc\nd")).toEqual([
      { kind: "same", text: "a" },
      { kind: "removed", text: "b" },
      { kind: "added", text: "x" },
      { kind: "same", text: "c" },
      { kind: "added", text: "d" },
    ]);
    expect(diffLines("", "a")).toEqual([
      { kind: "removed", text: "" },
      { kind: "added", text: "a" },
    ]);
  });
});

describe("sceneLabel", () => {
  it("numbers a scene with a title, not one named by its number", () => {
    expect(sceneLabel({ position: 2, title: "Tronsalen" })).toBe("2. Tronsalen");
    expect(sceneLabel({ position: 2, title: "Scen 2" })).toBe("Scen 2");
    expect(sceneLabel({ position: 2, title: "2" })).toBe("2");
  });
});
