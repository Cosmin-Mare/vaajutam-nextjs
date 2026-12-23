import { conversions, dataLayer, googleScripts, reloadPage, resetBrowser } from "./dom";
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RouterContext } from "next/dist/shared/lib/router-context.shared-runtime";
import type { NextRouter } from "next/router";
import SignaturePad from "signature_pad";
import { CumPotAjutaForm } from "@/components/cum-pot-ajuta/CumPotAjutaForm";
import { setConsent, takePendingConversion } from "@/lib/ads";
import { FORM230_CAMPAIGN } from "@/lib/form230-config";
import Formular230Page from "@/pages/230";
import Form230PrivacyPage from "@/pages/230/confidentialitate";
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
let signed: boolean | "tap";
SignaturePad.prototype.toData = () => {
  if (!signed) return [];
  const end = signed === "tap" ? { x: 12, y: 11 } : { x: 130, y: 50 };
  return [{ points: [{ x: 10, y: 10 }, end] }] as never;
};
SignaturePad.prototype.toDataURL = () => SIGNATURE;
URL.createObjectURL = () => "blob:http://localhost/test";
URL.revokeObjectURL = () => undefined;

// jsdom cannot scroll, so keep the name of the element the page was sent to. Names, not elements:
// on a mismatch assert would print the whole page.
const nameOf = (el: Element | null) => el?.id || el?.className || "";
let scrolledTo: string;
HTMLElement.prototype.scrollIntoView = function () {
  scrolledTo = nameOf(this);
};
const focused = () => nameOf(document.activeElement);

let pushed: string[];
let prefetched: string[];
let canPrefetch: boolean;
let logged: string[];
const realConsole = { ...console };

beforeEach(() => {
  resetBrowser();
  takePendingConversion("form230_submit");
  window.history.replaceState(null, "", "/230");
  signed = true;
  scrolledTo = "";
  pushed = [];
  prefetched = [];
  canPrefetch = true;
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

function openForm(variant: "embedded" | "standalone" = "standalone") {
  const router = {
    push: async (url: string) => pushed.push(url),
    prefetch: async (url: string) => {
      prefetched.push(url);
      if (!canPrefetch) throw new Error("no connection");
    },
  } as unknown as NextRouter;
  render(
    <RouterContext.Provider value={router}>
      <CumPotAjutaForm variant={variant} />
    </RouterContext.Provider>
  );
}

const input = (id: string) => document.getElementById(id) as HTMLInputElement;

function fillIn(values: Partial<typeof PERSON> = {}) {
  for (const [name, value] of Object.entries({ ...PERSON, ...values })) {
    fireEvent.change(input(name), { target: { value } });
  }
  fireEvent.click(input("gdpr"));
}

const send = () => act(async () => void fireEvent.click(document.getElementById("save")!));

function touchPad() {
  const touch = { bubbles: true, pointerId: 1, isPrimary: true, buttons: 1, clientX: 5, clientY: 5 };
  act(() => {
    document.querySelector("canvas")!.dispatchEvent(new window.PointerEvent("pointerdown", touch));
  });
}

async function submitForm(variant: "embedded" | "standalone") {
  openForm(variant);
  fillIn();
  await send();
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
    assert.equal(screen.getAllByText("Mulțumim! Am primit Formularul 230.").length, 1);
    assert.equal(screen.getAllByTitle("Formular 230").length, 1);
    assert.deepEqual(conversions(), [
      ["event", "conversion", { send_to: "AW-000TEST/label230" }],
    ]);

    const outside = JSON.stringify([dataLayer(), pushed, logged, { ...sessionStorage }, { ...localStorage }]);
    for (const value of [...Object.values(PERSON), SIGNATURE, btoa("%PDF-test")]) {
      assert.ok(!outside.includes(value), `${value} leaked`);
    }
  });
}

test("while the form is being sent, the page shows that it is working", async () => {
  let answer!: (response: Response) => void;
  serverAnswers(() => new Promise((resolve) => (answer = resolve)));
  openForm();
  fillIn();
  const button = document.getElementById("save") as HTMLButtonElement;
  const spinners = () => button.querySelectorAll(".spinner-border").length;
  const status = () => screen.getByRole("status").textContent;
  assert.deepEqual([button.textContent, spinners(), status()], ["Generează și Trimite", 0, ""]);

  await send();
  assert.equal(button.disabled, true);
  assert.deepEqual(
    [button.textContent, spinners(), status()],
    ["Se trimite…", 1, "Durează câteva secunde. Nu închide pagina."]
  );

  await act(async () => answer(Response.json({ ok: false, error: "save" }, { status: 500 })));
  assert.deepEqual([button.textContent, spinners(), status()], ["Generează și Trimite", 0, ""]);
});

