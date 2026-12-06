/**
 * An image of Spexipedia's own, from the media server, in the size the layout needs: the browser picks from the
 * thumbnail (about 320 px), page (1280) and full (2560) variants. An SVG image is shown as it is (`svgUrl`), sharp at
 * every size. Plain `<img>`, never `next/image`: the media server has made the sizes already, and serves an SVG
 * sandboxed.
 */
export type WikiImageData = {
  id: string;
  alt: string;
  caption?: string | null;
  width: number;
  height: number;
  thumbnailUrl: string;
  pageUrl: string;
  fullUrl: string;
  /** The image itself, for an SVG image; null for others. */
  svgUrl?: string | null;
};

export function WikiImage({
  image,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  className,
  eager = false,
}: {
  image: WikiImageData;
  sizes?: string;
  className?: string;
  eager?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.svgUrl ?? image.pageUrl}
      srcSet={image.svgUrl ? undefined : `${image.thumbnailUrl} 320w, ${image.pageUrl} 1280w, ${image.fullUrl} 2560w`}
      sizes={image.svgUrl ? undefined : sizes}
      width={image.width}
      height={image.height}
      alt={image.alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
