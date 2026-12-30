import type { NextApiRequest, NextApiResponse } from "next";
import { errorLabel } from "@/lib/error-label";
import { isFirebaseConfigured } from "@/lib/firebase-admin";
import { normalizeEmail, signupRefusal, subscribe } from "@/lib/newsletter";

const DEFAULT_RETURN = "/noutati";

/**
 * Only same-origin path redirects (e.g. `/`, `/noutati`); disallows `//` and `..`.
 */
function safeReturnPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const t = raw.trim();
  if (t.length < 1 || t.length > 200) return null;
  if (!t.startsWith("/") || t.startsWith("//") || t.includes("..") || t.includes("://")) {
    return null;
  }
  if (t.includes("?") || t.includes("#") || t.includes("\0") || /[\r\n]/.test(t)) {
    return null;
  }
  return t;
}

/** `subscribed=1` only when the address was saved; `0` makes the form say it was not. */
function redirectWithSubscribed(res: NextApiResponse, path: string, saved: boolean) {
  const u = new URL("https://internal.invalid" + (path === "/" ? "/" : path));
  u.searchParams.set("subscribed", saved ? "1" : "0");
  const next = (u.pathname === "" ? "/" : u.pathname) + (u.search || "");
  return res.redirect(303, next);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }

  const returnPath = safeReturnPath(req.body?.return_to);

  const email = normalizeEmail(req.body?.email);
  const refusal = signupRefusal(req.body);
  if (refusal) console.info("newsletter: sign-up refused,", refusal);
  let saved = false;
  if (email && !refusal) {
    try {
      if (isFirebaseConfigured()) {
        await subscribe(email);
        saved = true;
      }
    } catch (e) {
      console.error("newsletter", errorLabel(e));
    }
  }

  return redirectWithSubscribed(res, returnPath ?? DEFAULT_RETURN, saved);
}
