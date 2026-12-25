import type { NextApiRequest, NextApiResponse } from "next";
import { firebaseDownloadUrl, isSafeObjectName } from "@/lib/cached-media-url";
import { isMediaWidth, replacedMediaWidth } from "@/lib/media-variants";

const MAX_BYTES = 8 * 1024 * 1024;
const ONE_YEAR = "public, max-age=31536000, immutable";

function objectNameFromQuery(path: string | string[] | undefined): string | null {
  const parts = Array.isArray(path) ? path : path ? [path] : [];
  if (parts.length === 0) return null;
  let name = "";
  try {
    name = parts.map((part) => decodeURIComponent(part)).join("/");
  } catch {
    return null;
  }
  return isSafeObjectName(name) ? name : null;
}

const RESIZABLE = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Shrink to `width` and re-encode as WebP. The CDN keeps the result for a year,
 * separately in each region. On any failure the original bytes are served.
 */
async function resize(input: Buffer, width: number): Promise<Buffer | null> {
  try {
    const sharp = (await import("sharp")).default;
    return await sharp(input)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 72 })
      .toBuffer();
  } catch (e) {
    console.error("[media] resize", e);
    return null;
  }
}

/** Same-origin cache for Firebase Storage images. Browsers and the CDN hit this, not Storage. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).end();
  }

  const objectName = objectNameFromQuery(req.query.path);
  if (!objectName) return res.status(400).end();

  const widthParam = typeof req.query.w === "string" ? Number(req.query.w) : NaN;
  const newWidth = replacedMediaWidth(widthParam);
  if (newWidth) {
    const path = objectName.split("/").map(encodeURIComponent).join("/");
    res.setHeader("Cache-Control", ONE_YEAR);
    res.setHeader("CDN-Cache-Control", ONE_YEAR);
    return res.redirect(308, `/api/media/${path}?w=${newWidth}`);
  }
  if (req.query.w !== undefined && !isMediaWidth(widthParam)) return res.status(400).end();
  const width = isMediaWidth(widthParam) ? widthParam : null;

  let upstream: Response;
  try {
    upstream = await fetch(firebaseDownloadUrl(objectName), { redirect: "error" });
  } catch (e) {
    console.error("[media] fetch", objectName, e);
    return res.status(502).end();
  }

  if (!upstream.ok) {
    return res.status(upstream.status === 404 ? 404 : 502).end();
  }

  const contentType = upstream.headers.get("content-type")?.split(";")[0]?.trim() || "";
  if (!contentType.startsWith("image/")) return res.status(415).end();

  const lengthHeader = upstream.headers.get("content-length");
  if (lengthHeader && Number(lengthHeader) > MAX_BYTES) return res.status(413).end();

  let bytes: Buffer = Buffer.from(await upstream.arrayBuffer());
  if (bytes.length > MAX_BYTES) return res.status(413).end();

  let outType = contentType;
  if (width && RESIZABLE.has(contentType)) {
    const resized = await resize(bytes, width);
    if (resized) {
      bytes = resized;
      outType = "image/webp";
    }
  }

  res.setHeader("Content-Type", outType);
  res.setHeader("Cache-Control", ONE_YEAR);
  res.setHeader("CDN-Cache-Control", ONE_YEAR);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.status(200);
  if (req.method === "HEAD") return res.end();
  return res.send(bytes);
}
