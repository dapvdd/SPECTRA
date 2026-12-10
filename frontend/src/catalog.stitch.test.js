import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/* Catalog restyle (M8.4 Task 2): adopts the Stitch export's card anatomy and
   segmented filter frame as additive classes. Existing contract classnames
   (filter-button, hardware-card-verified-chip) are pinned by older suites —
   this file pins the NEW additive ones. */

const srcPath = fileURLToPath(
  new URL("./components/catalog/CatalogSection.jsx", import.meta.url),
);
const src = readFileSync(srcPath, "utf8");

test("type filter group carries the segmented primitive class", () => {
  assert.match(
    src,
    /className=\{?`?"?filter-buttons filter-buttons-type spectra-seg/,
  );
});

test("card kicker uses the badge primitive", () => {
  assert.match(src, /hardware-card-kicker spectra-badge/);
});

test("verified chip adopts the gold badge variant (classname kept)", () => {
  // buildChat.test.js:1684 pins the substring; gold variant is additive.
  assert.match(src, /hardware-card-verified-chip spectra-badge-gold/);
});

test("card spec strip adopts the inset well", () => {
  assert.match(src, /hardware-card-specs spectra-inset/);
});
