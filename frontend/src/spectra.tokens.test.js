import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/* Stitch design-system adoption (M8.4): the export contributed two new token
   steps (surface-elevated, hairline-mid) and a small primitive layer. This
   suite pins the contract: tokens exist in BOTH theme blocks, primitives are
   declared, and the primitive section obeys the spectra.css law of no hue
   literals outside theme palette blocks. */

const cssPath = fileURLToPath(new URL("./spectra.css", import.meta.url));
const css = readFileSync(cssPath, "utf8");

function themeBlock(themeSelector) {
  const start = css.indexOf(`${themeSelector} {`);
  assert.notEqual(start, -1, `${themeSelector} block exists`);
  const end = css.indexOf("\n}", start);
  return css.slice(start, end);
}

test("surface-elevated token exists in both theme blocks", () => {
  const dark = themeBlock(":root");
  const light = themeBlock(':root[data-theme="light"]');
  assert.match(dark, /--spectra-surface-elevated:\s*#1a162a;/);
  assert.match(light, /--spectra-surface-elevated:\s*#faf9fd;/);
});

test("hairline-mid token exists in both theme blocks", () => {
  const dark = themeBlock(":root");
  const light = themeBlock(':root[data-theme="light"]');
  assert.match(dark, /--spectra-hairline-mid:\s*#2d2745;/);
  assert.match(light, /--spectra-hairline-mid:\s*#cfc8e0;/);
});

test("primitive layer declares badge, progress and segmented primitives", () => {
  assert.match(css, /\.spectra-badge\s*\{/);
  assert.match(css, /\.spectra-badge-gold\s*\{/);
  assert.match(css, /\.spectra-progress\s*\{/);
  assert.match(css, /\.spectra-progress-fill\s*\{/);
  assert.match(css, /\.spectra-progress\.is-unknown\s*\{/);
  assert.match(css, /\.spectra-seg\s*\{/);
  assert.match(css, /\.spectra-seg > button\s*\{/);
  assert.match(css, /\.spectra-inset\s*\{/);
});

test("primitive section uses tokens only (no hue literals)", () => {
  const sectionStart = css.indexOf("SPECTRA PRIMITIVES");
  assert.notEqual(sectionStart, -1, "primitives section marker exists");
  const section = css.slice(sectionStart);
  // Hex literals are allowed only inside the two theme palette blocks, which
  // both end before the primitives section starts.
  const hexLiterals = section.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
  assert.deepEqual(hexLiterals, []);
});