test("the thank-you page is fetched while the form is being sent, not before", async () => {
  serverAnswers(() => new Promise(() => {}));
  openForm();
  fillIn();
  assert.deepEqual(prefetched, []);
  await send();
  assert.deepEqual(prefetched, ["/230/multumim"]);
});

test("if the thank-you page cannot be fetched early, the form is sent all the same", async () => {
  canPrefetch = false;
  serverAnswers(saved);
  await submitForm("standalone");
  assert.deepEqual([prefetched, pushed], [["/230/multumim"], ["/230/multumim"]]);
});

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
    assert.ok(screen.getByRole("alert").textContent);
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
  assert.equal(screen.queryAllByTitle("Formular 230").length, 0);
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
  assert.equal(screen.getAllByTitle("Formular 230").length, 1);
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

test("sending the form before the cookie answer stores nothing on the device", async () => {
  serverAnswers(saved);
  await submitForm("standalone");
  assert.deepEqual(pushed, ["/230/multumim"]);
  assert.deepEqual([sessionStorage.length, localStorage.length, document.cookie], [0, 0, ""]);
});

test("no environment variables: the form still works, nothing loads", async () => {
  delete process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  serverAnswers(saved);
  await submitForm("standalone");
  assert.deepEqual(pushed, ["/230/multumim"]);
  await openThanksPage();
  await waitFor(() => assert.equal(screen.getAllByTitle("Formular 230").length, 1));
  assert.equal(googleScripts(), 0);
  assert.equal(sessionStorage.length, 0);
});

const AD_CLICK = "/230?utm_source=x&gclid=Test-Click_1&gbraid=Test-Click_2";
const storedAnywhere = () => JSON.stringify([{ ...sessionStorage }, { ...localStorage }, document.cookie]);

test("from an ad, banner not answered: the click ID goes to the thank-you page and is not stored", async () => {
  window.history.replaceState(null, "", AD_CLICK);
  serverAnswers(saved);
  await submitForm("standalone");
  assert.deepEqual(pushed, ["/230/multumim?gclid=Test-Click_1&gbraid=Test-Click_2"]);
  assert.ok(!storedAnywhere().includes("Test-Click"));
});

for (const choice of ["denied", "granted"] as const) {
  // Refused: Google must not get it. Accepted: Google's tag has already read it on the form's page.
  test(`from an ad, cookies ${choice}: the click ID is not carried along`, async () => {
    window.history.replaceState(null, "", AD_CLICK);
    setConsent(choice);
    serverAnswers(saved);
    await submitForm("standalone");
    assert.deepEqual(pushed, ["/230/multumim"]);
  });
}

const nothingSent = () => {
  assert.fail("the form was sent");
};

test("send with nothing filled in: goes to the first field and marks every problem", async () => {
  serverAnswers(nothingSent);
  signed = false;
  openForm();
  await send();
  assert.deepEqual([scrolledTo, focused()], ["nume", "nume"]);
  assert.equal(document.querySelectorAll("form.was-validated").length, 1);
  assert.equal(screen.getAllByText("Semnătura este obligatorie.").length, 1);
  assert.equal(screen.getAllByText("Acest acord este obligatoriu pentru trimiterea formularului.").length, 1);
});

for (const [what, id, value] of [
  ["no surname", "nume", ""],
  ["no first name", "prenume", ""],
  ["a CNP that is too short", "cnp", "18001"],
  ["a CNP with a wrong digit", "cnp", "1800101123451"],
  ["no town", "localitate", ""],
  ["no county", "judet", ""],
  ["only a space as the county", "judet", " "],
  ["only a dash as the town", "localitate", "-"],
  ["a surname in Cyrillic", "nume", "Іванов"],
] as const) {
  test(`send with ${what}: goes to that field and marks it`, async () => {
    serverAnswers(nothingSent);
    openForm();
    fillIn({ [id]: value });
    await send();
    assert.deepEqual([scrolledTo, focused()], [id, id]);
    assert.ok(input(id).matches(".is-invalid, .was-validated :invalid"));
  });
}

