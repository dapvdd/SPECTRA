import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/* Build planner restyle (M8.4 Task 5): slot cards, facts readouts and
   compatibility rules adopt Stitch primitives additively. TDP readout row
   keeps its build-fact-highlight contract class. */

const cardSrc = readFileSync(
  fileURLToPath(new URL("./components/build/BuildComponentCard.jsx", import.meta.url)),
  "utf8",
);
const compatSrc = readFileSync(
  fileURLToPath(
    new URL("./components/build/BuildCompatibilitySection.jsx", import.meta.url),
  ),
  "utf8",
);
const configSrc = readFileSync(
  fileURLToPath(
    new URL("./components/build/BuildConfigurationSection.jsx", import.meta.url),
  ),
  "utf8",
);

test("slot card head adopts the badge primitive", () => {
  assert.match(cardSrc, /build-component-slot-class spectra-badge/);
});

test("slot spec grid adopts the inset well", () => {
  assert.match(cardSrc, /spec-grid build-component-specs spectra-inset/);
});

test("compatibility rules adopt status icon classes", () => {
  assert.match(compatSrc, /spectra-status-icon/);
});

test("TDP highlight fact keeps its contract class + gains readout row", () => {
  assert.match(configSrc, /build-fact-highlight/);
  assert.match(configSrc, /spectra-readout-row/);
});
