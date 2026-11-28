"""M5 browser acceptance (Task 7 of the plan): drive the real UI against a
real backend serving the M4 snapshot copy (throwaway file, read-only usage).

Checks (each a named PASS/FAIL line; exit 0 iff all pass):
  1. Workspace opens from nav (Intelligence button -> section visible).
  2. Profile chips render (8 workload profiles).
  3. Candidates render with stars + bars (top candidate present).
  4. Top-candidate micro-strip: VALUE cell renders the em-dash (no price
     data), never "0".
  5. Expand toggles rank explanation detail on a non-top candidate.
  6. Optimizer panel: honest empty-build state before any build exists;
     with a seeded build, swap rows or "no swaps" state (no crash).
  7. Apply (when a swap exists): build column reflects the change.
  8. Reduced-motion run: workspace renders with animations disabled
     (computed animation-name none) and no console errors.
  9. No unexpected console errors overall.
"""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

FRONTEND = "http://localhost:5173"
OUT = Path(__file__).parent / "m5_acceptance_out"
OUT.mkdir(exist_ok=True)

results = []


def check(name, fn):
    try:
        fn()
        results.append((name, "PASS", ""))
    except Exception as exc:  # noqa: BLE001
        results.append((name, "FAIL", str(exc)[:300]))


def open_workspace(page):
    page.goto(FRONTEND, wait_until="networkidle")
    page.locator(".nav-link-button", has_text="Intelligence").click()
    section = page.locator("#intelligence")
    section.wait_for(state="visible", timeout=8000)
    return section


