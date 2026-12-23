import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";

const LIMIT = "tests/limit.mjs";

// Starts a program in the background and prints its process number. It ends by itself after 20 seconds,
// and it does not keep the output open, or the test would wait for it.
const BACKGROUND = "sleep 20 > /dev/null 2>&1 & echo $!";

const limited = (seconds: number, gb: number, ...command: string[]) =>
  spawnSync(process.execPath, [LIMIT, String(seconds), String(gb), ...command], { encoding: "utf8" });

/** Whether the process with the printed number has ended. A stopped one may take a moment to disappear. */
async function hasEnded(printed: string) {
  const pid = Number(printed);
  assert.ok(pid > 1, `no process number: "${printed}"`);
  for (let i = 0; i < 50; i++) {
    try {
      process.kill(pid, 0);
    } catch {
      return true;
    }
    await wait(20);
  }
  return false;
}

test("limit: passes on the result of the command", () => {
  assert.equal(limited(10, 2, "sh", "-c", "exit 0").status, 0);
  assert.equal(limited(10, 2, "sh", "-c", "exit 3").status, 3);
});

test("limit: stops a command that takes too long, with what it started", async () => {
  const run = limited(1, 2, "sh", "-c", `${BACKGROUND}; wait`);
  assert.equal(run.status, 124);
  assert.match(run.stderr, /took more than 1 seconds/);
  assert.equal(await hasEnded(run.stdout), true);
});

test("limit: stops a command that uses too much memory", () => {
  // Takes 0.6 GB at most, and ends by itself after 20 seconds.
  const hungry = "const all = Array.from({ length: 12 }, () => Buffer.alloc(5e7, 1)); setTimeout(() => all.pop(), 20000)";
  const run = limited(15, 0.3, process.execPath, "-e", hungry);
  assert.equal(run.status, 124);
  assert.match(run.stderr, /used more than 0\.3 GB/);
});

test("limit: leaves nothing running when the command ends by itself", async () => {
  const run = limited(10, 2, "sh", "-c", BACKGROUND);
  assert.equal(run.status, 0);
  assert.equal(await hasEnded(run.stdout), true);
});

test("limit: stops the command when it is stopped itself", async () => {
  const run = spawn(process.execPath, [LIMIT, "15", "2", "sh", "-c", `${BACKGROUND}; wait`], {
    stdio: ["ignore", "pipe", "ignore"],
  });
  const [printed] = await once(run.stdout, "data");
  const exit = once(run, "exit");
  run.kill("SIGTERM");
  await exit;
  assert.equal(await hasEnded(String(printed)), true);
});

test("limit: does not run a command without both limits", () => {
  const run = spawnSync(process.execPath, [LIMIT, "sh", "-c", "echo it ran"], { encoding: "utf8" });
  assert.equal(run.status, 2);
  assert.equal(run.stdout, "");
});
