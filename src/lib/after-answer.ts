import { errorLabel } from "@/lib/error-label";

type VercelContext = { get?: () => { waitUntil?: (work: Promise<unknown>) => void } | undefined };

/**
 * For work the visitor should not wait for. Vercel stops the server once it has answered, unless it
 * is told that work is left; this is what `waitUntil` from `@vercel/functions` does. Anywhere else,
 * or if Vercel does not take the work, the answer waits for it, so that it is not lost.
 */
export async function finishAfterAnswer(work: Promise<unknown>): Promise<void> {
  // Which of the two happened is logged, because nobody can tell from outside.
  try {
    const contexts = globalThis as { [name: symbol]: VercelContext | undefined };
    const vercel = contexts[Symbol.for("@vercel/request-context")]?.get?.();
    if (vercel?.waitUntil) {
      vercel.waitUntil(work);
      console.info("[after-answer] the visitor does not wait");
      return;
    }
  } catch (e) {
    console.error("[after-answer] Vercel did not take the work", errorLabel(e));
  }
  console.info("[after-answer] the visitor waits");
  await work;
}
