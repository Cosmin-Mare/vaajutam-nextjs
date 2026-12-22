import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, test } from "node:test";
import { DocumentReference, Query } from "firebase-admin/firestore";
import type { NextApiRequest, NextApiResponse } from "next";
import { PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { FORM230_CAMPAIGN } from "@/lib/form230-config";
import submitHandler from "@/pages/api/cum-pot-ajuta";
import checkCnpHandler from "@/pages/api/form230/check-cnp";
import newsletterHandler from "@/pages/api/newsletter";
import { getServerSideProps as sitemap } from "@/pages/sitemap.xml";

// 1×1 PNG and an invented person.
const SIGNATURE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const PERSON = {
  nume: "Popescu-Test",
  prenume: "Ion-Test",
  cnp: "1800101123450",
  localitate: "Localitate-Test",
  judet: "Judet-Test",
};

const SERVICE_ACCOUNT = JSON.stringify({
  project_id: "local-test",
  client_email: "test@local-test.invalid",
  private_key: generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({
    type: "pkcs8",
    format: "pem",
  }),
});

let written: Record<string, unknown>[] = [];
let failWrites = false;
let storedYears: number[] = [];
const logged: string[] = [];

// Nothing here may reach a real database.
DocumentReference.prototype.set = (async (data: Record<string, unknown>) => {
  if (failWrites) throw Object.assign(new Error(`rejected ${PERSON.nume} ${PERSON.cnp}`), { code: 7 });
  written.push(data);
}) as never;
Query.prototype.get = (async () => ({
  docs: storedYears.map((taxYear) => ({ data: () => ({ taxYear }) })),
})) as never;

let server: http.Server;
let base: string;

before(async () => {
  for (const m of ["log", "info", "warn", "error"] as const) {
    console[m] = (...args: unknown[]) => void logged.push(args.map((a) => (a instanceof Error ? a.stack : JSON.stringify(a))).join(" "));
  }
  server = http.createServer(async (req, res) => {
    const r = res as unknown as NextApiResponse;
    r.status = (code) => ((res.statusCode = code), r);
    r.json = (body) => void res.end(JSON.stringify(body));
    r.redirect = ((code: number, url: string) => {
      res.writeHead(code, { Location: url }).end();
      return r;
    }) as never;
    const q = req as unknown as NextApiRequest;
    if (req.url === "/submit") return submitHandler(q, r);
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    q.body = JSON.parse(Buffer.concat(chunks).toString());
    return req.url === "/newsletter" ? newsletterHandler(q, r) : checkCnpHandler(q, r);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

beforeEach(() => {
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON = SERVICE_ACCOUNT;
  written = [];
  failWrites = false;
  storedYears = [];
  logged.length = 0;
});

async function submit() {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ ...PERSON, an: "2", gdpr: "on", signature: SIGNATURE, source: "230" })) {
    fd.set(k, v);
  }
  const res = await fetch(`${base}/submit`, { method: "POST", body: fd });
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

const post = (path: string, body: unknown) =>
  fetch(base + path, { method: "POST", body: JSON.stringify(body), redirect: "manual" });

function assertNoPersonalDataLogged() {
  for (const value of Object.values(PERSON)) {
    assert.ok(!logged.join("\n").includes(value), `${value} was logged`);
  }
}

test("campaign 2027: income 2026, legal deadline 25 May, internal 20 May", () => {
  assert.deepEqual(FORM230_CAMPAIGN, {
    campaignYear: 2027,
    incomeYear: 2026,
    legalDeadline: "2027-05-25",
    internalDeadline: "2027-05-20",
  });
});

test("a saved form carries the campaign years and is confirmed", async () => {
  const { status, body } = await submit();
  assert.equal(status, 200);
  assert.equal(body.saved, true);
  assert.equal(written.length, 1);
  assert.equal(written[0]!.taxYear, 2026);
  assert.equal(written[0]!.campaignYear, 2027);
  assert.equal(written[0]!.pdfBase64, body.pdfBase64);
  assertNoPersonalDataLogged();
});

test("the PDF shows 2026 in the year boxes and no leftover 2025", async () => {
  const { body } = await submit();
  const doc = await PDFDocument.load(Buffer.from(String(body.pdfBase64), "base64"));
  const contents = doc.getPage(0).node.normalizedEntries().Contents!;
  let ops = "";
  for (let i = 0; i < contents.size(); i++) {
    const stream = contents.lookup(i);
    if (stream instanceof PDFRawStream) ops += Buffer.from(decodePDFRawStream(stream).decode()).toString("latin1");
    else ops += Buffer.from((stream as unknown as { getUnencodedContents(): Uint8Array }).getUnencodedContents()).toString("latin1");
  }
  const digits = [...ops.matchAll(/1 0 0 1 ([\d.]+) 727\.4 Tm\s*<(\w+)> Tj/g)]
    .sort((a, b) => Number(a[1]) - Number(b[1]))
    .map((m) => String.fromCharCode(parseInt(m[2]!, 16)))
    .join("");
  assert.equal(digits, "2026");
  const year = doc.getPage(0).node.Resources()!.lookup(PDFName.of("XObject")) as unknown as {
    lookup(n: PDFName): PDFRawStream;
  };
  const box = Buffer.from(decodePDFRawStream(year.lookup(PDFName.of("Fm0"))).decode()).toString("latin1");
  assert.ok(!box.includes("Tj"), "the template must leave the year empty");
});

test("a failed save is an error, not a success, and logs no personal data", async () => {
  failWrites = true;
  const { status, body } = await submit();
  assert.equal(status, 500);
  assert.equal(body.saved, undefined);
  assert.equal(body.pdfBase64, undefined);
  assertNoPersonalDataLogged();
});

test("without a database the form is never reported as received", async () => {
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const { status, body } = await submit();
  assert.equal(status, 503);
  assert.equal(body.saved, undefined);
});

test("a form sent for 2025 does not block one for 2026", async () => {
  storedYears = [2025];
  const first = await (await post("/check", { cnp: PERSON.cnp })).json();
  assert.deepEqual(first, { ok: true, duplicate: false, taxYear: 2026 });
  storedYears = [2025, 2026];
  assert.equal((await (await post("/check", { cnp: PERSON.cnp })).json()).duplicate, true);
});

test("newsletter: subscribed=1 only when the address was saved", async () => {
  const send = async (email: string) =>
    (await post("/newsletter", { email, return_to: "/" })).headers.get("location");
  assert.equal(await send(""), "/?subscribed=0");
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  assert.equal(await send("ion@example.com"), "/?subscribed=0");
  assert.ok(!logged.join("\n").includes("example.com"));
});

test("the thank-you page is not in the sitemap", async () => {
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  let xml = "";
  const res = { setHeader() {}, write: (s: string) => (xml += s), end() {} };
  await sitemap({ res } as never);
  assert.ok(xml.includes("/230</loc>"));
  assert.ok(!xml.includes("multumim"));
});

test("no text promises a flat 3,5%", () => {
  const src = execFileSync("grep", ["-rhE", "3[,.]5 ?%", "src", "--include=*.tsx"], { encoding: "utf8" });
  for (const line of src.trim().split("\n")) assert.match(line, /până la 3,5%/);
  assert.ok(fs.existsSync("assets/Formular_donatie.pdf"));
});
