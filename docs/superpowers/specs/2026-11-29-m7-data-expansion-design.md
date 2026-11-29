# M7 — Data Expansion II Design

> **For agentic workers:** REQUIRED SUB-SKILL: brainstorming was done inline
> (roadmap approved by owner "GASSSSSSS SEMUANYA" on 2026-11-29; this spec
> records the decisions). Use superpowers:writing-plans for the plan.

**Repo:** dapvdd/SPECTRA
**Branch:** `feat/m7-data-expansion` (from `main`)
**Roadmap:** `docs/SPECTRA_ROADMAP_M6_M11.md` §M7

## 1. Intent & why

M3.1 proved the acquisition pipeline end-to-end (manifest → fail-closed
verification → idempotent publisher) but delivered only 49 verified SKUs,
with a heavy brand skew (RAM: 32/32 Corsair; PSU: 7/7 Corsair; storage: only
WD + Kingston). 383 candidates remain honestly UNRESOLVED — mostly because
manufacturer pages are JS-rendered or WAF-blocked, **not** because the parts
don't exist. M7 widens verified coverage using the same fail-closed pipeline
and only sources that are readable this session.

## 2. Goals

1. Reduce the Corsair skew: verified RAM and PSU entries from **new
   manufacturers** (target ≥ 2 new RAM brands, ≥ 1 new PSU brand).
2. Reduce the storage gap: ≥ 1 new storage family beyond WD/Kingston
   (Crucial/Samsung/Seagate preferred — datasheet PDFs were proven in M3.1).
3. Every new SKU carries: MPN + per-SKU URL + access_date +
   evidence_status=verified + APPROVED FieldEvidence per populated spec field.
4. Zero fabrication: if a page can't be read this session, the candidate
   stays UNRESOLVED with an access note (same as M3.1).
5. All publication stays on the dev DB (idempotent re-run: skipped_existing
   = N, published = 0 on second run). Production publication remains
   owner-gated (unchanged from M3.1).

## 3. Non-goals

- No new pipeline code (reuse `backend/app/catalog/acquisition/*` as-is).
- No price data (license-gated M10).
- No production DB writes.
- No candidate expansion (the 443-row inventory from M3.1 stays the source;
  no new scraping for new candidate lists).

## 4. Approach (source feasibility first)

- **RAM:** G.Skill product pages fetch server-side (verified this session:
  `gskill.com/products/165/396/Trident-Z5` returns full HTML nav — the
  family page is readable; per-SKU pages under the same path pattern were
  JS-rendered in M3.1 but the fetch will be re-tested per-SKU; Kingston
  datasheets/PDF route re-tested).
- **Storage:** datasheet PDF route proven (Kingston KC3000/A400 in M3.1);
  test Crucial + Samsung datasheets first (their HTML pages are WAF-blocked).
- **PSU:** Corsair covered; test Seasonic/be quiet!/Cooler Master static
  product pages. If JS-rendered, mark UNRESOLVED honestly.
- Each family gets a research note (pattern: `research_ram.md`) before any
  manifest is written; manifest only after the page-read evidence exists.

## 5. Pipeline (unchanged contract)

1. Research session per family → `research_<family>.md` notes.
2. `build_manifest_<family>.py` → `manifest_<family>.json`
   (VerifiedSKU + FieldEvidence, APPROVED only).
3. `validate_manifest()` → must print "MANIFEST OK".
4. Publisher (dev DB target) → idempotency re-run must show
   `skipped_existing=N, published=0`.
5. Resolution report updated (MATCHED/UNRESOLVED counts move honestly).

## 6. Acceptance criteria

- New manifests pass `validate_manifest()` with zero blockers.
- Re-run idempotency: second publisher run publishes 0.
- Corsair share of verified RAM < 70% (from 100%) and verified PSU < 90%
  (from 100%).
- Catalog total verified SKUs grows (49 → ≥ 60) with 0 fabricated rows.
- All existing suites stay green (backend 1664, frontend 722 — no code
  changes expected; acquisition tests unaffected).
- Resolution report + research notes committed with per-family access
  outcomes (including honest UNRESOLVED where JS/WAF blocks).

## 7. Risks

- Most non-Corsair manufacturer sites are JS-rendered or WAF'd (the M3.1
  finding). Mitigation: PDF datasheets (proven), static pages, and honest
  UNRESOLVED otherwise. No workaround that weakens the evidence gate.
- SKU drift between claimed inventory values and current official pages →
  reconciled to the page values and noted (M3.1 pattern).

## 8. Rollback

New research files + manifests are additive files under `data/research/m31/`;
dev-DB rows are additive and idempotent-removable by restoring the dev DB
file. No code path changes. Reverting the branch removes nothing from main
that wasn't there before except the docs/manifests themselves.
