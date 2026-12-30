import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { getAdminApp } from "@/lib/firebase-admin";

/**
 * Newsletter addresses. The admin app reads the same collection and sends the emails, so
 * the document id, `status` and `token` must stay in step with its `src/lib/newsletter-people.ts`.
 *
 * Each address has one document, whose id is a hash of the address. Sign-ups from before
 * this have random ids and no status; the admin treats them as subscribed until a hashed
 * document exists for the same address.
 */

/** Change when the text under the form changes, so we know what each person agreed to. */
const CONSENT_VERSION = "2026-12";

function collection() {
  const name = process.env.FIRESTORE_NEWSLETTER_COLLECTION?.trim() || "newsletter_emails";
  return getFirestore(getAdminApp()).collection(name);
}

/** The address in lower case, or null if it can't be one. */
export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length > 254) return null;
  return /^[^\s@<>()",;:\\[\]]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z0-9-]{2,}$/.test(email) ? email : null;
}

const MIN_ELAPSED_MS = 2000;
const MAX_GMAIL_DOTS = 3;

/**
 * Why a sign-up looks like a bot's, or null for a person's. From April to December 2026
 * bots left 69 of the 73 addresses on the list, most of them Gmail with a dot after every
 * letter or two. Gmail ignores dots, so a person can always leave them out.
 */
export function signupRefusal(body: unknown): "trap" | "speed" | "dots" | null {
  const { email, website, elapsed } = (body ?? {}) as Record<string, unknown>;
  // Hidden from people, so only a bot fills it in.
  if (website) return "trap";
  // The page fills this in on submit; a bot that posts straight to the address leaves it out.
  if (typeof elapsed !== "string" || !(Number.parseInt(elapsed, 10) >= MIN_ELAPSED_MS)) return "speed";
  const [, name] = /^(.+)@(?:gmail|googlemail)\.com$/.exec(normalizeEmail(email) ?? "") ?? [];
  return name && name.split(".").length - 1 > MAX_GMAIL_DOTS ? "dots" : null;
}

export function subscriberId(email: string): string {
  return createHash("sha256").update(email).digest("hex");
}

/**
 * Saves the address once. Someone who had unsubscribed is subscribed again. Someone the admin
 * added by hand (`source: "admin"`) now has a sign-up of their own, which is better proof.
 */
export async function subscribe(email: string): Promise<void> {
  const ref = collection().doc(subscriberId(email));
  await ref.firestore.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists && snap.get("status") !== "unsubscribed" && snap.get("source") !== "admin") return;
    tx.set(
      ref,
      {
        email,
        status: "active",
        source: "website",
        consentVersion: CONSENT_VERSION,
        consentAt: FieldValue.serverTimestamp(),
        ...(snap.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
        // An address the admin unsubscribed before its first newsletter has no token yet.
        ...(snap.get("token") ? {} : { token: randomBytes(24).toString("hex") }),
      },
      { merge: true },
    );
  });
}

function sameToken(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** False when the link is not one we sent. */
export async function unsubscribe(id: unknown, token: unknown): Promise<boolean> {
  if (typeof id !== "string" || !/^[0-9a-f]{64}$/.test(id)) return false;
  if (typeof token !== "string" || !/^[0-9a-f]{48}$/.test(token)) return false;
  const ref = collection().doc(id);
  const snap = await ref.get();
  const saved: unknown = snap.get("token");
  if (typeof saved !== "string" || !sameToken(saved, token)) return false;
  if (snap.get("status") !== "unsubscribed") {
    await ref.update({ status: "unsubscribed", unsubscribedAt: FieldValue.serverTimestamp() });
  }
  return true;
}
