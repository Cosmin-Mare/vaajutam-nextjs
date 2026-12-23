import "./dom";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInThisContext } from "node:vm";

test("the menu bar hides on the way down and is back after a jump to the top", () => {
  document.body.innerHTML = '<header class="x-bar"></header>';
  const bar = document.querySelector(".x-bar")!;
  Object.defineProperty(bar, "offsetHeight", { value: 68 });
  runInThisContext(readFileSync("public/js/main.js", "utf8"));
  const hiddenAt = (y: number) => {
    Object.defineProperty(window, "scrollY", { value: y, configurable: true });
    window.dispatchEvent(new Event("scroll"));
    return bar.classList.contains("scrollUp");
  };
  // A new page opens at the top in one step, without the positions in between.
  assert.deepEqual([hiddenAt(0), hiddenAt(900), hiddenAt(0)], [false, true, false]);
});
