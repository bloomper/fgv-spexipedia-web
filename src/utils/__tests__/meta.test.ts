import { describe, expect, it } from "vitest";
import { htmlToText, leadDescription, META_DESCRIPTION_LENGTH, metaText } from "@/utils/meta";

describe("meta", () => {
  it("takes the text of HTML", () => {
    expect(htmlToText('<h2>Om</h2>\n<p>Ett <a href="/x">spex</a> &amp; en&nbsp;fest &#8211; &#x263A;</p>')).toBe(
      "Om Ett spex & en fest – ☺"
    );
    expect(htmlToText("<p>a</p><script>alert(1)</script><style>p{}</style>b")).toBe("a b");
    expect(htmlToText("&bogus; &lt;b&gt;")).toBe("&bogus; <b>");
    expect(htmlToText(null)).toBe("");
  });

  it("keeps short texts and collapses whitespace", () => {
    expect(metaText("  Ett\n spex  ")).toBe("Ett spex");
    expect(metaText("   ")).toBeUndefined();
    expect(metaText(null)).toBeUndefined();
  });

  it("cuts long texts at a word with an ellipsis", () => {
    const long = "Napoleon på Elba, ".repeat(20);
    const text = metaText(long)!;

    expect(text.length).toBeLessThanOrEqual(META_DESCRIPTION_LENGTH);
    expect(text.endsWith("…")).toBe(true);
    expect(text).not.toMatch(/[ ,]…$/);
    expect(long.startsWith(text.slice(0, -1))).toBe(true);
  });

  it("cuts a text without spaces anywhere", () => {
    expect(metaText("x".repeat(200), 20)).toBe(`${"x".repeat(19)}…`);
  });

  it("puts the lead first and the text after it, within the length", () => {
    expect(leadDescription("Spexet Napoleon, 1990.", "  Om kejsaren. ")).toBe("Spexet Napoleon, 1990. Om kejsaren.");
    expect(leadDescription("Spexet Napoleon, 1990.", null)).toBe("Spexet Napoleon, 1990.");
    expect(leadDescription("Lead.", "word ".repeat(100), 30)).toBe("Lead. word word word word…");
  });
});