test("send without a signature: goes to the signature", async () => {
  serverAnswers(nothingSent);
  signed = false;
  openForm();
  fillIn();
  await send();
  assert.match(scrolledTo, /signature-wrap/);
  assert.match(focused(), /signature-wrap-invalid/);
});

test("a tap on the pad is not a signature", async () => {
  serverAnswers(nothingSent);
  signed = "tap";
  openForm();
  fillIn();
  await send();
  assert.match(scrolledTo, /signature-wrap/);
});

test("the server refuses the signature: the pad is emptied and marked", async () => {
  serverAnswers(() => Response.json({ ok: false, error: "semnatura" }, { status: 400 }));
  openForm();
  fillIn();
  touchPad();
  await send();
  assert.equal(screen.getAllByText("Semnează aici").length, 1);
  assert.equal(screen.getAllByText("Semnătura este obligatorie.").length, 1);
});

test("send without the agreement: goes to it", async () => {
  serverAnswers(nothingSent);
  openForm();
  fillIn();
  fireEvent.click(input("gdpr"));
  await send();
  assert.deepEqual([scrolledTo, focused()], ["gdpr", "gdpr"]);
});

test("the messages go away as soon as the visitor signs and ticks the box", async () => {
  serverAnswers(nothingSent);
  signed = false;
  openForm();
  await send();
  const messages = () =>
    ["Semnătura este obligatorie.", "Acest acord este obligatoriu pentru trimiterea formularului."].filter(
      (text) => screen.queryByText(text)
    );
  assert.equal(messages().length, 2);
  fireEvent.click(input("gdpr"));
  assert.deepEqual(messages(), ["Semnătura este obligatorie."]);
  signed = true;
  touchPad();
  assert.deepEqual(messages(), []);
});

test("a CNP that already has a form: send goes back to it", async () => {
  globalThis.fetch = (async (url: string) =>
    url === "/api/cum-pot-ajuta" ? nothingSent() : Response.json({ duplicate: true })) as typeof fetch;
  openForm();
  fillIn();
  await act(async () => void fireEvent.blur(input("cnp")));
  await send();
  assert.equal(scrolledTo, "cnp");
});

test("after the missing field is filled in, send works", async () => {
  serverAnswers(saved);
  openForm();
  fillIn({ judet: "" });
  await send();
  assert.deepEqual(pushed, []);
  fireEvent.change(input("judet"), { target: { value: PERSON.judet } });
  await send();
  assert.deepEqual(pushed, ["/230/multumim"]);
});

const pageSays = (text: string) =>
  assert.ok(document.body.textContent!.includes(text), `missing on the page: ${text}`);

for (const variant of ["embedded", "standalone"] as const) {
  test(`the form says who can sign (${variant})`, () => {
    openForm(variant);
    pageSays(
      `Poți semna dacă ai avut salariu în ${FORM230_CAMPAIGN.incomeYear}. Din pensie nu se mai poate redirecționa.`
    );
  });
}

test("/230 says who we are and links to the projects and the team", () => {
  render(
    <RouterContext.Provider value={{} as NextRouter}>
      <Formular230Page />
    </RouterContext.Provider>
  );
  pageSays("Suntem voluntari din Dej, județul Cluj, și ajutăm din 2020. Vezi proiectele și echipa.");
  const href = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
  assert.equal(href("proiectele"), "/proiecte");
  assert.equal(href("echipa"), "/despre-noi");
});

test("the privacy notice opens in a new tab, so what was filled in is kept", () => {
  openForm();
  const notice = screen.getByRole("link", { name: "Informare privind datele personale" });
  assert.equal(notice.getAttribute("target"), "_blank");
});

test("the privacy notice has no way back that leads to an empty form", () => {
  render(<Form230PrivacyPage />);
  assert.equal(document.querySelectorAll('a[href="/230"]').length, 0);
});

test("the thank-you page says that ANAF will write and needs no answer", async () => {
  await openThanksPage();
  pageSays("ANAF îți va trimite o scrisoare de confirmare. Dacă datele sunt corecte, nu trebuie să răspunzi.");
});
