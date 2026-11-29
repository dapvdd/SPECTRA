/**
 * M5 Task 4: pure render-logic pins for the Intelligence workspace
 * candidates column (density B2, UNKNOWN first-class).
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  candidateBarWidth,
  topCandidateStrip,
} from "./intelligenceWorkspace.js";

test("candidateBarWidth scales, clamps and nulls", () => {
  assert.ok(Math.abs(candidateBarWidth(4.1234) - 82.47) < 0.01);
  assert.equal(candidateBarWidth(0), 0);
  assert.equal(candidateBarWidth(null), null);
  assert.equal(candidateBarWidth(7), 100);
});

test("strip renders value-unknown as em-dash, measured scores trimmed", () => {
  const strip = topCandidateStrip({
    scenarios: [
      { key: "gaming", score: 4, stars: 4, unknown: false },
      { key: "workstation", score: 4.98, stars: 5, unknown: false },
      { key: "daily", score: 3.5, stars: 4, unknown: false },
      { key: "value", score: null, stars: 0, unknown: true },
    ],
  });
  const value = strip.find((c) => c.key === "value");
  assert.equal(value.scoreText, "—");
  assert.equal(strip.find((c) => c.key === "gaming").scoreText, "4");
  assert.equal(strip.find((c) => c.key === "workstation").scoreText, "4.98");
  assert.equal(strip.find((c) => c.key === "daily").scoreText, "3.5");
});

test("strip has exactly four cells in canonical order", () => {
  const strip = topCandidateStrip({ scenarios: [] });
  assert.deepEqual(
    strip.map((c) => c.key),
    ["gaming", "workstation", "daily", "value"],
  );
});
