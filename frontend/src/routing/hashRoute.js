/**
 * Pure hash-route parse/serialize for the SPECTRA SPA router (M8.3).
 *
 * Router owns ONLY "#/route/..." forms. Bare anchors ("#explore") are
 * in-page scrolls and must never flip views -> they parse to catalog.
 * SSR-safe: string in, object out; no window/location access.
 */

const VIEWS = new Set(["catalog", "detail", "intelligence"]);

/**
 * parseHashRoute("#/hardware/42") -> { view: "detail", hardwareId: 42 }
 * Anything not a known "#/..." route (bare anchors, unknown views,
 * non-numeric ids, extra segments) parses to the catalog default.
 */
export function parseHashRoute(hash) {
  if (typeof hash !== "string" || !hash.startsWith("#/")) {
    return { view: "catalog", hardwareId: null };
  }
  const parts = hash.slice(2).split("/").filter(Boolean);
  if (parts.length === 1 && parts[0] === "intelligence") {
    return { view: "intelligence", hardwareId: null };
  }
  if (parts.length === 2 && parts[0] === "hardware") {
    const id = Number(parts[1]);
    if (Number.isInteger(id) && id > 0) {
      return { view: "detail", hardwareId: id };
    }
  }
  if (parts.length === 0) {
    return { view: "catalog", hardwareId: null };
  }
  return { view: "catalog", hardwareId: null };
}

/** Inverse of parseHashRoute; detail without an id serializes to catalog. */
export function hashForView(view, hardwareId) {
  if (view === "detail" && Number.isInteger(hardwareId) && hardwareId > 0) {
    return `#/hardware/${hardwareId}`;
  }
  if (view === "intelligence") {
    return "#/intelligence";
  }
  return "#/";
}
