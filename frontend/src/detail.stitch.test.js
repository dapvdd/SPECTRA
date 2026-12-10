import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/* Detail restyle (M8.4 Task 3): Stitch panelized header + primary/ghost
   action split as additive classes. Compare = violet solid primary (the
   page's one primary action); Build/Fit = ghost. Copy (KEY SPECIFICATIONS
   etc.) is pinned by existing behavior and stays verbatim (Ruling R2). */

for (const [file, kinds] of [
  ["CpuDetailView.jsx", ["cpu"]],
  ["GenericCategoryDetailView.jsx", ["generic"]],
  ["GpuHardwareDetail.jsx", ["gpu"]],
]) {
  const src = readFileSync(
    fileURLToPath(new URL(`./components/detail/${file}`, import.meta.url)),
    "utf8",
  );

  test(`${file}: header meta line adopts mono meta class`, () => {
    assert.match(src, /hardware-meta detail-meta-line/);
  });

  test(`${file}: compare action keeps contract class + gains primary primitive`, () => {
    // CPU is the only detail view wired into the compare flow (GPU detail
    // routes its fit question through Hardware Fit + build; RAM/STORAGE/
    // PSU/MOTHERBOARD have no compare action at all).
    if (kinds.includes("cpu")) {
      assert.match(src, /detail-compare-button detail-actions-compare/);
      assert.match(src, /spectra-btn-primary/);
    } else {
      assert.doesNotMatch(src, /detail-actions-compare/);
    }
  });

  if (kinds.includes("cpu") || kinds.includes("generic")) {
    test(`${file}: build action gains ghost primitive`, () => {
      assert.match(src, /detail-build-button spectra-btn-ghost/);
    });
  }
  if (kinds.includes("cpu")) {
    test(`${file}: hardware fit gains ghost primitive`, () => {
      assert.match(src, /hardware-fit-btn spectra-btn-ghost/);
    });
  }
  if (kinds.includes("gpu")) {
    test(`${file}: hardware fit gains ghost primitive`, () => {
      assert.match(src, /hardware-fit-btn spectra-btn-ghost/);
    });
  }
}
