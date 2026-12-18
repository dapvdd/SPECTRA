/**
 * useCatalogState (M8.2 Task 5)
 *
 * Owns the catalog state cluster lifted verbatim from App.jsx: the hardware
 * list fetch + guard, search/manufacturer/verified/sort/visibleCount
 * filters, facet counts, card-spec prefetch, and the derivations the grid
 * renders from. Behavior-identical to the pre-extraction App.jsx code
 * (same fetches, same guards, same effect deps, same derived values).
 *
 * Note: `typeFacetCounts` state survives across filter changes (merged per
 * type), `hardwareTypeFilter` stays internal — the plan's contract exposes
 * `changeHardwareTypeFilter` and `retryLoad` instead of raw setters for it.
 */

import { useEffect, useRef, useState } from "react";
import { apiUrl } from "../api.js";
import {
  createCatalogLoadGuard,
  deriveManufacturerOptions,
  getNextManufacturerFilter,
  mergeTypeFacetCounts,
  requestHardwareCatalog,
  requestHardwareCatalogPage,
  requestHardwareFacets,
} from "../catalog.js";
import { sortCatalogItems } from "../catalogSort.js";
import {
  assertSuccessfulResponse,
  validateHardwareDetailPayload,
} from "../apiValidation.js";
import {
  getCatalogReadout,
  getCatalogResultSummary,
} from "../catalog.js";

