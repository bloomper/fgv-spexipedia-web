import "server-only";

import type { Metadata } from "next";
import { metaText } from "@/utils/meta";

const SITE = "Spexipedia";

/**
 * A page anyone may see: indexed, with a preview for sharing. The image is a JPEG, which every preview reads. The
 * description is cut to what search engines show (`metaText`).
 */
export function publicMetadata(title: string, description?: string | null, image?: string | null): Metadata {
  const fullTitle = `${title} – ${SITE}`;
  const text = metaText(description);

  return {
    title: fullTitle,
    description: text,
    robots: { index: true, follow: true },
    openGraph: {
      title: fullTitle,
      description: text,
      siteName: SITE,
      type: "article",
      images: image ? [image] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary" },
  };
}

/**
 * A page for members or editors, or one not worth indexing (search): not indexed, no preview. A description only for a
 * page visitors reach too.
 */
export function privateMetadata(title: string, description?: string | null): Metadata {
  return {
    title: `${title} – ${SITE}`,
    ...(description ? { description: metaText(description) } : {}),
    robots: { index: false, follow: false },
  };
}
