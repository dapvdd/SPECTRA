import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/* Compare restyle (M8.4 Task 4): adopts Stitch primitives additively.
   Winner highlighting stays gold (spectra law: gold = better value; Ruling
   R1 overrides the mockup's violet winner). No comparison logic changes. */

const benchSrc = readFileSync(
  fileURLToPath(
    new URL("./components/comparison/BenchmarkComparison.jsx", import.meta.url),
  ),
  "utf8",
);

const decisionSrc = readFileSync(
  fileURLToPath(
    new URL(
      "./components/comparison/ComparisonDecisionSupport.jsx",
      import.meta.url,
    ),
  ),
  "utf8",
);

test("benchmark bars adopt the progress primitive (contract class kept)", () => {
  assert.match(benchSrc, /benchmark-bar-track spectra-progress/);
});

test("winner fill keeps its gold contract class", () => {
  assert.match(benchSrc, /benchmark-bar-fill-winner/);
});

test("decision overview slots adopt the badge primitive", () => {
  assert.match(decisionSrc, /comparison-overview-slot spectra-badge/);
});