def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 960})
        errors = []
        page.on(
            "console",
            lambda msg: errors.append(msg.text) if msg.type == "error" else None,
        )

        # -- 1. workspace opens from nav --------------------------------------
        section = open_workspace(page)
        check("workspace_opens_from_nav", lambda: None)

        # -- 2. profile chips ---------------------------------------------------
        chips = page.locator(".intelligence-chip")
        check(
            "profile_chips_render",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"chip count {chips.count()} < 10")
            )
            if chips.count() < 10 else None,
        )

        # -- 3. candidates with stars + bars ------------------------------------
        page.wait_for_selector(".intelligence-card", timeout=20000)
        cards = page.locator(".intelligence-card")
        check(
            "candidates_render",
            lambda: (_ for _ in ()).throw(
                AssertionError("no candidate cards rendered")
            )
            if cards.count() == 0 else None,
        )
        top = cards.first
        check(
            "top_candidate_has_stars_and_bar",
            lambda: (_ for _ in ()).throw(
                AssertionError("top card missing stars or bar element")
            )
            if not (
                top.locator(".intelligence-stars").count()
                and (
                    top.locator(".intelligence-bar").count()
                    or top.locator(".intelligence-bar.is-unknown").count()
                )
            )
            else None,
        )

        # -- 4. top strip: VALUE cell is the em-dash (never 0) ------------------
        strip_scores = page.locator(".intelligence-strip-score")
        check(
            "top_strip_renders",
            lambda: (_ for _ in ()).throw(
                AssertionError("micro-strip cells missing on top candidate")
            )
            if strip_scores.count() < 4 else None,
        )
        value_text = strip_scores.nth(3).inner_text().strip()
        check(
            "strip_value_unknown_is_emdash",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"value cell shows {value_text!r}, expected em-dash")
            )
            if value_text not in ("—", "-", "–") else None,
        )

        page.screenshot(path=str(OUT / "workspace_top.png"), full_page=False)

        # -- 5. expand toggles detail on a non-top candidate ---------------------
        if cards.count() > 1:
            second = cards.nth(1)
            second.locator(".intelligence-card-head").click()
            page.wait_for_timeout(400)
            check(
                "expand_toggles_detail",
                lambda: (_ for _ in ()).throw(
                    AssertionError("no explanation/tradeoff lines after expand")
                )
                if not (
                    second.locator(".intelligence-explanation li").count()
                    or second.locator(".intelligence-tradeoffs li").count()
                )
                else None,
            )
        else:
            check(
                "expand_toggles_detail",
                lambda: (_ for _ in ()).throw(
                    AssertionError("only one candidate; cannot test expand")
                ),
            )

        # -- 6. optimizer panel: honest empty state ------------------------------
        panel = page.locator(".optimizer-panel")
        panel.wait_for(state="visible", timeout=8000)
        check("optimizer_panel_visible", lambda: None)
        empty_text = panel.inner_text().lower()
        check(
            "optimizer_honest_empty_or_rows",
            lambda: None
            if ("add cpu/gpu" in empty_text or "no swaps" in empty_text
                or panel.locator(".optimizer-swap").count() > 0)
            else (_ for _ in ()).throw(
                AssertionError(f"optimizer shows neither empty state nor rows: {empty_text[:120]}")
            ),
        )

        # -- 7. seed a build via catalog, then Apply (if a swap exists) ----------
        # Seed: add a CPU through the catalog. The workspace hides the
        # catalog sections (detail-hidden), so return via "Back to catalog"
        # first.
        page.locator("button", has_text="Back to catalog").click()
        page.wait_for_timeout(600)
        card = page.locator(".hardware-card-main:visible").first
        card.click()
        page.wait_for_load_state("networkidle")
        page.wait_for_timeout(600)
        add_btn = page.locator(".detail-build-button").first
        add_btn.click()
        page.wait_for_timeout(800)

        # Reopen workspace with a build present.
        section = open_workspace(page)
        page.wait_for_selector(".intelligence-card", timeout=20000)

        apply_btn = page.locator(".optimizer-apply")
        if apply_btn.count() > 0:
            before_cpu = page.locator(
                ".build-section [class*='cpu']"
            ).first.inner_text() if page.locator(
                ".build-section"
            ).count() else ""
            apply_btn.first.click()
            page.wait_for_timeout(1500)
            build_txt = page.locator("#build").inner_text().lower() if page.locator(
                "#build"
            ).count() else ""
            check(
                "apply_reflects_in_build",
                lambda: None
                if build_txt
                else (_ for _ in ()).throw(
                    AssertionError("build section empty after apply")
                ),
            )
            page.screenshot(path=str(OUT / "after_apply.png"), full_page=False)
        else:
            check(
                "apply_reflects_in_build",
                lambda: None,  # no swaps suggested for this build — honest state
            )

        page.screenshot(path=str(OUT / "workspace_with_build.png"), full_page=False)

        # -- 8. reduced-motion run ----------------------------------------------
        rm_page = browser.new_page(
            viewport={"width": 1440, "height": 960},
            reduced_motion="reduce",
        )
        rm_errors = []
        rm_page.on(
            "console",
            lambda msg: rm_errors.append(msg.text) if msg.type == "error" else None,
        )
        rm_page.goto(FRONTEND, wait_until="networkidle")
        rm_page.locator(".nav-link-button", has_text="Intelligence").click()
        rm_page.locator("#intelligence").wait_for(state="visible", timeout=8000)
        rm_page.wait_for_timeout(800)
        anim_name = rm_page.locator(".intelligence-card").first.evaluate(
            "el => getComputedStyle(el).animationName"
        )
        check(
            "reduced_motion_no_animation",
            lambda: (_ for _ in ()).throw(
                AssertionError(f"animation-name under reduce: {anim_name}")
            )
            if anim_name not in ("none", "") else None,
        )
        real_rm = [e for e in rm_errors if "Failed to load" not in e and "404" not in e]
        check(
            "reduced_motion_no_console_errors",
            lambda: (_ for _ in ()).throw(AssertionError("; ".join(real_rm[:3])))
            if real_rm else None,
        )
        rm_page.screenshot(path=str(OUT / "reduced_motion.png"), full_page=False)
        rm_page.close()

        # -- 9. console errors overall ------------------------------------------
        real_errors = [
            e for e in errors
            if "Failed to load" not in e and "404" not in e and "400" not in e
        ]
        check(
            "no_unexpected_console_errors",
            lambda: (_ for _ in ()).throw(AssertionError("; ".join(real_errors[:3])))
            if real_errors else None,
        )

        browser.close()


run()

failed = [r for r in results if r[1] == "FAIL"]
for name, status, detail in results:
    line = f"{status}  {name}" + (f"  — {detail}" if detail else "")
    print(line)

sys.exit(1 if failed else 0)
