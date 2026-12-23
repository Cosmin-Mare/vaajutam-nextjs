import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, test, type TestContext } from "node:test";
import UPNG from "@pdf-lib/upng";
import { DocumentReference, Query } from "firebase-admin/firestore";
import { JWT } from "google-auth-library";
import type { NextApiRequest, NextApiResponse } from "next";
import {
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  StandardFonts,
  decodePDFRawStream,
} from "pdf-lib";
import { FORM230_CAMPAIGN } from "@/lib/form230-config";
import submitHandler from "@/pages/api/cum-pot-ajuta";
import checkCnpHandler from "@/pages/api/form230/check-cnp";
import newsletterHandler from "@/pages/api/newsletter/index";
import { getServerSideProps as sitemap } from "@/pages/sitemap.xml";

type Box = [x: number, y: number, width: number, height: number];

/** What the signature pad sends from a phone: dark strokes on an opaque light grey, 3 pixels per point. */
function padPng(strokes: Box[], width = 1029, height = 720): string {
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < rgba.length; i += 4) rgba.set([248, 249, 250, 255], i);
  for (const [x0, y0, w, h] of strokes) {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) rgba.set([20, 20, 20, 255], (y * width + x) * 4);
    }
  }
  return `data:image/png;base64,${Buffer.from(UPNG.encode([rgba.buffer], width, height, 0)).toString("base64")}`;
}

// Two strokes that together cover 600×300 pixels, and an invented person.
const SIGNATURE = padPng([
  [200, 150, 9, 300],
  [200, 441, 600, 9],
]);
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
let writtenIds: string[] = [];
let added: Record<string, unknown>[] = [];
let failWrites = false;
let storedYears: number[] = [];
const logged: string[] = [];

// Nothing here may reach a real database.
DocumentReference.prototype.set = async function (this: DocumentReference, data: Record<string, unknown>) {
  if (failWrites) throw Object.assign(new Error(`rejected ${PERSON.nume} ${PERSON.cnp}`), { code: 7 });
  written.push(data);
  writtenIds.push(this.id);
} as never;
DocumentReference.prototype.update = async function (this: DocumentReference, data: Record<string, unknown>) {
  await new Promise((resolve) => setTimeout(resolve, 20));
  added.push({ form: this.id, ...data });
} as never;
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
after(() => {
  server.closeAllConnections(); // a request without an answer must not keep the run going
  server.close();
});

beforeEach(() => {
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON = SERVICE_ACCOUNT;
  written = [];
  writtenIds = [];
  added = [];
  failWrites = false;
  storedYears = [];
  logged.length = 0;
});

async function submit(changes: Record<string, string> = {}) {
  const fd = new FormData();
  const fields = { ...PERSON, an: "2", gdpr: "on", signature: SIGNATURE, source: "230", ...changes };
  for (const [k, v] of Object.entries(fields)) {
    fd.set(k, v);
  }
  const res = await fetch(`${base}/submit`, { method: "POST", body: fd });
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

const post = (path: string, body: unknown) =>
  fetch(base + path, { method: "POST", body: JSON.stringify(body), redirect: "manual" });

/** The first page of a generated PDF and its drawing instructions. */
async function readPage(pdfBase64: unknown) {
  const page = (await PDFDocument.load(Buffer.from(String(pdfBase64), "base64"))).getPage(0);
  const contents = page.node.normalizedEntries().Contents!;
  let ops = "";
  for (let i = 0; i < contents.size(); i++) {
    const stream = contents.lookup(i);
    const bytes =
      stream instanceof PDFRawStream
        ? decodePDFRawStream(stream).decode()
        : (stream as unknown as { getUnencodedContents(): Uint8Array }).getUnencodedContents();
    ops += Buffer.from(bytes).toString("latin1");
  }
  const images = page.node.Resources()!.lookup(PDFName.of("XObject"), PDFDict);
  return { ops, image: (name: string) => images.lookup(PDFName.of(name)) as PDFRawStream };
}

/** Where the signature was drawn, in points, and whether the form shows through behind it. */
async function drawnSignature(pdfBase64: unknown) {
  const { ops, image } = await readPage(pdfBase64);
  const m = ops.match(
    /1 0 0 1 ([\d.]+) ([\d.]+) cm\s+\S+ \S+ \S+ \S+ 0 0 cm\s+([\d.]+) 0 0 ([\d.]+) 0 0 cm\s+\S+ \S+ \S+ \S+ 0 0 cm\s+\/(Image-\d+) Do/
  );
  assert.ok(m, "no image on the page");
  const [x, y, width, height] = m.slice(1, 5).map(Number) as Box;
  const seeThrough = image(m[5]!).dict.has(PDFName.of("SMask"));
  return { x, y, width, height, seeThrough };
}

/** What our code wrote on the form, with the size of each text and the point where it ends. */
async function writtenTexts(pdfBase64: unknown) {
  const { ops } = await readPage(pdfBase64);
  const helvetica = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica);
  return [...ops.matchAll(/\/Helvetica-\d+ ([\d.]+) Tf[^<]*?1 0 0 1 ([\d.]+) [\d.]+ Tm\s*<([0-9A-F]+)> Tj/gi)].map((m) => {
    const text = Buffer.from(m[3]!, "hex").toString("latin1");
    const size = Number(m[1]);
    // Letter by letter, as the PDF shows them: measured whole, some pairs count as closer together.
    const width = [...text].reduce((sum, ch) => sum + helvetica.widthOfTextAtSize(ch, size), 0);
    return { text, size, to: Number(m[2]) + width };
  });
}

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
  const { ops, image } = await readPage(body.pdfBase64);
  const digits = [...ops.matchAll(/1 0 0 1 ([\d.]+) 727\.4 Tm\s*<(\w+)> Tj/g)]
    .sort((a, b) => Number(a[1]) - Number(b[1]))
    .map((m) => String.fromCharCode(parseInt(m[2]!, 16)))
    .join("");
  assert.equal(digits, "2026");
  const box = Buffer.from(decodePDFRawStream(image("Fm0")).decode()).toString("latin1");
  assert.ok(!box.includes("Tj"), "the template must leave the year empty");
});

