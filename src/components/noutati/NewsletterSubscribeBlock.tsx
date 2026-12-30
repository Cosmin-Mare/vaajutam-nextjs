"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { markConversionPending, sendPendingConversion, takePendingConversion } from "@/lib/ads";

type Props = {
  /**
   * Path to append `?subscribed=1` (or `0` if saving failed) after form POST (no query/hash).
   * Must be stable for SSR: do not read `useRouter` here for the initial tree.
   */
  returnTo?: string;
};

/**
 * Success from `?subscribed=1` is applied in `useEffect` so the first paint
 * always matches the server and avoids hydration mismatches with ISR.
 */
export function NewsletterSubscribeBlock({ returnTo = "/" }: Props) {
  const router = useRouter();
  const [subscribed, setSubscribed] = useState(false);
  const [failed, setFailed] = useState(false);
  const openedAt = useRef(0);
  const elapsed = useRef<HTMLInputElement>(null);

  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (!router.isReady) return;
    const result = router.query.subscribed;
    setSubscribed(result === "1");
    setFailed(result === "0");
    if (result === "1") return sendPendingConversion("newsletter");
    takePendingConversion("newsletter");
  }, [router.isReady, router.query.subscribed]);

  if (subscribed) {
    return (
      <div className="projects-title">
        <p className="h3 mb-0" role="status">
          V-ați abonat cu succes la newsletter! Vă mulțumim pentru interes!
        </p>
      </div>
    );
  }

  return (
    <form
      className="row d-flex justify-content-center email-form"
      action="/api/newsletter"
      method="post"
      onSubmit={() => {
        if (elapsed.current) elapsed.current.value = String(Date.now() - openedAt.current);
        markConversionPending("newsletter");
      }}
    >
      {failed ? (
        <p className="col-12 newsletter-error" role="alert">
          Nu am putut salva adresa. Verifică dacă e scrisă corect și încearcă din nou. Dacă e de
          Gmail, o poți scrie fără puncte înainte de @.
        </p>
      ) : null}
      <input type="hidden" name="return_to" value={returnTo} />
      {/* Both tell bots apart from people: see signupRefusal in src/lib/newsletter.ts. */}
      <input type="hidden" name="elapsed" ref={elapsed} defaultValue="" />
      <div className="newsletter-trap" aria-hidden="true">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="col-sm-12 col-lg-5">
        <input
          type="email"
          className="form-control"
          placeholder="Email"
          aria-label="Adresa de e-mail"
          autoComplete="email"
          id="email"
          name="email"
          required
        />
      </div>
      <div className="col-sm-12 col-lg-4">
        <button type="submit" className="btn btn-primary-pink-round btn-lg px-4">
          Abonează-te pentru noutăți
        </button>
      </div>
      <p className="col-12 newsletter-consent">
        Prin abonare ești de acord să primești pe e-mail noutăți de la asociație. Te poți dezabona
        oricând. <Link href="/newsletter/confidentialitate">Cum folosim adresa</Link>
      </p>
    </form>
  );
}
