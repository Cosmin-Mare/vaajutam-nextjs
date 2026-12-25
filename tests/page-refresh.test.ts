/** What the site keeps, and for how long, when a page or the health check is refreshed. No network: Firestore is replaced. */
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, mock, test } from "node:test";
import { DocumentReference, Query } from "firebase-admin/firestore";
import type { GetServerSidePropsContext, GetStaticPropsContext, NextApiRequest, NextApiResponse } from "next";
import { MEDIA_WIDTHS, responsiveMedia } from "@/lib/media-variants";
import health from "@/pages/api/health/db";
import media from "@/pages/api/media/[...path]";
import * as despreNoi from "@/pages/despre-noi";
import * as home from "@/pages/index";
import * as noutate from "@/pages/noutate/[id]";
import * as noutati from "@/pages/noutati";
import * as parteneri from "@/pages/parteneri";
import * as proiect from "@/pages/proiect/[id]";
import * as proiecte from "@/pages/proiecte";
import * as sitemap from "@/pages/sitemap.xml";

process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({
  project_id: "local-test",
  client_email: "test@local-test.invalid",
  private_key: generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" }),
});

const firestore = (answer: () => Promise<unknown>) => {
  mock.method(Query.prototype, "get", answer as never);
  mock.method(DocumentReference.prototype, "get", answer as never);
};
const down = async () => {
  throw new Error("firestore is down");
};
const nothing = async () => ({ exists: false, empty: true, docs: [] });

/** Runs an API route and returns what it sent. */
async function call(handler: (req: NextApiRequest, res: NextApiResponse) => unknown, query: Record<string, unknown> = {}) {
  const headers: Record<string, string> = {};
  const sent = { status: 200, headers };
  const res = {
    setHeader: (k: string, v: string) => ((headers[k.toLowerCase()] = v), res),
    status: (n: number) => ((sent.status = n), res),
    redirect: (n: number, to: string) => ((sent.status = n), (headers.location = to), res),
    json: () => res,
    send: () => res,
    end: () => res,
  };
  await handler({ method: "GET", query, headers: {} } as unknown as NextApiRequest, res as unknown as NextApiResponse);
  return sent;
}

beforeEach(() => mock.method(console, "error", () => {}));
afterEach(() => mock.restoreAll());

const PAGES = { "/": home, "/noutati": noutati, "/proiecte": proiecte, "/despre-noi": despreNoi, "/parteneri": parteneri, "/noutate/1": noutate, "/proiect/1": proiect };
const context = { params: { id: "1" } } as GetStaticPropsContext;

// Next keeps the last good page only when getStaticProps throws. Anything returned replaces it.
for (const [path, page] of Object.entries(PAGES)) {
  test(`${path} is not replaced when Firestore fails`, async () => {
    firestore(down);
    await assert.rejects(async () => page.getStaticProps(context), /firestore is down/);
  });
}

test("a sitemap without its posts is not sent when Firestore fails", async () => {
  firestore(down);
  await assert.rejects(async () => sitemap.getServerSideProps({ res: {} } as GetServerSidePropsContext), /firestore is down/);
});

test("pages wait a week for a rebuild", async () => {
  firestore(nothing);
  for (const page of [home, noutati, proiecte, despreNoi, parteneri]) {
    assert.equal(((await page.getStaticProps(context)) as { revalidate?: number }).revalidate, 604_800);
  }
});

test("a missing post or project is looked up again after an hour", async () => {
  firestore(nothing);
  for (const page of [noutate, proiect]) {
    const result = (await page.getStaticProps(context)) as { notFound?: boolean; revalidate?: number };
    assert.equal(result.notFound, true);
    assert.equal(result.revalidate, 3600);
  }
});

test("only a healthy database answer is cached", async () => {
  firestore(async () => ({ empty: false, docs: [] }));
  const ok = await call(health);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers["cache-control"], "public, max-age=0, s-maxage=3600");
  firestore(nothing);
  assert.equal((await call(health)).headers["cache-control"], "no-store");
  firestore(down);
  const failed = await call(health);
  assert.equal(failed.status, 500);
  assert.equal(failed.headers["cache-control"], "no-store");
});

test("photos come in three sizes", () => {
  assert.deepEqual([...MEDIA_WIDTHS], [320, 640, 1280]);
  assert.equal(responsiveMedia("/api/media/a.jpg", 640).srcSet, "/api/media/a.jpg?w=320 320w, /api/media/a.jpg?w=640 640w, /api/media/a.jpg?w=1280 1280w");
});

test("the old photo sizes lead to the next size up, without loading the photo", async () => {
  const load = mock.method(globalThis, "fetch", down);
  for (const [from, to] of [["160", 320], ["480", 640], ["960", 1280]] as const) {
    const sent = await call(media, { path: ["posts", "1 a.jpg"], w: from });
    assert.equal(sent.status, 308);
    assert.match(sent.headers["cache-control"], /max-age=31536000/);
    assert.equal(sent.headers.location, `/api/media/posts/1%20a.jpg?w=${to}`);
  }
  assert.equal((await call(media, { path: ["a.jpg"], w: "500" })).status, 400);
  assert.equal(load.mock.callCount(), 0);
});
