/**
 * Where Next.js keeps finished pages on Firebase App Hosting: a Cloud Storage bucket.
 *
 * By default every server keeps them in its own memory. With servers that come and go, an edit in the CMS would refresh
 * one server only, and a new server would start again from the pages made at build time, so old text could come back.
 * Here all servers share one copy. next.config turns this on only when PAGE_CACHE_BUCKET is set.
 *
 * Objects: <build id>/<hash of the key> for pages and data, <build id>/tags for what revalidateTag/revalidatePath threw out.
 * The bucket deletes old objects by itself (lifecycle rule). If it cannot be reached, pages are simply made again.
 */
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const path = require("node:path");
const v8 = require("node:v8");

const BUCKET = process.env.PAGE_CACHE_BUCKET;
const HOST = process.env.STORAGE_EMULATOR_HOST || "https://storage.googleapis.com";
const TOKEN_URL = "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token";
const NEAR_MS = 5000; // how long a server trusts its own copy before it asks the bucket again
const NEAR_MAX = 60;
const TIMEOUT_MS = 4000;
const TAGS_HEADER = "x-next-cache-tags";

const near = new Map(); // key -> { at, entry }
let tags = { at: 0, map: {} };
let tagsLoading = null;
let token = null;
let build = null;

const building = () => process.env.NEXT_PHASE === "phase-production-build";
const warn = (what, e) => console.warn(`[page-cache] ${what}: ${e?.message ?? e}`);

const agents = { "http:": new http.Agent({ keepAlive: true }), "https:": new https.Agent({ keepAlive: true }) };

/** Not `fetch`: Next.js replaces that one, and a request made with it in here would count as part of the page. */
function ask(url, { method = "GET", headers = {}, body } = {}) {
  return new Promise((done, fail) => {
    const { protocol } = new URL(url);
    const req = (protocol === "http:" ? http : https).request(url, { method, headers: body ? { ...headers, "content-length": body.length } : headers, agent: agents[protocol] }, (res) => {
      const parts = [];
      res.on("data", (part) => parts.push(part)).on("error", fail).on("end", () => done({ status: res.statusCode, headers: res.headers, bytes: Buffer.concat(parts) }));
    });
    req.setTimeout(TIMEOUT_MS, () => req.destroy(new Error("no answer in time")));
    req.on("error", fail).end(body);
  });
}

async function auth() {
  if (process.env.STORAGE_EMULATOR_HOST) return {};
  if (!token || token.until < Date.now()) {
    const r = await ask(TOKEN_URL, { headers: { "Metadata-Flavor": "Google" } });
    if (r.status !== 200) throw new Error(`no access token (${r.status})`);
    const t = JSON.parse(r.bytes.toString("utf8"));
    token = { value: t.access_token, until: Date.now() + (t.expires_in - 120) * 1000 };
  }
  return { authorization: `Bearer ${token.value}` };
}

async function download(name) {
  const r = await ask(`${HOST}/storage/v1/b/${BUCKET}/o/${encodeURIComponent(name)}?alt=media`, { headers: await auth() });
  if (r.status === 404) return { bytes: null, generation: "0" };
  if (r.status !== 200) throw new Error(`read ${r.status}`);
  return { bytes: r.bytes, generation: r.headers["x-goog-generation"] ?? "0" };
}

async function upload(name, bytes, generation) {
  const only = generation === undefined ? "" : `&ifGenerationMatch=${generation}`;
  const r = await ask(`${HOST}/upload/storage/v1/b/${BUCKET}/o?uploadType=media&name=${encodeURIComponent(name)}${only}`, { method: "POST", headers: { ...(await auth()), "content-type": "application/octet-stream" }, body: bytes });
  return r.status;
}

async function readTags() {
  if (Date.now() - tags.at < NEAR_MS) return tags.map;
  tagsLoading ??= download(`${build}/tags`)
    .then(({ bytes }) => {
      const map = bytes ? JSON.parse(bytes.toString("utf8")) : {};
      for (const [tag, at] of Object.entries(tags.map)) if (!(map[tag] >= at)) map[tag] = at;
      tags = { at: Date.now(), map };
    })
    .finally(() => { tagsLoading = null; });
  await tagsLoading;
  return tags.map;
}

function remember(key, entry) {
  near.delete(key);
  near.set(key, { at: Date.now(), entry });
  if (near.size > NEAR_MAX) near.delete(near.keys().next().value);
}

const listOf = (x) => (typeof x === "string" ? x.split(",") : Array.isArray(x) ? x : []).filter(Boolean);

module.exports = class PageCache {
  constructor(options = {}) {
    if (build) return;
    try {
      build = readFileSync(path.join(options.serverDistDir ?? "", "..", "BUILD_ID"), "utf8").trim();
    } catch {
      build = "build";
    }
  }

  nameOf(key) {
    return `${build}/${createHash("sha256").update(key).digest("hex")}`;
  }

  async get(key, ctx = {}) {
    let entry;
    const own = near.get(key);
    if (own && (building() || Date.now() - own.at < NEAR_MS)) {
      entry = own.entry;
    } else {
      if (building()) return null;
      try {
        const { bytes } = await download(this.nameOf(key));
        entry = bytes && v8.deserialize(bytes);
      } catch (e) {
        warn("read", e);
        return null;
      }
      if (entry) remember(key, entry);
      else near.delete(key);
    }
    if (!entry) return null;

    // Data cached by fetch/unstable_cache is asked for together with the tags of the page around it.
    const all = [...entry.tags, ...listOf(ctx.tags), ...listOf(ctx.softTags)];
    if (all.length && !building()) {
      let gone;
      try {
        gone = await readTags();
      } catch (e) {
        // Better a page made again than one somebody has just thrown out.
        warn("tags", e);
        return null;
      }
      if (all.some((tag) => gone[tag] >= entry.lastModified)) return null;
    }
    return { lastModified: entry.lastModified, value: entry.value };
  }

  async set(key, value, ctx = {}) {
    const entry = { lastModified: Date.now(), value, tags: [...new Set([...listOf(ctx.tags), ...listOf(value?.tags), ...listOf(value?.headers?.[TAGS_HEADER])])] };
    remember(key, entry);
    if (building()) return;
    try {
      const status = await upload(this.nameOf(key), v8.serialize(entry));
      // 429: another server has just written the same page
      if (status >= 400 && status !== 429) throw new Error(`write ${status}`);
    } catch (e) {
      warn("write", e);
    }
  }

  async revalidateTag(list) {
    const now = Date.now();
    const wanted = listOf(list);
    if (!wanted.length || building()) return;
    for (const tag of wanted) tags.map[tag] = now;
    for (let i = 0; i < 6; i++) {
      const { bytes, generation } = await download(`${build}/tags`);
      const map = bytes ? JSON.parse(bytes.toString("utf8")) : {};
      for (const tag of wanted) map[tag] = Math.max(map[tag] ?? 0, now);
      const status = await upload(`${build}/tags`, Buffer.from(JSON.stringify(map)), generation);
      if (status < 300) return;
      // 412: another server wrote in between; 429: too many writes in one second
      if (status !== 412 && status !== 429) throw new Error(`[page-cache] tags ${status}`);
      await new Promise((go) => setTimeout(go, 250 * 2 ** i * (0.5 + Math.random())));
    }
    throw new Error("[page-cache] tags could not be written");
  }

  resetRequestCache() {}
};
