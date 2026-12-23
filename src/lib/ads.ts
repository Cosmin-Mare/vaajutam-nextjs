/**
 * Google Ads conversions, loaded only after the visitor accepts cookies.
 * Never pass anything a visitor typed to these functions: events carry only the conversion label.
 */
export type Conversion = "form230_submit" | "contact" | "newsletter";
export type Consent = "granted" | "denied";

type AdsConfig = { id: string; labels: Record<Conversion, string> };
type AdsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

const CONSENT_KEY = "va-cookie-consent";
const CONSENT_EVENT = "va-cookie-consent-change";
const OPEN_EVENT = "va-cookie-settings-open";
const SCRIPT_ID = "google-ads-tag";

const ALL_DENIED = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
};
/** What "Accept" allows. Personalised ads stay off. */
const ACCEPTED = {
  ad_storage: "granted",
  ad_user_data: "granted",
  ad_personalization: "denied",
  analytics_storage: "granted",
};

/** Null unless all four variables are set; then there is no tag and no cookie banner. */
export function adsConfig(): AdsConfig | null {
  // Next.js replaces these at build time, so each name has to be written out in full.
  const id = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim();
  const form230 = process.env.NEXT_PUBLIC_ADS_LABEL_230?.trim();
  const contact = process.env.NEXT_PUBLIC_ADS_LABEL_CONTACT?.trim();
  const newsletter = process.env.NEXT_PUBLIC_ADS_LABEL_NEWSLETTER?.trim();
  if (!id || !form230 || !contact || !newsletter) return null;
  return { id, labels: { form230_submit: form230, contact, newsletter } };
}

/** The visitor's choice, or null when they have not chosen yet. */
export function getConsent(): Consent | null {
  try {
    const v = window.localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function setConsent(choice: Consent) {
  try {
    window.localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    /* storage blocked: getConsent stays null, so nothing loads */
  }
  if (choice === "denied") {
    (window as AdsWindow).gtag?.("consent", "update", ALL_DENIED);
    deleteGoogleCookies();
  } else {
    loadGoogleTag();
    (window as AdsWindow).gtag?.("consent", "update", ACCEPTED);
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function onConsentChange(fn: () => void): () => void {
  window.addEventListener(CONSENT_EVENT, fn);
  return () => window.removeEventListener(CONSENT_EVENT, fn);
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenCookieSettings(fn: () => void): () => void {
  window.addEventListener(OPEN_EVENT, fn);
  return () => window.removeEventListener(OPEN_EVENT, fn);
}

function deleteGoogleCookies() {
  const host = window.location.hostname.replace(/^www\./, "");
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]!.trim();
    if (!/^(_gcl|_ga|_gac)/.test(name)) continue;
    for (const domain of ["", `; domain=${host}`, `; domain=.${host}`]) {
      document.cookie = `${name}=; path=/; max-age=0${domain}`;
    }
  }
}

/** Adds the tag once per page load, and only when it is configured and accepted. */
export function loadGoogleTag() {
  const config = adsConfig();
  if (!config || getConsent() !== "granted" || document.getElementById(SCRIPT_ID)) return;

  const w = window as AdsWindow;
  const dataLayer = (w.dataLayer = w.dataLayer ?? []);
  w.gtag = function gtag() {
    // gtag.js only understands the `arguments` object here, not an array.
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  w.gtag("consent", "default", ALL_DENIED);
  w.gtag("consent", "update", ACCEPTED);
  w.gtag("js", new Date());
  w.gtag("config", config.id, { allow_enhanced_conversions: false });

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.id)}`;
  document.head.appendChild(script);
}

/** Sends a conversion if the visitor accepted cookies. */
export function trackConversion(conversion: Conversion) {
  const config = adsConfig();
  if (!config || getConsent() !== "granted") return;
  loadGoogleTag();
  (window as AdsWindow).gtag?.("event", "conversion", {
    send_to: `${config.id}/${config.labels[conversion]}`,
  });
}

/**
 * The ad click's ID, as a query string for the next page. Only needed while the cookie banner is
 * unanswered: Google's tag reads the ID from the address of the page where the visitor accepts.
 * It stays in the address, since nothing may be stored before that.
 */
export function adClickQuery(): string {
  if (!adsConfig() || getConsent() !== null) return "";
  const here = new URLSearchParams(window.location.search);
  const ids = ["gclid", "gbraid", "wbraid"].filter((name) => here.get(name));
  return ids.length ? `?${new URLSearchParams(ids.map((name) => [name, here.get(name)!]))}` : "";
}

const pendingKey = (conversion: Conversion) => `va-pending-${conversion}`;
const pendingInMemory = new Set<Conversion>();

/**
 * Leaves a one-use mark for the page that opens after a successful submit. While the cookie banner is
 * unanswered nothing may be stored, so the mark is kept in memory and does not survive a page reload.
 */
export function markConversionPending(conversion: Conversion) {
  if (!adsConfig()) return;
  const consent = getConsent();
  if (consent === null) pendingInMemory.add(conversion);
  if (consent !== "granted") return;
  try {
    window.sessionStorage.setItem(pendingKey(conversion), "1");
  } catch {
    /* storage blocked: the conversion is not counted */
  }
}

/** Removes the mark and says whether it was there. */
export function takePendingConversion(conversion: Conversion): boolean {
  const inMemory = pendingInMemory.delete(conversion);
  try {
    const stored = window.sessionStorage.getItem(pendingKey(conversion)) === "1";
    window.sessionStorage.removeItem(pendingKey(conversion));
    return inMemory || stored;
  } catch {
    return inMemory;
  }
}

/**
 * Sends the marked conversion, once. If the visitor has not answered the cookie banner yet,
 * waits for the answer while they stay on this page. Returns a cleanup function.
 */
export function sendPendingConversion(conversion: Conversion): () => void {
  if (!takePendingConversion(conversion)) return () => {};
  if (getConsent() !== null) {
    trackConversion(conversion);
    return () => {};
  }
  const stop = onConsentChange(() => {
    stop();
    trackConversion(conversion);
  });
  return stop;
}
