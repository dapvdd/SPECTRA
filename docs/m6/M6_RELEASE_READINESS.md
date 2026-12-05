# M6 Release Readiness

**Milestone:** M6 — CI Permanence + M5 Polish
**Branch:** `feat/m6-ci-polish` → `main` (draft PR #12)
**Date:** 2026-11-29
**Roadmap:** `docs/SPECTRA_ROADMAP_M6_M11.md` (M6 section)
**Plan:** `docs/superpowers/plans/2026-11-29-m6-ci-polish.md`

## Scope delivered

| Deliverable | Status |
|---|---|
| `gitignore` untuk `m5_acceptance_out/` | ✅ (commit `4ec7245`) |
| CI job `browser-acceptance` (Playwright headless, seeded fixture) | ✅ Task 2 |
| Apply-fetch error surfaces di OptimizerPanel (M5 review MINOR-1) | ✅ Task 3 |
| Nav anchors keluar dari intelligence workspace (M5 review MINOR-4) | ✅ Task 4 |
| Seed script `ci_browser_setup.py` (deterministik, v2 schema) | ✅ Task 2 |

## What closes

- **M4 R9** — panel ter-acceptance tapi tanpa DOM test permanen: sekarang setiap PR menjalankan 13-check browser acceptance di CI (job ke-4), dengan screenshot artifacts (retensi 7 hari).
- **M5 review MINOR-1** — `.catch(() => {})` yang menelan error fetch diganti state `applyError` yang dirender sebagai `role="alert"` di panel.
- **M5 review MINOR-4** — nav anchor Explore/Compare/Build/About memanggil `setIntelligenceView(false)`; workspace bukan jebakan satu-arah lagi.

## Test evidence

| Suite | Command | Result |
|---|---|---|
| Backend CI-parity | pytest (per CI yml) | **1664 passed, 2 skipped, 2 deselected** (2026-11-29) |
| Frontend unit | `npm test` | **722 pass, 0 fail** (720 + 2 pin baru) |
| Frontend build | `npm run build` | OK |
| Frontend lint | `npm run lint` | Warning pre-existing saja (kelas `set-state-in-effect` + 1 unused import di test file lama); **0 temuan baru** |
| Browser acceptance (lokal, 2× run) | `m5_browser_acceptance.py` | **13/13 PASS, exit 0** kedua run |
| Browser acceptance (CI) | job `browser-acceptance` | **pass** — [run 46239079276](https://github.com/dapvdd/SPECTRA/actions/runs/46239079276), 1m16s; screenshot artifacts ter-upload |

### CI iteration notes

- Iterasi 1 (`c2dc65d`): job gagal exit 2 — `cd frontend && npx vite ... &` di bash men-background seluruh AND-list sehingga `cd ..` membawa shell keluar dari repo root; `m5_browser_acceptance.py` tidak ditemukan. Fix (`c3ffe12`): subshell `(cd frontend && npx vite ...) &`.
- Setelah fix: **4/4 job pass** (backend 44s, frontend 17s, data-integrity 14s, browser-acceptance 1m16s).

## Constraint compliance

- **Tanpa fabrikasi data:** seed fixture `ci_browser_setup.py` hanya membuat baris deterministik (12 CPU + 24 benchmark + 2 GPU + 1 motherboard + 1 source + provenance); tidak ada nilai yang diklaim dari dunia nyata.
- **Tanpa secrets di CI:** job baru tidak membaca API key apa pun; AI endpoints tidak dijalankan (rate-limited off by default).
- **Motion unchanged:** tidak ada CSS/animasi baru; hanya JSX + CI YAML.
- **DB:** seed menulis ke `data/dev/m6_acceptance.db` (gitignored path family), bukan DB produksi; acceptance rerun lokal memakai salinan throwaway di Temp.
- **Backend diff:** nol (tidak ada file backend yang berubah di M6 kecuali script seed baru yang read-only terhadap repo).

## Known notes

- CI job menjalankan acceptance sekali per push; stabilitas cold-cache sudah dijaga `wait_for_selector(timeout=20000)` di script. Double-run dilakukan lokal (keduanya 13/13) sebagai sinyal stabilitas.
- `m5_acceptance_out/` sekarang diabaikan git; artefak CI tetap ter-upload via `actions/upload-artifact`.
- Warning lint `intelligenceDisplay.test.js` (unused import `BUILD_INTELLIGENCE_ENDPOINT`) adalah pre-existing dari M4; tidak disentuh agar diff tetap minimal.

## Rollback

Revert branch (CI YAML + 2 frontend fix + seed script). Tanpa migrasi skema, tanpa data. Fitur M5 tetap berfungsi pada commit `0da0ba7`.

## Verdict

Semua task plan dieksekusi dengan TDD (RED→GREEN untuk Task 3/4; Task 2 diverifikasi via seed + double-run acceptance lokal + CI job hijau setelah satu iterasi fix subshell). Baseline tetap hijau: backend 1664, frontend 722, CI **4 job pass** (46239079276). **READY_FOR_MERGE_REVIEW — menunggu approval owner di draft PR #12. Not merged.**