export function useCatalogState() {
  const [hardware, setHardware] = useState([]);
  const [hardwareLoading, setHardwareLoading] = useState(true);
  const [hardwareError, setHardwareError] = useState("");
  const [hardwareTotalCount, setHardwareTotalCount] = useState(0);
  const [hardwareFacets, setHardwareFacets] = useState(null);
  /* Type facet counts survive across filter changes: merged per type, because
     the facets endpoint only reports the type currently being filtered. */
  const [typeFacetCountsState, setTypeFacetCounts] = useState({});
  const [hardwareTypeFilter, setHardwareTypeFilter] = useState("All");
  const [cardSpecsById, setCardSpecsById] = useState({});
  const [search, setSearch] = useState("");
  const [manufacturerFilter, setManufacturerFilter] = useState("All");
  /* M3.2 Task 5: "Verified only" narrows the server query to M3
     verified-published rows (record_status APPROVED + identity confirmed).
     The server owns the decision; this flag only rides along on the
     request. Off by default so the catalog keeps its pre-M3.2 behavior. */
  const [verifiedOnlyFilter, setVerifiedOnlyFilter] = useState(false);
  const [catalogSort, setCatalogSort] = useState("default");
  const [visibleCount, setVisibleCount] = useState(12);
  const catalogGuardRef = useRef(createCatalogLoadGuard());
  const cardSpecRequestIdsRef = useRef({});

  const loadHardwareCatalog = (type) => {
    const requestId = catalogGuardRef.current.begin();

    requestHardwareCatalog(type)
      .then((items) => {
        if (!catalogGuardRef.current.isCurrent(requestId)) {
          return;
        }

        setHardware(items);
        setHardwareLoading(false);
      })
      .catch((error) => {
        if (!catalogGuardRef.current.isCurrent(requestId)) {
          return;
        }

        console.error("Failed to load hardware catalog:", error);
        setHardwareError("Hardware catalog could not be loaded.");
        setHardwareLoading(false);
      });
  };

  /* M2.5 Task 2: when the category changes, the previous manufacturer
     selection may not exist in the new category's vendor set. A stale
     selection would silently produce an empty catalog, so it resets to
     "All" unless it is still a live option. The fetch effects below depend
     on manufacturerFilter, so this reset re-issues the narrowed query. */
  const changeHardwareTypeFilter = (type) => {
    setHardwareTypeFilter(type);
    setManufacturerFilter((current) =>
      getNextManufacturerFilter(
        current,
        deriveManufacturerOptions(hardwareFacets?.manufacturers)
      )
    );
    setHardwareLoading(true);
    setHardwareError("");
    setCardSpecsById({});
    cardSpecRequestIdsRef.current = {};
    loadHardwareCatalog(type);
  };

  const retryLoad = () => {
    setHardwareLoading(true);
    setHardwareError("");
    loadHardwareCatalog(hardwareTypeFilter);
  };

  useEffect(() => {
    loadHardwareCatalog("All");
  }, []);

  /* Server-driven catalog pages (1.3): keep the total accurate and load facet
     counts whenever the filter set changes. The effect follows the established
     AbortController idiom — a stale response can never overwrite a newer one,
     and cleanup aborts the in-flight request. The base list still flows through
     loadHardwareCatalog so the card grid behaves exactly as before; these fetch
     only the metadata that page needs (total + facet counts). */
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    requestHardwareCatalogPage(
      hardwareTypeFilter,
      {
        q: search,
        manufacturer: manufacturerFilter,
        verified: verifiedOnlyFilter ? 1 : 0,
      },
      (url, options) => fetch(url, { ...options, signal })
    )
      .then(({ totalCount }) => {
        setHardwareTotalCount(totalCount);
      })
      .catch(() => {
        // The whole-catalog default load above still covers the grid; a lost
        // total only degrades the readout, never the page.
      });

    requestHardwareFacets(
      {
        type: hardwareTypeFilter,
        q: search,
        manufacturer: manufacturerFilter,
        verified: verifiedOnlyFilter ? 1 : 0,
      },
      (url, options) => fetch(url, { ...options, signal })
    )
      .then((facets) => {
        setHardwareFacets(facets);
        /* Merge, don't overwrite: the endpoint scopes `types` to the active
           type filter, so a GPU-filtered response would otherwise erase the
           CPU count (and vice versa) that the hero quick-paths display. */
        setTypeFacetCounts((prev) => mergeTypeFacetCounts(prev, facets.types));
      })
      .catch(() => {});

    return () => controller.abort();
  }, [hardwareTypeFilter, search, manufacturerFilter, verifiedOnlyFilter]);

  useEffect(() => {
    setVisibleCount(12);
  }, [search, manufacturerFilter, hardwareTypeFilter, catalogSort]);

  const normalizeSearch = (text) => {
    return text
      .toLowerCase()
      .replace(/[-_]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  };

  const filteredHardware = hardware.filter((item) => {
    const matchesSearch = normalizeSearch(item.name).includes(
      normalizeSearch(search)
    );

    const matchesManufacturer =
      manufacturerFilter === "All" ||
      item.manufacturer === manufacturerFilter;

    return matchesSearch && matchesManufacturer;
  });

  /* Ordering is a pure view concern on the already-filtered client set (see
     catalogSort.js); the backend still owns filtering and totals. */
  const sortedHardware = sortCatalogItems(filteredHardware, catalogSort);

  /* Server-provided total for the active filters, degraded gracefully to the
     client-visible set so the readout never shows a larger number than we can
     render. The server total is authoritative when present. */
  const catalogTotalCount =
    hardwareTotalCount > 0 ? hardwareTotalCount : filteredHardware.length;
  const catalogResultSummary = getCatalogResultSummary({
    loading: hardwareLoading,
    error: hardwareError,
    visibleCount,
    totalCount: catalogTotalCount,
    manufacturerFilter,
    typeFilter: hardwareTypeFilter,
  });

  const catalogReadout = getCatalogReadout({
    totalCount: catalogTotalCount,
    manufacturerFilter,
    typeFilter: hardwareTypeFilter,
  });

  /* Facet counts from the backend for the current filter set, keyed by value
     so the manufacturer buttons can show what each filter would find next.
     Type counts come from merged state (see the facets effect): the endpoint
     scopes `types` to the active filter, so overwriting would blank the
     other type's count in the hero quick-paths. */
  const manufacturerFacetCounts = {};
  if (hardwareFacets?.manufacturers) {
    hardwareFacets.manufacturers.forEach((facet) => {
      manufacturerFacetCounts[facet.value] = facet.count;
    });
  }

  /* M2.5 Task 2: manufacturer options come from the live facet data for the
     active category (the backend counts each facet without its own filter,
     so the list stays complete while a vendor is selected). No vendor name
     is ever invented here. */
  const manufacturerOptions = deriveManufacturerOptions(
    hardwareFacets?.manufacturers
  );

  const typeFacetCounts = typeFacetCountsState;

  useEffect(() => {
    const visibleCards = sortedHardware.slice(0, visibleCount);

    visibleCards.forEach((item) => {
      if (item.type !== "GPU") {
        return;
      }

      if (cardSpecsById[item.id] !== undefined) {
        return;
      }

      if (cardSpecRequestIdsRef.current[item.id]) {
        return;
      }

      const requestId =
        (cardSpecRequestIdsRef.current[item.id] || 0) + 1;
      cardSpecRequestIdsRef.current = {
        ...cardSpecRequestIdsRef.current,
        [item.id]: requestId,
      };

      fetch(apiUrl(`/hardware/${item.id}`))
        .then((response) => {
          return assertSuccessfulResponse(response).json();
        })
        .then((data) => {
          validateHardwareDetailPayload(data, item.id);

          if (cardSpecRequestIdsRef.current[item.id] !== requestId) {
            return;
          }

          setCardSpecsById((prev) => ({
            ...prev,
            [item.id]: data.specifications || {},
          }));
        })
        .catch((error) => {
          if (cardSpecRequestIdsRef.current[item.id] !== requestId) {
            return;
          }

          console.error("Failed to load card specifications:", error);
          setCardSpecsById((prev) => ({
            ...prev,
            [item.id]: null,
          }));
        });
    });
  }, [sortedHardware, visibleCount, cardSpecsById]);

  return {
    hardware,
    hardwareLoading,
    hardwareError,
    hardwareTotalCount,
    hardwareFacets,
    hardwareTypeFilter,
    setHardwareTypeFilter,
    typeFacetCounts,
    cardSpecsById,
    search,
    setSearch,
    manufacturerFilter,
    setManufacturerFilter,
    verifiedOnlyFilter,
    setVerifiedOnlyFilter,
    catalogSort,
    setCatalogSort,
    visibleCount,
    setVisibleCount,
    filteredHardware,
    sortedHardware,
    catalogResultSummary,
    catalogReadout,
    manufacturerFacetCounts,
    manufacturerOptions,
    changeHardwareTypeFilter,
    retryLoad,
  };
}

export default useCatalogState;
