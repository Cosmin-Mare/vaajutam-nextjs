import "./dom";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, render } from "@testing-library/react";
import { DonationSections } from "@/components/cum-pot-ajuta/DonationSections";

afterEach(cleanup);

// Companies on the micro-enterprise income tax lost this reduction, so only the profit tax counts.
test("companies: the 20% comes from the profit tax only", () => {
  render(<DonationSections />);
  const text = (document.querySelector("#companii")!.textContent ?? "").replace(/\s+/g, " ");
  assert.equal(text.match(/20% din impozitul pe profit/g)?.length, 2);
  assert.doesNotMatch(text, /sau pe venit/);
});
