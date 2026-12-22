"use client";

import { useEffect, useState } from "react";
import {
  adsConfig,
  getConsent,
  loadGoogleTag,
  onOpenCookieSettings,
  openCookieSettings,
  setConsent,
  type Consent,
} from "@/lib/ads";

export function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!adsConfig()) return;
    loadGoogleTag();
    setOpen(getConsent() === null);
    return onOpenCookieSettings(() => setOpen(true));
  }, []);

  if (!open) return null;

  const choose = (choice: Consent) => {
    setConsent(choice);
    setOpen(false);
  };

  return (
    <section className="cookie-banner" aria-label="Cookie-uri">
      <p>
        Folosim cookie-uri Google Ads ca să vedem câte formulare și mesaje primim în urma
        reclamelor. Nu trimitem către Google Ads ce scrii în formulare. Le pornim doar dacă accepți.
      </p>
      <div className="cookie-banner-actions">
        <button type="button" className="btn-va" onClick={() => choose("denied")}>
          Refuz
        </button>
        <button type="button" className="btn-va" onClick={() => choose("granted")}>
          Accept
        </button>
      </div>
    </section>
  );
}

/** Footer link that reopens the banner. Hidden when the site uses no such cookies. */
export function CookieSettingsLink() {
  if (!adsConfig()) return null;
  return (
    <button type="button" className="cookie-settings-link" onClick={openCookieSettings}>
      Setări cookie-uri
    </button>
  );
}
