/**
 * M8.2 Task 5: parity tests for useCatalogState.
 *
 * Pins (a) the exact KEYS the hook returns (plan: "snapshot the returned
 * object's KEYS") and (b) the filter/sort derivations on a fixture list.
 * Runs the hook through the React-less harness in hookTestHarness.js with
 * a stubbed global fetch (pattern: useRecommendationV2.test.js pins the
 * contract the hook consumes; this pins the hook surface itself).
 */

import test from "node:test";

import { renderHook, stubFetch, assert } from "./hookTestHarness.js";

const FIXTURE_HARDWARE = [
  { id: 1, name: "Ryzen 7 9800X3D", manufacturer: "AMD", type: "CPU" },
  { id: 2, name: "Core Ultra 9 285K", manufacturer: "Intel", type: "CPU" },
  { id: 3, name: "RTX 5080", manufacturer: "NVIDIA", type: "GPU" },
];

const FIXTURE_GPU_DETAIL = {
  ...FIXTURE_HARDWARE[2],
  specifications: { memory: "16 GB GDDR7" },
};

const EMPTY_FACETS = {
  total: 3,
  types: [
    { value: "CPU", count: 2 },
    { value: "GPU", count: 1 },
  ],
  manufacturers: [
    { value: "AMD", count: 1 },
    { value: "Intel", count: 1 },
    { value: "NVIDIA", count: 1 },
  ],
};

function stubDefaultFetch() {
  const fetchImpl = stubFetch([
    /* requestHardwareCatalog/Page build absolute URLs
       (http://127.0.0.1:8000/hardware...); the page request reads the
       x-total-count header, so the wrapper injects it. The list URL is
       exactly .../hardware (optionally with query); detail URLs are
       .../hardware/<id> — matched first so the GPU card-spec prefetch
       receives an object payload, satisfying validateHardwareDetailPayload. */
    { match: (url) => /\/hardware\/\d+/.test(url), json: FIXTURE_GPU_DETAIL },
    { match: (url) => url.includes("/hardware/facets"), json: EMPTY_FACETS },
    { match: (url) => url.includes("/hardware"), json: FIXTURE_HARDWARE },
  ]);
  const base = fetchImpl;
  const wrapped = async (url, options) => {
    const response = await base(url, options);
    response.headers = {
      get: (name) =>
        name.toLowerCase() === "x-total-count"
          ? String(FIXTURE_HARDWARE.length)
          : null,
    };
    return response;
  };
  wrapped.calls = base.calls;
  globalThis.fetch = wrapped;
  return wrapped;
}

const CATALOG_KEYS = [
  "hardware",
  "hardwareLoading",
  "hardwareError",
  "hardwareTotalCount",
  "hardwareFacets",
  "hardwareTypeFilter",
  "setHardwareTypeFilter",
  "typeFacetCounts",
  "cardSpecsById",
  "search",
  "setSearch",
  "manufacturerFilter",
  "setManufacturerFilter",
  "verifiedOnlyFilter",
  "setVerifiedOnlyFilter",
  "catalogSort",
  "setCatalogSort",
  "visibleCount",
  "setVisibleCount",
  "filteredHardware",
  "sortedHardware",
  "catalogResultSummary",
  "catalogReadout",
  "manufacturerFacetCounts",
  "manufacturerOptions",
  "changeHardwareTypeFilter",
  "retryLoad",
];

async function mountCatalogState() {
  const mod = await import("./useCatalogState.js");
  return renderHook(() => mod.useCatalogState());
}

test("useCatalogState returns the exact contract keys", async () => {
  stubDefaultFetch();
  const mounted = await mountCatalogState();
  await mounted.flush();
  mounted.assertNoInfiniteLoop();

  assert.deepEqual(
    Object.keys(mounted.result).sort(),
    [...CATALOG_KEYS].sort(),
  );
});

test("useCatalogState derives filtered hardware from search + manufacturer", async () => {
  stubDefaultFetch();
  const mounted = await mountCatalogState();
  const initial = await mounted.flush();

  assert.equal(initial.hardware.length, 3);
  assert.equal(initial.filteredHardware.length, 3);

  initial.setSearch("ryzen");
  const searched = await mounted.flush();
  assert.equal(searched.filteredHardware.length, 1);
  assert.equal(searched.filteredHardware[0].id, 1);

  searched.setSearch("");
  searched.setManufacturerFilter("Intel");
  const narrowed = await mounted.flush();
  assert.equal(narrowed.filteredHardware.length, 1);
  assert.equal(narrowed.filteredHardware[0].id, 2);
});

test("useCatalogState sorts via the catalogSort key", async () => {
  stubDefaultFetch();
  const mounted = await mountCatalogState();
  const initial = await mounted.flush();

  initial.setCatalogSort("name-asc");
  const sorted = await mounted.flush();
  const names = sorted.sortedHardware.map((item) => item.name);
  assert.deepEqual([...names].sort(), names);

  sorted.setCatalogSort("default");
  const restored = await mounted.flush();
  assert.equal(restored.sortedHardware.length, 3);
});

test("useCatalogState merges facet counts and exposes manufacturer options", async () => {
  stubDefaultFetch();
  const mounted = await mountCatalogState();
  const settled = await mounted.flush();

  assert.deepEqual(settled.typeFacetCounts, { CPU: 2, GPU: 1 });
  assert.deepEqual(settled.manufacturerFacetCounts, {
    AMD: 1,
    Intel: 1,
    NVIDIA: 1,
  });
  assert.deepEqual(
    settled.manufacturerOptions.map((option) => option.value ?? option),
    ["All", "AMD", "Intel", "NVIDIA"],
  );
  assert.equal(settled.hardwareTotalCount, 3);
});
