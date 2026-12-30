/** Runs against the Firestore emulator; skipped when it is not running. See README. */
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { beforeEach, test } from "node:test";
import { getFirestore } from "firebase-admin/firestore";
import type { NextApiRequest, NextApiResponse } from "next";
import { getAdminApp } from "@/lib/firebase-admin";
import { normalizeEmail, signupRefusal, subscribe, subscriberId, unsubscribe } from "@/lib/newsletter";
import signup from "@/pages/api/newsletter";
import handler from "@/pages/api/newsletter/unsubscribe";

const skip = !process.env.FIRESTORE_EMULATOR_HOST;
process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({
  project_id: "local-test",
  client_email: "test@local-test.invalid",
  private_key: generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" }),
});
process.env.FIRESTORE_NEWSLETTER_COLLECTION = "newsletter_test_site";

const EMAIL = "ion@example.com";
const col = () => getFirestore(getAdminApp()).collection("newsletter_test_site");
const saved = async () => (await col().doc(subscriberId(EMAIL)).get()).data()!;

beforeEach(async () => {
  if (skip) return;
  for (const d of (await col().get()).docs) await d.ref.delete();
});

test("addresses are checked and compared in lower case", () => {
  assert.equal(normalizeEmail("  Ion.Pop+x@Example.COM "), "ion.pop+x@example.com");
  for (const bad of ["", "ion", "ion@", "ion@dej", "a b@x.ro", "a@x.ro, b@x.ro", "<a@x.ro>", "a@x.ro\nBcc: b@x.ro", null, ["a@x.ro"]]) {
    assert.equal(normalizeEmail(bad), null, String(bad));
  }
});

const PERSON = { email: EMAIL, website: "", elapsed: "8000" };

test("bots are told apart from people", () => {
  assert.equal(signupRefusal(PERSON), null);
  assert.equal(signupRefusal({ ...PERSON, website: "https://spam.example" }), "trap");
  assert.equal(signupRefusal({ email: EMAIL }), "speed", "sent without opening the page");
  assert.equal(signupRefusal({ ...PERSON, elapsed: "" }), "speed");
  assert.equal(signupRefusal({ ...PERSON, elapsed: "300" }), "speed");
  assert.equal(signupRefusal({ ...PERSON, elapsed: "abc" }), "speed");
});

test("Gmail addresses full of dots are refused, ordinary ones are not", () => {
  const refusal = (email: string) => signupRefusal({ ...PERSON, email });
  for (const bot of ["a.bc.d.e.f39@gmail.com", " A.B.C.D.efgh.1@GMAIL.com", "a.b.c.d.e@googlemail.com"]) {
    assert.equal(refusal(bot), "dots", bot);
  }
  for (const person of ["ion.pop@gmail.com", "ana.maria.pop.92@gmail.com", "a.b.c.d.e@firma.ro"]) {
    assert.equal(refusal(person), null, person);
  }
});

test("the form saves a person and refuses a bot", { skip }, async () => {
  const send = async (body: object) => {
    let to = "";
    const res = { redirect: (_: number, url: string) => void (to = url) };
    await signup({ method: "POST", body: { return_to: "/", ...body } } as unknown as NextApiRequest, res as unknown as NextApiResponse);
    return to;
  };
  assert.equal(await send({ email: EMAIL }), "/?subscribed=0");
  assert.equal((await col().get()).size, 0);
  assert.equal(await send(PERSON), "/?subscribed=1");
  assert.equal((await saved()).status, "active");
});

test("the same address is saved once", { skip }, async () => {
  await Promise.all([subscribe(EMAIL), subscribe(EMAIL), subscribe(EMAIL)]);
  assert.equal((await col().get()).size, 1);
  const { token } = await saved();
  await subscribe(EMAIL);
  assert.equal((await saved()).token, token);
});

test("unsubscribing needs the token; subscribing again works", { skip }, async () => {
  await subscribe(EMAIL);
  const id = subscriberId(EMAIL);
  const { token } = await saved();
  assert.equal(await unsubscribe(id, "0".repeat(48)), false);
  assert.equal(await unsubscribe(id, undefined), false);
  assert.equal((await saved()).status, "active");
  assert.equal(await unsubscribe(id, token), true);
  assert.equal(await unsubscribe(id, token), true);
  assert.equal((await saved()).status, "unsubscribed");
  await subscribe(EMAIL);
  assert.equal((await saved()).status, "active");
});

test("someone the admin unsubscribed gets a token when they come back", { skip }, async () => {
  await col().doc(subscriberId(EMAIL)).set({ email: EMAIL, status: "unsubscribed" });
  await subscribe(EMAIL);
  const { status, token } = await saved();
  assert.equal(status, "active");
  assert.match(token, /^[0-9a-f]{48}$/);
});

test("someone added by hand who signs up on the site is recorded as doing so, once", { skip }, async () => {
  const token = "a".repeat(48);
  await col().doc(subscriberId(EMAIL)).set({ email: EMAIL, name: "Ion", status: "active", source: "admin", consentNote: "fișă", token });
  await subscribe(EMAIL);
  const first = await saved();
  assert.deepEqual([first.source, first.status, first.name, first.token], ["website", "active", "Ion", token]);
  assert.ok(first.consentVersion && first.consentAt);
  await subscribe(EMAIL);
  assert.equal((await saved()).consentAt.toMillis(), first.consentAt.toMillis());
  assert.equal(await unsubscribe(subscriberId(EMAIL), token), true);
});

test("opening the link changes nothing; the button does", { skip }, async () => {
  await subscribe(EMAIL);
  const { token } = await saved();
  const call = async (method: string) => {
    let status = 0;
    const res = { setHeader() {}, status: (c: number) => ((status = c), res), send() {}, end() {} };
    await handler({ method, query: { id: subscriberId(EMAIL), t: token } } as unknown as NextApiRequest, res as unknown as NextApiResponse);
    return status;
  };
  assert.equal(await call("GET"), 200);
  assert.equal((await saved()).status, "active");
  assert.equal(await call("POST"), 200);
  assert.equal((await saved()).status, "unsubscribed");
});
