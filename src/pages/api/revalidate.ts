import type { NextApiRequest, NextApiResponse } from "next";
import { getFirestore } from "firebase-admin/firestore";
import { getAdminApp, isFirebaseConfigured } from "@/lib/firebase-admin";

/**
 * Rebuilds a few pages right after someone saves in the admin app, so edits do
 * not wait for the weekly refresh in `revalidate.ts`.
 *
 * The admin proves who it is through the database both apps share: it writes a
 * one-time token to `siteRefreshTokens/<token>` and sends the same token here.
 * Only something that can write to Firestore can do that, so no extra secret
 * has to be kept in sync between the two Vercel projects.
 */

const TOKEN = /^[a-f0-9]{48}$/;
const ALLOWED = [
  /^\/$/,
  /^\/noutati$/,
  /^\/proiecte$/,
  /^\/despre-noi$/,
  /^\/parteneri$/,
  /^\/noutate\/\d{1,9}$/,
  /^\/proiect\/\d{1,9}$/,
];
const MAX_PATHS = 6;

type Result = { path: string; ok: boolean };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  const token = typeof req.body?.token === "string" ? req.body.token : "";
  const paths: string[] = Array.isArray(req.body?.paths)
    ? [...new Set<string>(req.body.paths.filter((p: unknown): p is string => typeof p === "string"))]
    : [];

  if (!TOKEN.test(token) || paths.length === 0 || paths.length > MAX_PATHS) {
    return res.status(400).json({ message: "Bad request" });
  }
  if (!paths.every((p) => ALLOWED.some((re) => re.test(p)))) {
    return res.status(400).json({ message: "Path not allowed" });
  }
  if (!isFirebaseConfigured()) {
    return res.status(503).json({ message: "Not configured" });
  }

  const ref = getFirestore(getAdminApp()).collection("siteRefreshTokens").doc(token);
  const snap = await ref.get();
  const expiresAt = Number(snap.data()?.expiresAt);
  // One use only: remove it whether or not it is still good.
  if (snap.exists) await ref.delete();
  if (!snap.exists || !Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    return res.status(401).json({ message: "Invalid token" });
  }

  const results: Result[] = [];
  for (const path of paths) {
    try {
      await res.revalidate(path);
      results.push({ path, ok: true });
    } catch (e) {
      console.error("[api/revalidate]", path, e instanceof Error ? e.message : e);
      results.push({ path, ok: false });
    }
  }
  return res.status(200).json({ results });
}
