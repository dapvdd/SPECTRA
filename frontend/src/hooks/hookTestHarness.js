/**
 * M8.2 Task 5/6: test parity harness for hooks, following the repo's
 * node --test pattern (src/useRecommendationV2.test.js). The repo has no
 * React renderer and adding one is out of scope (no new state library),
 * so this harness drives the REAL react package by installing a dispatcher
 * into ReactSharedInternals.H — the same slot a renderer fills — and
 * re-running the hook body on demand.
 *
 * Not a React semantics emulator: it exists to pin (a) the exact KEYS the
 * hook returns and (b) the derivations the plan names, via the same
 * fixture-driven style as the catalog tests. Effects are collected and run
 * after each pass; state updates schedule a re-pass like a mini reconciler.
 */

import assert from "node:assert/strict";
import { createRequire } from "node:module";

const realReact = createRequire(import.meta.url)("react");
const reactInternals =
  realReact.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;

/**
 * Mount a hook under a dispatcher-backed React. Returns a controller with
 * `.result` (live), `.rerender(nextProps)`, and `.assertNoInfiniteLoop()`.
 *
 * Loop model: a pass runs the body; effects run after the pass ONLY when
 * their dependency array changed since the last pass (same rule as React —
 * primitive dep tracking, missing deps = run every pass); state changes
 * from the body schedule one re-pass; async fetch callbacks settle via
 * `flush()`. This keeps the plan's "tiny React-less harness" honest without
 * diverging from React's effect semantics.
 */
export function renderHook(hookFn, { initialProps = {}, maxRenders = 50 } = {}) {
  let states = {};
  let stateCounter = 0;
  let dirty = false;
  let renders = 0;
  let props = initialProps;
  let result = undefined;
  const effectDeps = new Map();

  const sameDeps = (id, deps) => {
    const prev = effectDeps.get(id);
    if (!prev || prev.length !== deps.length) {
      return false;
    }
    return deps.every((dep, index) => dep === prev[index]);
  };

  const runPass = () => {
    dirty = false;
    stateCounter = 0;
    const effects = [];
    const cleanups = [];

    reactInternals.H = {
      useState: (init) => {
        const key = `s${stateCounter++}`;
        if (!(key in states)) {
          states[key] = typeof init === "function" ? init() : init;
        }
        return [
          states[key],
          (next) => {
            states[key] =
              typeof next === "function" ? next(states[key]) : next;
            dirty = true;
          },
        ];
      },
      useRef: (init) => {
        const key = `r${stateCounter++}`;
        if (!(key in states)) {
          states[key] = { current: init };
        }
        return states[key];
      },
      useEffect: (fn, deps) => {
        /* Positional id: the hook body calls effects in the same order every
           pass (React matches hooks by order), so the within-pass index is
           the stable effect identity. */
        const id = effects.length;
        effects.push({ fn, deps, id });
      },
    };

    result = hookFn(props);

    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }
    for (const { fn, deps, id } of effects) {
      if (deps && sameDeps(id, deps)) {
        continue;
      }
      effectDeps.set(id, deps ? [...deps] : null);
      const cleanup = fn();
      if (typeof cleanup === "function") {
        cleanups.push(cleanup);
      }
    }

    reactInternals.H = null;
    renders += 1;
  };

  runPass();
  if (dirty) {
    runPass();
  }

  return {
    get result() {
      return result;
    },
    get renders() {
      return renders;
    },
    /* Await all in-flight async work (fetch chains), then re-run the body if
       the settled callbacks changed state. Repeat until quiet. Fetch chains
       need a macrotask each round to resolve (the stub is async). */
    async flush() {
      for (let i = 0; i < maxRenders; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (dirty) {
          runPass();
        } else {
          break;
        }
      }
      return result;
    },
    rerender(nextProps = {}) {
      props = { ...props, ...nextProps };
      runPass();
      if (dirty) {
        runPass();
      }
      return result;
    },
    assertNoInfiniteLoop() {
      assert.ok(renders < maxRenders, `hook re-rendered ${renders} times`);
    },
  };
}

/** Fetch stub: route by URL predicate -> { json payload | error }. */
export function stubFetch(routes) {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    const match = routes.find((route) =>
      typeof route.match === "string"
        ? String(url).includes(route.match)
        : route.match(String(url))
    );
    if (!match) {
      throw new Error(`stubFetch: no route for ${url}`);
    }
    if (match.error) {
      throw match.error;
    }
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () =>
        typeof match.json === "function" ? match.json() : match.json,
    };
  };
  fetchImpl.calls = calls;
  return fetchImpl;
}

export { assert };