test("the signature keeps its shape and sits on its box, between the lines of text", async () => {
  const { body } = await submit();
  const { x, y, width, height, seeThrough } = await drawnSignature(body.pdfBase64);
  // The strokes cover 600×300 pixels; the empty part of the pad must not count.
  assert.ok(Math.abs(width / height - 2) < 0.02, `drawn ${width} × ${height}`);
  // The box is at x 137.8–271.9, y 100.5–115.2. The nearest text is at y 93 and 128.
  assert.ok(Math.abs(x + width / 2 - 204.9) < 1 && Math.abs(y + height / 2 - 107.8) < 1, `centre off: ${x}, ${y}`);
  assert.ok(x >= 137.8 && x + width <= 271.9, "wider than the box");
  assert.ok(y >= 94 && y + height <= 127, "touches the text above or below");
  assert.ok(height >= 20, "too small to read when printed");
  assert.ok(seeThrough, "the pad's grey background covers the form");
});

test("a wide signature is limited by the width of the box, not squashed", async () => {
  const { body } = await submit({ signature: padPng([[15, 300, 1000, 9], [15, 300, 9, 100]]) });
  const { x, width, height } = await drawnSignature(body.pdfBase64);
  assert.ok(Math.abs(width / height - 10) < 0.1, `drawn ${width} × ${height}`);
  assert.ok(x >= 137.8 && x + width <= 271.9);
});

test("the signature is also saved exactly as it was drawn", async () => {
  await submit();
  assert.equal(written[0]!.signaturePng, SIGNATURE);
});

test("if the strokes cannot be cut out, the whole image is used and the form is not lost", async (t) => {
  t.mock.method(UPNG, "encode", () => {
    throw new Error("out of memory");
  });
  const { status, body } = await submit();
  assert.equal(status, 200);
  const { width, height } = await drawnSignature(body.pdfBase64);
  assert.ok(Math.abs(width / height - 1029 / 720) < 0.02, `drawn ${width} × ${height}`);
});

test("an empty signature is refused, not saved", async () => {
  const { status, body } = await submit({ signature: padPng([]) });
  assert.deepEqual([status, body.error, written.length], [400, "semnatura", 0]);
});

for (const [what, nume, onPdf] of [
  ["the Hungarian ő and ű", "Erdős-Fűzesi", "Erdos-Fuzesi"],
  ["the older ş and ţ", "\u015Etefan-Iona\u0163", "Stefan-Ionat"],
  ["letters that are more than an accent", "Łukasz-Đorđević-Yıldız", "Lukasz-Dordevic-Yildiz"],
  ["a hyphen from a word processor", "Popescu\u2011Test", "Popescu-Test"],
  ["accents typed separately", "Ștefănuț".normalize("NFD"), "Stefanut"],
  ["letters the PDF already had", "Müller-Kovács", "Müller-Kovács"],
] as const) {
  test(`a name with ${what} is accepted and written on the PDF`, async () => {
    const { status, body } = await submit({ nume });
    assert.equal(status, 200, String(body.error));
    assert.equal(written[0]!.nume, nume.normalize("NFC"));
    const texts = (await writtenTexts(body.pdfBase64)).map((t) => t.text);
    assert.ok(texts.includes(onPdf), texts.join(" | "));
  });
}

