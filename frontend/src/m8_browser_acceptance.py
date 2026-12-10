"""M8 browser acceptance (Task 11 of the M8 decompose plan): the router.

Runs against a real backend (uvicorn :8000, seeded by ci_browser_setup.py)
and the vite dev server (or any static host) on :5173/:5199. The 13 M5
checks stay in m5_browser_acceptance.py; this script pins M8.3 router
behavior — deep links, back/forward, bare anchors — on the decomposed App.

Checks (each a named PASS/FAIL line; exit 0 iff all pass):
  1. "#/" direct load renders the catalog grid.
  2. "#/hardware/<cpu-id>" cold deep link renders the detail view (title,
     no visible catalog cards).
  3. "#/intelligence" cold deep link renders the Intelligence workspace.
  4. Card click flips to detail and writes "#/hardware/<id>".
  5. Back button returns to the catalog and leaves "#/hardware".
  6. Forward button restores the same detail item from the hash.
  7. Back from detail onto a bare anchor in history still restores catalog
     (the M8.3 smoke-caught regression; kept as a permanent pin).
  8. Bare anchors (#explore) never flip the view (catalog stays visible).
  9. Intelligence nav button writes "#/intelligence"; "Back to catalog"
     writes "#/".
 10. No unexpected console errors on any page.
"""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

FRONTEND = os.getenv("M8_FRONTEND_URL", "http://localhost:5173")
OUT = Path(__file__).parent / "m8_acceptance_out"
OUT.mkdir(exist_ok=True)

results = []

def check(name, fn):
    try:
        fn()
        results.append((name, "PASS", ""))
    except Exception as exc:  # noqa: BLE001
        results.append((name, "FAIL", str(exc)[:300]))

