import { ADS_ENV, conversions, dataLayer, googleScripts, reloadPage, resetBrowser } from "./dom";
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CookieBanner, CookieSettingsLink } from "@/components/site/CookieBanner";
import { getConsent, setConsent, trackConversion } from "@/lib/ads";

beforeEach(resetBrowser);
afterEach(cleanup);

const page = (
  <>
    <CookieSettingsLink />
    <CookieBanner />
  </>
);

for (const name of Object.keys(ADS_ENV)) {
  test(`without ${name}: no banner, no footer link, no tag`, () => {
    delete process.env[name];
    localStorage.setItem("va-cookie-consent", "granted");
    const { container } = render(page);
    trackConversion("contact");
    assert.equal(container.innerHTML, "");
    assert.equal(googleScripts(), 0);
    assert.deepEqual(dataLayer(), []);
  });
}

test("before a choice: banner shown, nothing loaded", () => {
  render(page);
  assert.equal(screen.getAllByText("Accept").length, 1);
  assert.equal(screen.getByText("Accept").className, screen.getByText("Refuz").className);
  trackConversion("contact");
  assert.equal(googleScripts(), 0);
  assert.deepEqual(dataLayer(), []);
});

test("Refuz: nothing loads, now or on the next page", () => {
  render(page);
  fireEvent.click(screen.getByText("Refuz"));
  cleanup();
  reloadPage();
  render(page);
  assert.equal(screen.queryAllByText("Refuz").length, 0);
  trackConversion("newsletter");
  assert.equal(googleScripts(), 0);
  assert.deepEqual(dataLayer(), []);
});

test("Accept: consent defaults come first, personalised ads stay off, no user data", () => {
  render(page);
  fireEvent.click(screen.getByText("Accept"));
  assert.equal(googleScripts(), 1);
  const [first, second] = dataLayer();
  assert.deepEqual(first, [
    "consent",
    "default",
    {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    },
  ]);
  assert.deepEqual(second!.slice(0, 2), ["consent", "update"]);
  for (const entry of dataLayer().filter((e) => e[0] === "consent")) {
    assert.equal((entry[2] as Record<string, string>).ad_personalization, "denied");
  }
  assert.deepEqual(
    dataLayer().find((e) => e[0] === "config"),
    ["config", "AW-000TEST", { allow_enhanced_conversions: false }]
  );
  assert.ok(!JSON.stringify(dataLayer()).includes("user_data\":{"));
});

test("the footer link reopens the banner and the choice can be withdrawn", () => {
  setConsent("granted");
  document.cookie = "_gcl_au=test; path=/";
  render(page);
  assert.equal(screen.queryAllByText("Refuz").length, 0);
  fireEvent.click(screen.getByText("Setări cookie-uri"));
  fireEvent.click(screen.getByText("Refuz"));
  assert.equal(getConsent(), "denied");
  assert.ok(!document.cookie.includes("_gcl_au"));
  trackConversion("contact");
  assert.equal(conversions().length, 0);
});