test("long values are written smaller instead of running into the next box", async () => {
  const { body } = await submit({
    nume: "Constantinescu-Georgescu-Popescu-Test",
    prenume: "Maria-Alexandra-Magdalena-Constantina-Elisabeta-Test",
    judet: "Municipiul Bucuresti",
    localitate: "Sat Manastirea, comuna Mica, judetul Cluj",
  });
  const texts = await writtenTexts(body.pdfBase64);
  // Right edge of each box on the form.
  for (const [start, edge] of [["Constantinescu", 254], ["Maria", 317], ["Municipiul", 317], ["Sat", 212]] as const) {
    const t = texts.find((v) => v.text.startsWith(start))!;
    assert.ok(t.to <= edge, `${t.text} ends at ${t.to.toFixed(1)}, the box at ${edge}`);
  }
});

test("a long name in capitals stays in its box", async () => {
  const { body } = await submit({ nume: "TAVY-LAVY-VATAVA-TATAVY-AVRAM-TEST" });
  const { to } = (await writtenTexts(body.pdfBase64)).find((v) => v.text.startsWith("TAVY"))!;
  assert.ok(to <= 254, `ends at ${to.toFixed(1)}, the box at 254`);
});

test("a short value keeps the normal size", async () => {
  const { body } = await submit();
  assert.equal((await writtenTexts(body.pdfBase64)).find((v) => v.text === PERSON.nume)?.size, 11);
});

test("a name without Latin letters is refused as a wrong field, not as a missing signature", async () => {
  const { status, body } = await submit({ nume: "Іванов" });
  assert.deepEqual([status, body.error, written.length], [400, "fields", 0]);
});

const DRIVE = { GOOGLE_CLIENT_EMAIL: "drive@test", GOOGLE_PRIVATE_KEY: "test", GOOGLE_DRIVE_FOLDER_ID: "folder-test" };

/** Google Drive is switched on, and accepts the copy. Nothing leaves the computer. */
function withDrive(t: TestContext) {
  Object.assign(process.env, DRIVE);
  t.after(() => Object.keys(DRIVE).forEach((name) => delete process.env[name]));
  return {
    login: t.mock.method(JWT.prototype, "authorize", async () => ({}) as never),
    request: t.mock.method(JWT.prototype, "request", async () => ({ data: { id: "copy-1" } }) as never),
  };
}

/** What the server gets on Vercel: work handed over here goes on after the answer. */
function onVercel(t: TestContext, get?: () => unknown) {
  const handedOver: Promise<unknown>[] = [];
  const context = Symbol.for("@vercel/request-context");
  const g = globalThis as Record<symbol, unknown>;
  g[context] = { get: get ?? (() => ({ waitUntil: (work: Promise<unknown>) => void handedOver.push(work) })) };
  t.after(() => void delete g[context]);
  return handedOver;
}

test("on Vercel nobody waits for the copy in Google Drive, and its number is added later", { timeout: 5000 }, async (t) => {
  const { login } = withDrive(t);
  let driveAnswers!: () => void;
  login.mock.mockImplementation(() => new Promise<never>((resolve) => (driveAnswers = () => resolve({} as never))));
  const handedOver = onVercel(t);
  const { status, body } = await submit();
  assert.deepEqual([status, body.saved, written.length, added.length], [200, true, 1, 0]);
  assert.ok(logged.join("\n").includes("[after-answer] the visitor does not wait"));
  driveAnswers();
  await Promise.all(handedOver);
  assert.deepEqual(added, [{ form: writtenIds[0], driveFileId: "copy-1" }]);
  assertNoPersonalDataLogged();
});

const refuse = () => {
  throw new Error("refused");
};
for (const [name, get] of Object.entries({
  "gives no access": refuse,
  "refuses the work": () => ({ waitUntil: refuse }),
})) {
  test(`if Vercel ${name}, the visitor still gets the answer and the copy is kept`, { timeout: 5000 }, async (t) => {
    withDrive(t);
    onVercel(t, get);
    const { status, body } = await submit();
    assert.deepEqual([status, body.saved, written.length], [200, true, 1]);
    assert.deepEqual(added, [{ form: writtenIds[0], driveFileId: "copy-1" }]);
    assertNoPersonalDataLogged();
  });
}

