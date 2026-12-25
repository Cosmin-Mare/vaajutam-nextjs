/**
 * Widths the /api/media proxy will resize to. A fixed list keeps the CDN cache
 * small. Each size is resized again for every region that asks for it, so a new
 * width costs CPU for every photo on the site.
 */
export const MEDIA_WIDTHS = [320, 640, 1280] as const;
export type MediaWidth = (typeof MEDIA_WIDTHS)[number];

export function isMediaWidth(n: number): n is MediaWidth {
  return (MEDIA_WIDTHS as readonly number[]).includes(n);
}

/** Widths used until December 2026; old links and search engines still ask for them. */
const OLD_WIDTHS: Record<number, MediaWidth> = { 160: 320, 480: 640, 960: 1280 };

/** The width that replaced an old one, or undefined when `n` never was one. */
export function replacedMediaWidth(n: number): MediaWidth | undefined {
  return OLD_WIDTHS[n];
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
  fallback: MediaWidth,
): { src: string; srcSet?: string } {
  if (!src || !isProxied(src)) return { src };
  return {
    src: mediaAt(src, fallback),
    srcSet: MEDIA_WIDTHS.map((w) => `${mediaAt(src, w)} ${w}w`).join(", "),
  };
}
