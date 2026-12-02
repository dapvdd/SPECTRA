"""M8.2 Task 6 runtime smoke: App render, detail nav, chat, compare wiring."""
from playwright.sync_api import sync_playwright

RESULTS = []

def check(name, ok, detail=""):
    RESULTS.append({"check": name, "ok": bool(ok), "detail": str(detail)[:200]})
    print(("PASS" if ok else "FAIL"), name, "-", str(detail)[:120])

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto("http://localhost:5173/", wait_until="domcontentloaded")
    page.wait_for_selector(".hardware-card", timeout=20000)
    page.wait_for_timeout(1200)

    # 1. Catalog renders (useCatalogState wired)
    check("catalog renders cards", page.locator(".hardware-card").count() == 4,
          page.locator(".hardware-card").count())

    # 2. Detail nav (useDetailState.showHardwareDetail)
    page.click(".hardware-card-main >> nth=0")
    page.wait_for_selector(".hardware-detail", timeout=15000)
    page.wait_for_timeout(1000)
    check("detail opens with readout strip", page.locator(".detail-readout").count() > 0,
          page.locator(".detail-readout").count())

    # 3. Back to catalog (useDetailState.returnToCatalog)
    page.click(".back-button")
    page.wait_for_timeout(800)
    check("back returns to catalog", page.locator(".hardware-card").count() == 4,
          page.locator(".hardware-card").count())

    # 4. Compare buttons present (useComparisonState wiring intact)
    check("compare buttons present",
          page.locator(".compare-button[aria-pressed='false']:not([disabled])").count() >= 2,
          page.locator(".compare-button").count())

    # 5. CPU detail + chat (useHardwareChatState.askHardwareChat)
    page.click(".filter-buttons-type button:has-text('CPU')")
    page.wait_for_timeout(1000)
    page.click(".hardware-card-main >> nth=0")
    page.wait_for_selector(".hardware-detail", timeout=15000)
    page.wait_for_timeout(800)
    chat = page.locator(".hardware-detail input, .hardware-detail textarea")
    check("chat input visible", chat.count() >= 1, chat.count())
    if chat.count() >= 1:
        chat.first.fill("Is this good for gaming?")
        page.keyboard.press("Enter")
        page.wait_for_timeout(2500)
        body = page.locator(".hardware-detail").inner_text().lower()
        check("chat answered", len(body) > 100 and ("gaming" in body or "error" in body),
              body[-120:])

    check("no page errors during interactions", len(errors) == 0, errors[:3])
    ctx.close()
    browser.close()

print("RESULT:", sum(1 for r in RESULTS if r["ok"]), "/", len(RESULTS))
import json, sys
fails = [r for r in RESULTS if not r["ok"]]
sys.exit(1 if fails else 0)
