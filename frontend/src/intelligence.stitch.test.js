import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/* Intelligence restyle (M8.4 Task 6): rank + score readouts and fit bars
   adopt Stitch primitives additively. Honest unknown-bar keeps its
   intelligence-bar is-unknown contract class AND title text. */

const src = readFileSync(
  fileURLToPath(new URL("./components/IntelligenceWorkspace.jsx", import.meta.url)),
  "utf8",
);

test("rank adopts the mono readout class", () => {
  assert.match(src, /intelligence-rank spectra-rank/);
});

test("score readout renders when the bar is known", () => {
  assert.match(src, /intelligence-score spectra-score/);
  // number derives from the same effectiveScore the bar uses
  assert.match(src, /candidate\.effectiveScore/);
});

test("known bar adopts the progress primitive", () => {
  assert.match(src, /intelligence-bar spectra-progress/);
  assert.match(src, /intelligence-bar-fill spectra-progress-fill/);
});

test("unknown bar keeps honest contract (class + title) and gains primitive", () => {
  assert.match(src, /intelligence-bar is-unknown spectra-progress is-unknown/);
  assert.match(src, /title="score unknown"/);
});

test("head grid gains a column for the score readout (6 children)", () => {
  // The head button renders rank, name, stars, score(known path), bar, badge.
  // A 5-column grid drops the last child onto an implicit row.
  const css = readFileSync(
    fileURLToPath(new URL("./experience.css", import.meta.url)),
    "utf8",
  );
  assert.match(
    css,
    /\.intelligence-card-head\s*\{[^}]*grid-template-columns:\s*auto 1fr auto auto auto auto/,
  );
});