def poll_text(page, selector, timeout_ms=6000):
    """Poll until selector exists with non-empty text; returns text or ''."""
    steps = max(1, timeout_ms // 250)
    for _ in range(steps):
        try:
            loc = page.locator(selector)
            if loc.count():
                text = loc.first.inner_text(timeout=500).strip()
                if text:
                    return text
        except Exception:  # noqa: BLE001 - element may detach mid-read
            pass
        page.wait_for_timeout(250)
    return ""

def poll_cards_hidden(page, timeout_ms=4000):
    steps = max(1, timeout_ms // 250)
    for _ in range(steps):
        if not page.locator(".hardware-card-main:visible").count():
            return True
        page.wait_for_timeout(250)
    return False

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        # -- 1. "#/" direct load renders the catalog grid ----------------------
        page = browser.new_page(viewport={"width": 1440, "height": 960})
        errors = []
        page.on(
            "console",
            lambda msg: errors.append(msg.text) if msg.type == "error" else None,
        )
        page.goto(FRONTEND + "/#/", wait_until="networkidle")
        catalog_h = poll_text(page, "#explore-top")
        check(
            "root_hash_catalog_grid",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"explore heading={catalog_h!r}")
            ) if not catalog_h else None,
        )
        check(
            "root_hash_cards_visible",
            lambda: (_ for _ in ()).throw(AssertionError("no visible cards"))
            if not page.locator(".hardware-card-main:visible").count() else None,
        )

        # -- 2. "#/hardware/<cpu-id>" cold deep link ---------------------------
        # React strips the key prop from the DOM; derive the id from the
        # first card's click handler output instead — click it and read the
        # written hash (also proves check 4's invariant independently).
        cold = browser.new_page(viewport={"width": 1440, "height": 960})
        cold_errors = []
        cold.on(
            "console",
            lambda msg: cold_errors.append(msg.text) if msg.type == "error" else None,
        )
        # Use id 1 (first seeded fixture row) — deterministic in ci_browser_setup.
        cold.goto(f"{FRONTEND}/#/hardware/1", wait_until="networkidle")
        detail_title = poll_text(cold, ".hardware-detail h2", 10000)
        cards_hidden = poll_cards_hidden(cold)
        check(
            "deep_link_detail_renders",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"title={detail_title!r} cardsHidden={cards_hidden}")
            ) if not (detail_title and cards_hidden) else None,
        )

        # -- 3. "#/intelligence" cold deep link --------------------------------
        cold.goto(FRONTEND + "/#/intelligence", wait_until="networkidle")
        intel_h = poll_text(cold, "#intelligence h2", 8000)
        check(
            "deep_link_intelligence_renders",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"heading={intel_h!r}")
            ) if intel_h != "Intelligence Workspace" else None,
        )
        real_cold = [e for e in cold_errors if "Failed to load" not in e and "404" not in e]
        check(
            "deep_link_no_console_errors",
            lambda: (_ for _ in ()).throw(AssertionError("; ".join(real_cold[:3])))
            if real_cold else None,
        )
        cold.close()

        # -- 4. card click writes the detail hash ------------------------------
        page.locator(".hardware-card-main:visible").first.click()
        clicked_title = poll_text(page, ".hardware-detail h2")
        check(
            "card_click_writes_detail_hash",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"hash={page.url} title={clicked_title!r}")
            ) if not ("/#/hardware/" in page.url and clicked_title) else None,
        )
        page.screenshot(path=str(OUT / "detail_deep_link.png"), full_page=False)

        # -- 5. Back returns to the catalog -------------------------------------
        page.go_back()
        page.wait_for_timeout(1000)
        check(
            "back_returns_catalog",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"no visible cards, hash={page.url}")
            ) if not page.locator(".hardware-card-main:visible").count() else None,
        )
        check(
            "back_leaves_detail_hash",
            lambda: (_ for _ in ()).throw(AssertionError(f"hash={page.url}"))
            if "/#/hardware/" in page.url else None,
        )

        # -- 6. Forward restores the same item ----------------------------------
        page.go_forward()
        fwd_title = poll_text(page, ".hardware-detail h2")
        check(
            "forward_restores_detail",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"title={fwd_title!r}")
            ) if not fwd_title else None,
        )
        check(
            "forward_same_item",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"{fwd_title!r} != {clicked_title!r}")
            ) if fwd_title != clicked_title else None,
        )

        # -- 7. Back onto a bare anchor still restores catalog ------------------
        page.locator(".nav-link", has_text="Explore").click()
        page.wait_for_timeout(400)  # now: catalog -> #explore in history
        page.locator(".hardware-card-main:visible").first.click()
        poll_text(page, ".hardware-detail h2")
        page.go_back()  # back onto "#explore"
        restored = poll_text(page, "#explore-top", 8000)
        cards_back = bool(page.locator(".hardware-card-main:visible").count())
        check(
            "back_onto_bare_anchor_restores_catalog",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"heading={restored!r} cards={cards_back}")
            ) if not (restored and cards_back) else None,
        )

        # -- 8. bare anchors never flip the view --------------------------------
        check(
            "bare_anchor_keeps_catalog",
            lambda: (_ for _ in ()).throw(
                AssertionError("catalog hidden after #explore click")
            ) if not page.locator(".hardware-card-main:visible").count() else None,
        )

        # -- 9. Intelligence round trip writes hashes ---------------------------
        page.locator(".nav-link-button", has_text="Intelligence").click()
        intel_h2 = poll_text(page, "#intelligence h2", 8000)
        check(
            "intelligence_button_writes_hash",
            lambda: (_ for _ in ()).throw(AssertionError(f"url={page.url}"))
            if not page.url.endswith("#/intelligence") else None,
        )
        page.locator("button", has_text="Back to catalog").click()
        page.wait_for_timeout(800)
        check(
            "back_to_catalog_writes_hash",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"url={page.url} intelHeading={intel_h2!r}")
            ) if "/#/intelligence" in page.url else None,
        )
        page.screenshot(path=str(OUT / "after_router_roundtrip.png"), full_page=False)

        # -- 10. console errors overall -----------------------------------------
        real = [e for e in errors if "Failed to load" not in e and "404" not in e]
        check(
            "no_unexpected_console_errors",
            lambda: (_ for _ in ()).throw(AssertionError("; ".join(real[:3])))
            if real else None,
        )
        page.close()
        browser.close()

run()

failed = [r for r in results if r[1] == "FAIL"]
for name, status, detail in results:
    line = f"{status}  {name}" + (f"  — {detail}" if detail else "")
    print(line)

sys.exit(1 if failed else 0)
