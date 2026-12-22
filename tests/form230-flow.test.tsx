import { conversions, dataLayer, googleScripts, reloadPage, resetBrowser } from "./dom";
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RouterContext } from "next/dist/shared/lib/router-context.shared-runtime";
import type { NextRouter } from "next/router";
import SignaturePad from "signature_pad";
import { CumPotAjutaForm } from "@/components/cum-pot-ajuta/CumPotAjutaForm";
import { setConsent } from "@/lib/ads";
import Form230ThanksPage from "@/pages/230/multumim";

// Invented person; the CNP only has a valid checksum.
const PERSON = {
  nume: "Popescu-Test",
  prenume: "Ion-Test",
  cnp: "1800101123450",
  localitate: "Localitate-Test",
  judet: "Judet-Test",
};
const SIGNATURE = "data:image/png;base64,U0VNTkFUVVJB";

const ctx = new Proxy({}, { get: () => () => undefined, set: () => true });
HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
SignaturePad.prototype.isEmpty = () => false;
SignaturePad.prototype.toDataURL = () => SIGNATURE;
URL.createObjectURL = () => "blob:http://localhost/test";
URL.revokeObjectURL = () => undefined;

let pushed: string[];
let logged: string[];
const realConsole = { ...console };

beforeEach(() => {
  resetBrowser();
  pushed = [];
  logged = [];
  for (const m of ["log", "info", "warn", "error"] as const) {
    console[m] = (...args: unknown[]) => void logged.push(args.map(String).join(" "));
  }
});
afterEach(() => {
  cleanup();
  Object.assign(console, realConsole);
});

function serverAnswers(submit: () => Response | Promise<Response>) {
  globalThis.fetch = (async (url: string) =>
    url === "/api/cum-pot-ajuta" ? submit() : Response.json({ duplicate: false })) as typeof fetch;
}

const saved = () => Response.json({ ok: true, saved: true, pdfBase64: btoa("%PDF-test") });

async function submitForm(variant: "embedded" | "standalone") {
  const router = { push: async (url: string) => pushed.push(url) } as unknown as NextRouter;
  render(
    <RouterContext.Provider value={router}>
      <CumPotAjutaForm variant={variant} />
    </RouterContext.Provider>
  );
  for (const [name, value] of Object.entries(PERSON)) {
    fireEvent.change(document.getElementById(name)!, { target: { value } });
  }
  fireEvent.click(document.getElementById("gdpr")!);
  await act(async () => {
    fireEvent.submit(document.querySelector("form")!);
  });
}

async function openThanksPage() {
  cleanup();
  await act(async () => void render(<Form230ThanksPage />));
}

for (const variant of ["embedded", "standalone"] as const) {
  test(`success (${variant}): redirect, PDF kept, one conversion, no personal data`, async () => {
    setConsent("granted");
    serverAnswers(saved);
    await submitForm(variant);
    assert.deepEqual(pushed, ["/230/multumim"]);
    assert.equal(conversions().length, 0, "no conversion before the thank-you page");

    await openThanksPage();
    assert.ok(screen.getByText("Mulțumim! Am primit Formularul 230."));
    assert.ok(screen.getByTitle("Formular 230"));
    assert.deepEqual(conversions(), [
      ["event", "conversion", { send_to: "AW-000TEST/label230" }],
    ]);

    const outside = JSON.stringify([dataLayer(), pushed, logged, { ...sessionStorage }, { ...localStorage }]);
    for (const value of [...Object.values(PERSON), SIGNATURE, btoa("%PDF-test")]) {
      assert.ok(!outside.includes(value), `${value} leaked`);
    }
  });
}

const failures: Record<string, () => Response | Promise<Response>> = {
  "500 from the server": () => Response.json({ ok: false, error: "save" }, { status: 500 }),
  "200 without confirmation that it was saved": () => Response.json({ ok: true, pdfBase64: "eA==" }),
  "an HTML error page": () => new Response("<h1>Error</h1>", { status: 502 }),
  "no connection": () => Promise.reject(new TypeError("Failed to fetch")),
};
for (const [name, answer] of Object.entries(failures)) {
  test(`error (${name}): stays on the form with a message, no conversion`, async () => {
    setConsent("granted");
    serverAnswers(answer);
    await submitForm("standalone");
    assert.deepEqual(pushed, []);
    assert.ok(document.querySelector(".form-submit-error")?.textContent);
    assert.equal((document.getElementById("nume") as HTMLInputElement).value, PERSON.nume);
    assert.equal((document.getElementById("save") as HTMLButtonElement).disabled, false);
    await openThanksPage();
    assert.equal(conversions().length, 0);
  });
}

test("refresh of the thank-you page sends nothing more", async () => {
  setConsent("granted");
  serverAnswers(saved);
  await submitForm("standalone");
  await openThanksPage();
  reloadPage();
  await openThanksPage();
  assert.equal(conversions().length, 0);
  assert.equal(screen.queryByTitle("Formular 230"), null);
});

test("direct visit sends nothing", async () => {
  setConsent("granted");
  await openThanksPage();
  assert.equal(conversions().length, 0);
});

test("refused cookies: thank-you page works, no tag, no conversion", async () => {
  setConsent("denied");
  serverAnswers(saved);
  await submitForm("standalone");
  await openThanksPage();
  assert.ok(screen.getByTitle("Formular 230"));
  assert.equal(googleScripts(), 0);
  assert.deepEqual(dataLayer(), []);
  // Accepting later must not send the old submit.
  setConsent("granted");
  assert.equal(conversions().length, 0);
});

test("no answer to the banner yet: waits, then sends once after Accept", async () => {
  serverAnswers(saved);
  await submitForm("standalone");
  await openThanksPage();
  assert.equal(googleScripts(), 0);
  act(() => setConsent("granted"));
  act(() => setConsent("granted"));
  assert.equal(conversions().length, 1);
});

test("no environment variables: the form still works, nothing loads", async () => {
  delete process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  serverAnswers(saved);
  await submitForm("standalone");
  assert.deepEqual(pushed, ["/230/multumim"]);
  await openThanksPage();
  await waitFor(() => assert.ok(screen.getByTitle("Formular 230")));
  assert.equal(googleScripts(), 0);
  assert.equal(sessionStorage.length, 0);
});
