/**
 * M8.3 Task 10: useHashRoute tests — the 5 Review-Focus pins from the plan.
 *
 * Runs through the React-less harness (hooks/hookTestHarness.js). The hook
 * reads `window` lazily and is SSR-safe when it is undefined, so the tests
 * install a minimal fake window on globalThis (location.hash + a hashchange
 * listener registry) instead of pulling in jsdom.
 */

import test from "node:test";

import { renderHook, assert } from "../hooks/hookTestHarness.js";
import { useHashRoute } from "./useHashRoute.js";

/** Minimal window stub: location.hash + hashchange listener registry. */
function fakeWindow(initialHash = "") {
  const listeners = new Set();
  const win = {
    location: { hash: initialHash },
    addEventListener: (type, fn) => {
      if (type === "hashchange") {
        listeners.add(fn);
      }
    },
    removeEventListener: (type, fn) => {
      listeners.delete(fn);
    },
    /* Real browsers fire hashchange asynchronously after the assignment;
       tests drive it explicitly to pin the listener contract. */
    dispatchHashchange(newHash) {
      win.location.hash = newHash;
      for (const fn of [...listeners]) {
        fn({ newURL: `https://spectra.test/${newHash}` });
      }
    },
  };
  return win;
}

function withWindow(win, fn) {
  const prev = globalThis.window;
  if (win === undefined) {
    delete globalThis.window;
  } else {
    globalThis.window = win;
  }
  try {
    return fn();
  } finally {
    if (prev === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = prev;
    }
  }
}

test("SSR-safe default: no window -> catalog route, no crash", () => {
  withWindow(undefined, () => {
    const controller = renderHook(() => useHashRoute({ onNavigate: () => {} }));
    assert.deepEqual(controller.result.route, {
      view: "catalog",
      hardwareId: null,
    });
  });
});

test("navigate writes the expected hash forms", () => {
  withWindow(fakeWindow(), () => {
    const controller = renderHook(() => useHashRoute({ onNavigate: () => {} }));
    controller.result.navigate("detail", 42);
    assert.equal(globalThis.window.location.hash, "#/hardware/42");
    controller.result.navigate("intelligence");
    assert.equal(globalThis.window.location.hash, "#/intelligence");
    controller.result.navigate("catalog");
    assert.equal(globalThis.window.location.hash, "#/");
  });
});

test("hashchange triggers onNavigate with the parsed route", () => {
  const win = fakeWindow();
  const calls = [];
  withWindow(win, () => {
    renderHook(() => useHashRoute({ onNavigate: (route) => calls.push(route) }));
    win.dispatchHashchange("#/hardware/7");
  });
  assert.deepEqual(calls, [{ view: "detail", hardwareId: 7 }]);
});

test("bare anchors are ignored: no onNavigate, no route flip", () => {
  const win = fakeWindow("#/");
  const calls = [];
  withWindow(win, () => {
    const controller = renderHook(() =>
      useHashRoute({ onNavigate: (route) => calls.push(route) }),
    );
    win.dispatchHashchange("#explore");
    win.dispatchHashchange("#about");
    assert.deepEqual(calls, []);
    assert.deepEqual(controller.result.route, {
      view: "catalog",
      hardwareId: null,
    });
  });
});

test("Back onto a bare anchor from detail restores catalog", () => {
  const win = fakeWindow("#/");
  const calls = [];
  withWindow(win, () => {
    const controller = renderHook(() =>
      useHashRoute({ onNavigate: (route) => calls.push(route) }),
    );
    win.dispatchHashchange("#/hardware/7");
    assert.deepEqual(calls.at(-1), { view: "detail", hardwareId: 7 });
    /* Browser Back lands on the bare anchor that was in history. */
    win.dispatchHashchange("#explore");
    assert.deepEqual(calls.at(-1), { view: "catalog", hardwareId: null });
    assert.deepEqual(controller.result.route, {
      view: "catalog",
      hardwareId: null,
    });
    /* Bare anchor while already in catalog: still ignored (scroll). */
    win.dispatchHashchange("#about");
    assert.deepEqual(calls.at(-1), { view: "catalog", hardwareId: null });
  });
});

test("deep link on cold load: initial hash parsed once on mount", () => {
  const calls = [];
  withWindow(fakeWindow("#/hardware/7"), () => {
    const controller = renderHook(() =>
      useHashRoute({ onNavigate: (route) => calls.push(route) }),
    );
    assert.deepEqual(controller.result.route, {
      view: "detail",
      hardwareId: 7,
    });
    /* onNavigate is for hash CHANGES only; the initial parse must not
       double-fire the navigation handler. */
    assert.deepEqual(calls, []);
  });
});
