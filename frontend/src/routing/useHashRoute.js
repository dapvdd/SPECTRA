/**
 * useHashRoute (M8.3 Task 10): the SPA router hook.
 *
 * Owns ONLY "#/route/..." forms. Bare anchors ("#explore", "#compare",
 * "#build", "#about") are in-page scrolls and are ignored here — they must
 * never flip views.
 *
 * Contract (plan Task 10):
 * - `useHashRoute({ onNavigate })` -> `{ route: {view, hardwareId}, navigate }`
 * - `navigate(view, hardwareId|null)` writes `location.hash` (plain hash
 *   assignment, no pushState); the resulting hashchange event drives
 *   `onNavigate(route)` — single-writer via the URL.
 * - SSR-safe: never touches window/location when `window` is undefined;
 *   initial route parsed once on mount (no onNavigate for the initial value).
 */

import { useEffect, useRef, useState } from "react";
import { hashForView, parseHashRoute } from "./hashRoute.js";

export function useHashRoute({ onNavigate }) {
  const [route, setRoute] = useState(() =>
    typeof window === "undefined"
      ? { view: "catalog", hardwareId: null }
      : parseHashRoute(window.location.hash),
  );
  const onNavigateRef = useRef(onNavigate);
  const routeRef = useRef(route);

  useEffect(() => {
    /* Late-bind the callback (ref-access rule: never assign during render).
       Handlers only fire from hashchange events, always after mount. */
    onNavigateRef.current = onNavigate;
    routeRef.current = route;
  });

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }
    const handleHashchange = () => {
      const next = parseHashRoute(window.location.hash);
      const prev = routeRef.current;
      /* Same parsed route (e.g. "#/" -> "#explore" while in catalog, or
         between bare anchors): in-page scroll, never a navigation. */
      if (next.view === prev.view && next.hardwareId === prev.hardwareId) {
        return;
      }
      /* Route changed (includes Back from "#/hardware/<id>" onto a bare
         anchor: parsed catalog, so the catalog view is restored). */
      routeRef.current = next;
      setRoute(next);
      onNavigateRef.current(next);
    };
    window.addEventListener("hashchange", handleHashchange);
    return () => {
      window.removeEventListener("hashchange", handleHashchange);
    };
  }, []);

  const navigate = (view, hardwareId = null) => {
    if (typeof window === "undefined") {
      return;
    }
    window.location.hash = hashForView(view, hardwareId);
  };

  return { route, navigate };
}
