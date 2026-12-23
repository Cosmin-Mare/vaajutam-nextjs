import UPNG from "@pdf-lib/upng";

/** Lighter than this is the pad's background (248, 249, 250), not ink. */
const PAPER = 240;

/**
 * Cuts the strokes out of the image the signature pad sends: black on a clear background, without
 * the empty space around them. Null when nothing was drawn.
 */
export function signatureStrokes(png: Uint8Array): Uint8Array | null {
  const image = UPNG.decode(new Uint8Array(png).buffer);
  const { width, height } = image;
  const rgba = new Uint8Array(UPNG.toRGBA8(image)[0]!);

  const ink = new Uint8Array(width * height);
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      // As seen on white paper, in case the background is already clear.
      const shade = 255 - ((255 - rgba[i * 4 + 1]!) * rgba[i * 4 + 3]!) / 255;
      if (shade >= PAPER) continue;
      ink[i] = Math.round(255 * (1 - shade / PAPER));
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  if (right < 0) return null;

  const w = right - left + 1;
  const h = bottom - top + 1;
  const strokes = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      strokes[(y * w + x) * 4 + 3] = ink[(top + y) * width + left + x]!;
    }
  }
  return new Uint8Array(UPNG.encode([strokes.buffer], w, h, 0));
}
