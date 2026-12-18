import { test } from "node:test";
import assert from "node:assert/strict";

import { parseHashRoute, hashForView } from "./hashRoute.js";

test("empty hash parses to catalog", () => {
  assert.deepEqual(parseHashRoute(""), { view: "catalog", hardwareId: null });
  assert.deepEqual(parseHashRoute("#"), { view: "catalog", hardwareId: null });
  assert.deepEqual(parseHashRoute("#/"), { view: "catalog", hardwareId: null });
});

test("hardware detail deep link parses id", () => {
  assert.deepEqual(parseHashRoute("#/hardware/42"), {
    view: "detail",
    hardwareId: 42,
  });
  assert.deepEqual(parseHashRoute("#/hardware/007"), {
    view: "detail",
    hardwareId: 7,
  });
});

test("non-numeric hardware id falls back to catalog", () => {
  assert.deepEqual(parseHashRoute("#/hardware/abc"), {
    view: "catalog",
    hardwareId: null,
  });
  assert.deepEqual(parseHashRoute("#/hardware/"), {
    view: "catalog",
    hardwareId: null,
  });
});

test("intelligence route parses", () => {
  assert.deepEqual(parseHashRoute("#/intelligence"), {
    view: "intelligence",
    hardwareId: null,
  });
});

test("bare anchors never flip views", () => {
  for (const h of ["#explore", "#compare", "#build", "#about", "#anything"]) {
    assert.deepEqual(parseHashRoute(h), { view: "catalog", hardwareId: null });
  }
});

test("unknown routes fall back to catalog", () => {
  assert.deepEqual(parseHashRoute("#/unknown"), {
    view: "catalog",
    hardwareId: null,
  });
  assert.deepEqual(parseHashRoute("#/hardware/42/extra"), {
    view: "catalog",
    hardwareId: null,
  });
});

test("hashForView serializes views", () => {
  assert.equal(hashForView("catalog", null), "#/");
  assert.equal(hashForView("detail", 42), "#/hardware/42");
  assert.equal(hashForView("intelligence", null), "#/intelligence");
});

test("hashForView round-trips through parseHashRoute", () => {
  for (const [view, id] of [
    ["catalog", null],
    ["detail", 42],
    ["intelligence", null],
  ]) {
    assert.deepEqual(parseHashRoute(hashForView(view, id)), {
      view,
      hardwareId: id,
    });
  }
});

test("hashForView detail without id is invalid input -> catalog hash", () => {
  assert.equal(hashForView("detail", null), "#/");
  assert.equal(hashForView("detail", undefined), "#/");
});

test("SSR-safe: functions never touch window/location", () => {
  // parse/hash are pure string functions; call with no DOM globals present.
  assert.equal(typeof parseHashRoute("#/hardware/1").hardwareId, "number");
});
