import { JSDOM } from "jsdom";

/** Fake Google Ads settings: never use the real ones here, they would count test conversions. */
export const ADS_ENV = {
  NEXT_PUBLIC_GOOGLE_ADS_ID: "AW-000TEST",
  NEXT_PUBLIC_ADS_LABEL_230: "label230",
  NEXT_PUBLIC_ADS_LABEL_CONTACT: "labelContact",
  NEXT_PUBLIC_ADS_LABEL_NEWSLETTER: "labelNewsletter",
};

const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
  url: "http://localhost/230",
  pretendToBeVisual: true,
});

class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const g = globalThis as unknown as Record<string, unknown>;
for (const key of [
  "window", "document", "HTMLElement", "HTMLInputElement", "HTMLCanvasElement", "Node", "Event",
  "FormData", "localStorage", "sessionStorage", "MutationObserver", "SVGElement",
]) {
  g[key] = (dom.window as unknown as Record<string, unknown>)[key];
}
g.ResizeObserver = NoopObserver;
g.IntersectionObserver = NoopObserver;
g.IS_REACT_ACT_ENVIRONMENT = true;
(dom.window as unknown as Record<string, unknown>).IntersectionObserver = NoopObserver;

/** A new page load: the tag and the in-memory state are gone, browser storage is kept. */
export function reloadPage() {
  const w = dom.window as unknown as { gtag?: unknown; dataLayer?: unknown };
  delete w.gtag;
  delete w.dataLayer;
  document.head.innerHTML = "";
}

export function resetBrowser() {
  reloadPage();
  localStorage.clear();
  sessionStorage.clear();
  Object.assign(process.env, ADS_ENV);
}

/** Everything handed to Google's tag, as plain arrays. */
export function dataLayer(): unknown[][] {
  const layer = (window as unknown as { dataLayer?: IArguments[] }).dataLayer ?? [];
  return layer.map((entry) => Array.from(entry));
}

export const conversions = () => dataLayer().filter((e) => e[0] === "event");
export const googleScripts = () => document.querySelectorAll('script[src*="google"]').length;