test("anywhere else the copy is finished before the answer, so that it is not lost", { timeout: 5000 }, async (t) => {
  withDrive(t).login.mock.mockImplementation(
    () => new Promise<never>((resolve) => setTimeout(resolve, 100, {} as never))
  );
  const { body } = await submit();
  assert.equal(body.saved, true);
  assert.deepEqual(added, [{ form: writtenIds[0], driveFileId: "copy-1" }]);
  assert.ok(logged.join("\n").includes("[after-answer] the visitor waits"));
});

test("the copy in Google Drive is the visitor's PDF, in the association's folder", async (t) => {
  const { request } = withDrive(t);
  const { body } = await submit();
  const sent = request.mock.calls[0]!.arguments[0] as unknown as {
    url: string;
    method: string;
    headers: Record<string, string>;
    data: Buffer;
  };
  assert.equal(sent.method, "POST");
  const url = new URL(sent.url);
  assert.equal(url.origin + url.pathname, "https://www.googleapis.com/upload/drive/v3/files");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    uploadType: "multipart",
    supportsAllDrives: "true",
    fields: "id",
  });
  const boundary = sent.headers["Content-Type"]!.match(/^multipart\/related; boundary=(\S+)$/)![1]!;
  const [start, about, pdf, end] = sent.data.toString("latin1").split(`--${boundary}`);
  assert.deepEqual([start, end], ["", "--"]);
  const [aboutType, aboutText] = about!.split("\r\n\r\n");
  assert.equal(aboutType, "\r\nContent-Type: application/json; charset=UTF-8");
  assert.deepEqual(JSON.parse(aboutText!), { name: "Popescu-Test_Ion-Test.pdf", parents: ["folder-test"] });
  const pdfStart = "\r\nContent-Type: application/pdf\r\n\r\n";
  assert.ok(pdf!.startsWith(pdfStart) && pdf!.endsWith("\r\n"));
  assert.ok(pdf!.slice(pdfStart.length, -2) === Buffer.from(String(body.pdfBase64), "base64").toString("latin1"));
});

test("if Google Drive refuses the copy, the form is saved and no personal data is logged", async (t) => {
  withDrive(t).request.mock.mockImplementation(async () => {
    throw new Error("The user does not have sufficient permissions for this file.");
  });
  const { status, body } = await submit();
  assert.deepEqual([status, body.saved, written.length, added.length], [200, true, 1, 0]);
  assert.ok(logged.join("\n").includes("sufficient permissions"), "the reason is not in the log");
  assertNoPersonalDataLogged();
});

test("if the database refuses the form, the copy in Google Drive is still made", async (t) => {
  const { request } = withDrive(t);
  const handedOver = onVercel(t);
  failWrites = true;
  const { status } = await submit();
  assert.deepEqual([status, handedOver.length], [500, 1]);
  await Promise.all(handedOver);
  assert.deepEqual([request.mock.callCount(), added.length], [1, 0]);
  assertNoPersonalDataLogged();
});

test("if only the number of the copy cannot be added, nothing else fails", { timeout: 5000 }, async (t) => {
  withDrive(t);
  const update = t.mock.method(DocumentReference.prototype, "update", async () => {
    throw Object.assign(new Error(`rejected ${PERSON.nume}`), { code: 4 });
  });
  const { status, body } = await submit();
  assert.deepEqual([status, body.saved, written.length, update.mock.callCount()], [200, true, 1, 1]);
  assert.ok(logged.join("\n").includes(writtenIds[0]!), "the log does not say which form");
  assertNoPersonalDataLogged();
});

test("the site does not load Google's whole library, which kept the visitor waiting", () => {
  const { dependencies } = JSON.parse(fs.readFileSync("package.json", "utf8")) as { dependencies: object };
  assert.ok(!("googleapis" in dependencies));
});

test("if Google Drive never answers, the form is still saved, without the copy", { timeout: 5000 }, async (t) => {
  Object.assign(process.env, DRIVE);
  t.after(() => Object.keys(DRIVE).forEach((name) => delete process.env[name]));
  const driveAsked = new Promise<void>((asked) => {
    t.mock.method(JWT.prototype, "authorize", () => {
      // Only from here on: the request itself needs a clock that runs.
      t.mock.timers.enable({ apis: ["setTimeout"] });
      asked();
      return new Promise(() => {});
    });
  });
  const sent = submit();
  await driveAsked;
  t.mock.timers.tick(10_000);
  t.mock.timers.reset();
  const { status, body } = await sent;
  assert.deepEqual([status, body.saved, written.length], [200, true, 1]);
  assertNoPersonalDataLogged();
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
