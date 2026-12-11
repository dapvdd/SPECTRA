import test from "node:test";
import assert from "node:assert/strict";
import {
  formatBenchmarkScore,
  prefersReducedMotion,
  getScrollBehavior,
  prefersColorSchemeDark,
} from "./uiShared.js";

test("formatBenchmarkScore formats integers like toLocaleString", () => {
  assert.equal(formatBenchmarkScore(1200), (1200).toLocaleString());
});

test("formatBenchmarkScore caps non-integers at 2 decimals", () => {
  // Locale-dependent separators; assert against the reference formatter itself.
  const ref = (1234.5678).toLocaleString(undefined, { maximumFractionDigits: 2 });
  assert.equal(formatBenchmarkScore(1234.5678), ref);
  assert.equal(formatBenchmarkScore(99.5), (99.5).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  }));
});

test("formatBenchmarkScore keeps integer/non-integer distinction", () => {
  assert.notEqual(
    formatBenchmarkScore(99.5),
    formatBenchmarkScore(99),
  );
});

test("prefersReducedMotion is boolean and SSR-safe", () => {
  assert.equal(typeof prefersReducedMotion(), "boolean");
});

test("getScrollBehavior respects reduced-motion preference", () => {
  // In node (no matchMedia) prefersReducedMotion() is false -> smooth.
  assert.equal(getScrollBehavior(), "smooth");
});

test("prefersColorSchemeDark is boolean and SSR-safe", () => {
  assert.equal(typeof prefersColorSchemeDark(), "boolean");
});
