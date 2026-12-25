import type { NextApiRequest, NextApiResponse } from "next";
import { isFirebaseConfigured } from "@/lib/firebase-admin";
import { firestorePing } from "@/lib/firestore";

/**
 * GET /api/health/db — Firestore connectivity (name kept for existing monitors).
 *
 * The CDN keeps a healthy answer for an hour, because each check starts the
 * Firebase library. So a monitor can notice an outage up to an hour late.
 */
const HEALTHY_CACHE = "public, max-age=0, s-maxage=3600";

export default async function handler(_req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (!isFirebaseConfigured()) {
    return res.status(200).json({
      status: "not_configured",
      message:
        "Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_PATH / GOOGLE_APPLICATION_CREDENTIALS.",
    });
  }
  try {
    const ok = await firestorePing();
    if (ok) res.setHeader("Cache-Control", HEALTHY_CACHE);
    return res.status(200).json({
      status: ok ? "ok" : "empty",
      backend: "firestore",
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    const body = {
      status: "error",
      message: msg,
      ...(process.env.NODE_ENV === "development" && {
        hint: "Check Firebase credentials, Firestore API enabled, and rules for the service account.",
      }),
    };
    if (process.env.NODE_ENV === "development") {
      console.error("[api/health/db]", e);
    }
    return res.status(500).json(body);
  }
}
