import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import { fileURLToPath } from "node:url";

const FILE = fileURLToPath(new URL("../cache-handler.cjs", import.meta.url));
const bucket = new Map(); let gen = 0, down = false;
const server = http.createServer(async (req, res) => {
  const parts = []; for await (const p of req) parts.push(p);
  if (down) { res.writeHead(503); return res.end(); }
  const u = new URL(req.url, "http://x");
  if (req.method === "POST") {
    const name = u.searchParams.get("name"), want = u.searchParams.get("ifGenerationMatch");
    if (want !== null && want !== String(bucket.get(name)?.gen ?? 0)) { res.writeHead(412); return res.end(); }
    bucket.set(name, { gen: ++gen, bytes: Buffer.concat(parts) }); res.writeHead(200); return res.end("{}");
  }
  const it = bucket.get(decodeURIComponent(u.pathname.split("/o/")[1]));
  if (!it) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "x-goog-generation": String(it.gen) }); res.end(it.bytes);
});
await new Promise((go) => server.listen(0, "127.0.0.1", go));
const dist = mkdtempSync(path.join(tmpdir(), "pc-")); mkdirSync(path.join(dist, "server")); writeFileSync(path.join(dist, "BUILD_ID"), "b1");
const kids = [];
/* every machine is a process of its own, as on Cloud Run */
function machine() {
  const kid = spawn(process.execPath, ["-e", `const H=require(${JSON.stringify(FILE)}),h=new H({serverDistDir:${JSON.stringify(path.join(dist, "server"))}});let skew=0;const now=Date.now;Date.now=()=>now()+skew;
    process.on('message',async([id,what,...a])=>{try{if(what==='later'){skew+=a[0];return process.send([id,null])}process.send([id,await h[what](...a)??null])}catch(e){process.send([id,null,e.message])}})`],
  { stdio: ["ignore", "inherit", "ignore", "ipc"], serialization: "advanced", env: { ...process.env, PAGE_CACHE_BUCKET: "b", STORAGE_EMULATOR_HOST: `http://127.0.0.1:${server.address().port}` } });
  kids.push(kid); let n = 0; const wait = new Map(); kid.on("message", ([id, v, e]) => { const [ok, no] = wait.get(id); if (e) no(new Error(e)); else ok(v); });
  return new Proxy({}, { get: (_, what) => what === "then" ? undefined : (...a) => new Promise((ok, no) => { wait.set(++n, [ok, no]); kid.send([n, what, ...a]); }) });
}
after(() => { kids.forEach((k) => k.kill()); server.close(); });
const page = (text, tags) => ({ kind: "APP_PAGE", html: text, rscData: Buffer.from("rsc"), segmentData: new Map([["/a", Buffer.from("s")]]), headers: tags && { "x-next-cache-tags": tags }, status: 200 });

test("a page made on one server is there on another, with buffers and maps intact", async () => {
  const a = machine(), b = machine(); await a.set("/x", page("one", "t1"), {});
  const got = await b.get("/x", {}); assert.equal(got.value.html, "one"); assert.equal(Buffer.from(got.value.rscData).toString(), "rsc"); assert.equal(Buffer.from(got.value.segmentData.get("/a")).toString(), "s"); assert.equal(await b.get("/none", {}), null);
});
test("a page made again on one server replaces the copy on another within seconds", async () => {
  const a = machine(), b = machine(); await a.set("/y", page("old"), {}); assert.equal((await b.get("/y", {})).value.html, "old");
  await a.set("/y", page("new"), {}); await b.later(6000); assert.equal((await b.get("/y", {})).value.html, "new");
  assert.equal((await machine().get("/y", {})).value.html, "new", "a server that has just started");
});
test("a thrown out tag is thrown out everywhere, and only what was made before", async () => {
  const a = machine(), b = machine(); await a.set("/z", page("old", "_N_T_/z,list"), {}); await a.set("/other", page("other", "no"), {}); await a.set("data", { kind: "FETCH", data: { body: "1" }, tags: ["list"], revalidate: 60 }, { tags: ["list"] });
  assert.ok(await b.get("/z", {})); await a.revalidateTag(["list"]); assert.equal(await a.get("/z", {}), null, "at once where it happened"); await b.later(6000);
  assert.equal(await b.get("/z", {}), null); assert.equal(await b.get("data", { tags: ["list"], softTags: [] }), null); assert.ok(await b.get("/other", {}));
  await new Promise((go) => setTimeout(go, 5)); await a.set("/z", page("new", "_N_T_/z,list"), {}); assert.equal((await machine().get("/z", {})).value.html, "new");
});
test("data is also thrown out with the page it is on", async () => {
  const a = machine(); await a.set("d2", { kind: "FETCH", data: { body: "1" }, revalidate: 60 }, {}); await a.revalidateTag("_N_T_/p"); assert.equal(await a.get("d2", { softTags: ["_N_T_/p"] }), null); assert.ok(await a.get("d2", { softTags: ["_N_T_/q"] }));
});
test("four servers throw out something at the same moment and nothing is lost", async () => {
  const all = Array.from({ length: 4 }, machine); await Promise.all(all.map((m, i) => m.revalidateTag(`many${i}`)));
  const kept = JSON.parse(bucket.get("b1/tags").bytes); for (let i = 0; i < 4; i++) assert.ok(kept[`many${i}`], `many${i}`);
});
test("a missing page stays missing, and without the bucket pages are made again instead of failing", async () => {
  const a = machine(); await a.set("/404", null, {}); assert.equal((await machine().get("/404", {})).value, null);
  down = true; try { const b = machine(); assert.equal(await b.get("/x", {}), null); await b.set("/w", page("w"), {}); await assert.rejects(b.revalidateTag("t")); } finally { down = false; }
});
