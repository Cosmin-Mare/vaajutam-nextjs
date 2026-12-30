import { conversions, dataLayer, reloadPage, resetBrowser } from "./dom";
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { RouterContext } from "next/dist/shared/lib/router-context.shared-runtime";
import type { NextRouter } from "next/router";
import { ContactForm } from "@/components/contact/ContactForm";
import { NewsletterSubscribeBlock } from "@/components/noutati/NewsletterSubscribeBlock";
import { setConsent } from "@/lib/ads";

beforeEach(() => {
  resetBrowser();
  process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY = "test-key";
  setConsent("granted");
});
afterEach(cleanup);

async function sendMessage(ok: boolean) {
  globalThis.fetch = (async () =>
    Response.json({ success: ok }, { status: ok ? 200 : 500 })) as typeof fetch;
  render(<ContactForm />);
  const values = { name: "Ion-Test", email: "ion@example.com", message: "Mesaj-Test" };
  for (const [name, value] of Object.entries(values)) {
    fireEvent.change(document.querySelector(`[name="${name}"]`)!, { target: { value } });
  }
  await act(async () => {
    fireEvent.submit(document.querySelector("form")!);
  });
}

test("contact: one conversion after success, without what was typed", async () => {
  await sendMessage(true);
  assert.deepEqual(conversions(), [
    ["event", "conversion", { send_to: "AW-000TEST/labelContact" }],
  ]);
  assert.ok(!/Ion-Test|example\.com|Mesaj-Test/.test(JSON.stringify(dataLayer())));
});

test("contact: no conversion when sending fails", async () => {
  await sendMessage(false);
  assert.equal(screen.getAllByRole("alert").length, 1);
  assert.equal(conversions().length, 0);
});

function openNewsletter(query: Record<string, string>) {
  cleanup();
  reloadPage();
  render(
    <RouterContext.Provider value={{ isReady: true, query } as unknown as NextRouter}>
      <NewsletterSubscribeBlock />
    </RouterContext.Provider>
  );
}

test("newsletter: one conversion after success, none on refresh", () => {
  openNewsletter({});
  fireEvent.submit(document.querySelector("form")!);
  openNewsletter({ subscribed: "1" });
  assert.deepEqual(conversions(), [
    ["event", "conversion", { send_to: "AW-000TEST/labelNewsletter" }],
  ]);
  openNewsletter({ subscribed: "1" });
  assert.equal(conversions().length, 0);
});

test("newsletter: a failed save shows an error and is never counted later", () => {
  openNewsletter({});
  fireEvent.submit(document.querySelector("form")!);
  openNewsletter({ subscribed: "0" });
  assert.equal(screen.getAllByRole("alert").length, 1);
  openNewsletter({ subscribed: "1" });
  assert.equal(conversions().length, 0);
});

test("newsletter: the form says how long it was open and hides its trap from people", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  openNewsletter({});
  const value = (name: string) => document.querySelector<HTMLInputElement>(`[name="${name}"]`)?.value;
  assert.equal(value("elapsed"), "");
  t.mock.timers.tick(5000);
  fireEvent.submit(document.querySelector("form")!);
  assert.equal(value("elapsed"), "5000");
  assert.equal(value("website"), "");
  assert.equal(screen.getAllByRole("textbox").length, 1);
  assert.equal(document.querySelector<HTMLInputElement>('[name="website"]')?.tabIndex, -1);
});
