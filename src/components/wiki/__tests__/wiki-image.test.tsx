import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { WikiImage } from "@/components/wiki/wiki-image";

const image = {
  id: "i1",
  alt: "Logga",
  width: 2560,
  height: 1280,
  thumbnailUrl: "/media/images/i1/thumbnail.webp",
  pageUrl: "/media/images/i1/page.webp",
  fullUrl: "/media/images/i1/full.webp",
};

describe("WikiImage", () => {
  it("lets the browser pick a raster variant for its size", () => {
    render(<WikiImage image={{ ...image, svgUrl: null }} />);

    const img = screen.getByRole("img", { name: "Logga" });

    expect(img).toHaveAttribute("src", image.pageUrl);
    expect(img.getAttribute("srcset")).toContain("/media/images/i1/full.webp 2560w");
  });

  it("shows an SVG image as it is, at every size", () => {
    render(<WikiImage image={{ ...image, svgUrl: "/media/images/i1/image.svg" }} />);

    const img = screen.getByRole("img", { name: "Logga" });

    expect(img).toHaveAttribute("src", "/media/images/i1/image.svg");
    expect(img).not.toHaveAttribute("srcset");
    expect(img).not.toHaveAttribute("sizes");
  });
});
