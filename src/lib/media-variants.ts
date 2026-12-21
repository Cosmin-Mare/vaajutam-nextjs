/**
 * Widths the /api/media proxy will resize to. A fixed list keeps the CDN cache
 * small: each image has at most this many variants, each fetched once.
 */
export const MEDIA_WIDTHS = [160, 320, 480, 640, 960, 1280] as const;
export type MediaWidth = (typeof MEDIA_WIDTHS)[number];

export function isMediaWidth(n: number): n is MediaWidth {
  return (MEDIA_WIDTHS as readonly number[]).includes(n);
}

function isProxied(src: string): boolean {
  return src.startsWith("/api/media/");
}

/** A resized copy of a proxied image; other URLs (local /images/...) are returned as is. */
export function mediaAt(src: string, width: MediaWidth): string {
  if (!src || !isProxied(src)) return src;
  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
}

/** src and srcSet for an <img>, so phones download a smaller file than desktops. */
export function responsiveMedia(
  src: string,
  widths: MediaWidth[],
  fallback: MediaWidth,
): { src: string; srcSet?: string } {
  if (!src || !isProxied(src)) return { src };
  return {
    src: mediaAt(src, fallback),
    srcSet: widths.map((w) => `${mediaAt(src, w)} ${w}w`).join(", "),
  };
}
