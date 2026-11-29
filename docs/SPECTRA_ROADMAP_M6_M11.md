# SPECTRA — Roadmap M6–M11 (pasca-M5)

**Tanggal:** 2026-11-29
**Basis:** M4 residual risks (R1–R12), M3.1 residual risks (R1–R7), SPECTRA_V2_ROADMAP item terbuka (3.1/3.4), V3 implementation roadmap (Phase D/E), temuan review M5.
**Aturan lintas-milestone:** tanpa fabrikasi data (UNKNOWN first-class), tanpa write DB produksi tanpa persetujuan, tanpa force-push, draft PR per milestone, semua suite tetap hijau (baseline saat ini: backend 1664 / frontend 720 / CI 3 job), commit prefix `feat(mN)/fix(mN)/docs(mN)/test(mN)`.

---

## Ringkasan urutan

| # | Milestone | Ukuran | Dependensi | Menutup |
|---|---|---|---|---|
| M6 | CI permanen + M5 polish | S | — | M4 R9, minor M5, hygiene worktree |
| M7 | Data expansion II (RAM/Storage/PSU non-Corsair) | L | pipeline M3.1 terbukti | M3.1 R2/R3 (sebagian) |
| M8 | Arsitektur frontend (decompose + router) | L | — | V3 Phase D, constraint monolith |
| M9 | Anchor recalibration + calibration CI guard | S–M | — | M4 R1, R12 (sebagian) |
| M10 | Price integration | L | **sumber berlisensi (keputusan owner)** | M4 R2, roadmap 3.4 |
| M11 | GPU benchmark integration | L | **sumber berlisensi (keputusan owner)** | M4 R3/R4, roadmap 3.1 |

Urutan eksekusi yang disetujui owner (2026-11-29): **semuanya** — M6 → M7 → M8 → M9 berjalan berurutan; M10/M11 tetap terbuka menunggu sumber berlisensi dan dikerjakan begitu sumber disetujui.

---

## M6 — CI permanen + M5 polish (S, tanpa risiko perilaku)

**Tujuan:** menutup M4 R9 (panel ter-acceptance tapi tidak ada DOM test permanen di CI) dan membersihkan sisa M5.

**Scope:**
1. `gitignore` untuk `backend/app/scripts/m5_acceptance_out/` (artefak regenerable, pola M4).
2. Browser acceptance M5 → job CI permanen (Playwright headless + uvicorn + vite dev + snapshot copy via `SPECTRA_DATABASE_URL`; hanya jalur non-AI, tanpa secrets).
3. Fix minor review M5:
   - Apply `.catch(() => {})` menelan error fetch detail → tampilkan pesan error satu baris di OptimizerPanel.
   - Nav anchor `#explore/#compare/#build` no-op saat `intelligenceView` aktif → nav link menutup workspace dulu (set `intelligenceView(false)`).
4. Seed snapshot CI untuk job browser (pola `seed_ci_dev_db.py`).

**Acceptance criteria:**
- CI bertambah 1 job `browser-acceptance` hijau tanpa secrets; artefak screenshot di-upload.
- Frontend suite tetap ≥720 (bertambah untuk error-state pin); backend tetap 1664.
- Apply yang gagal fetch memunculkan pesan (unit test + manual check).

**Non-goal:** mengubah kontrak wire atau engine.

---

## M7 — Data expansion II (L, data-side)

**Tujuan:** memperluas katalog terverifikasi di luar skew Corsair (M3.1 R3: 32/49 SKU RAM adalah Corsair; storage hanya WD/Kingston) dan mengecilkan backlog 383 UNRESOLVED (R2).

**Scope:**
1. Kandidat family baru per kategori, diprioritaskan berdasarkan keluasan akses (halaman statis, bukan JS-render):
   - **RAM:** G.Skill, Kingston (Fury), ADATA, TeamGroup — manifest per MPN.
   - **Storage:** Crucial, Samsung, Seagate — datasheet PDF terbukti berhasil (pola Kingston).
   - **PSU:** Seasonic, be quiet!, Cooler Master.
2. Jalur pipeline yang sudah terbukti: `build_inventory.py` → manifest per family → per-SKU verification → fail-closed gate → publisher idempotent ke dev DB.
3. Update `data/research/m31/02_resolution_report.json` + per-family research notes (pola `research_ram.md`).
4. Setelah verifikasi: publikasi terjadwal ke DB dev/production **hanya dengan approval owner + rehearsal** (pola M3.1: hash-verified, copy-only).

**Acceptance criteria:**
- Setiap SKU baru punya MPN + per-SKU URL + access_date + evidence_status=verified; 0 fabrikasi.
- Re-run idempotent (skipped_existing = N, published = 0).
- R3 terukur: proporsi Corsair pada katalog RAM/PSU turun (target < 60%).
- Semua konflik nilai ditolak oleh conflict gate (tidak menimpa data terpublish).

**Risiko:** JS-rendering/WAF (penyebab 89% backlog) — family yang diblokir diklasifikasi honest UNRESOLVED lagi, bukan dipaksa.

---

## M8 — Arsitektur frontend: decompose + router (L, refactor besar)

**Tujuan:** memecah `App.jsx` (±4.700 baris; 2.400 saat audit V3) menjadi modul + router, membuka deep links dan page-transition motion (V3 Phase D). Constraint dominan sebelum permukaan UI makin besar (M5 baru menambah 1 section + 2 komponen).

**Scope (bertahap, tiap langkah PR terpisah):**
1. **Ekstraksi state ke custom hooks** (behavior-identical): catalog, detail, comparison, build, chat, intelligence. Tiap hook punya test parity (snapshot state shape sebelum/sesudah).
2. **Ekstraksi section** ke `components/` (pola M4/M5: `BuildConfigurationSection`, `HardwareSection`, `ComparisonSection`, `IntelligenceWorkspace` sudah jalan — lanjutkan sisanya).
3. **Router** (`react-router` atau hash-router minimal): peta URL→view untuk explore/detail/compare/build/intelligence; deep link + back/forward benar; scroll restoration.
4. **V3 Phase D gate:** page-transition motion hanya setelah router stabil; tetap transform/opacity + reduced-motion guard.

**Acceptance criteria:**
- Semua 720+ test tetap hijau tanpa perubahan asersi perilaku (kecuali URL-related baru).
- Deep link tiap view bekerja (Playwright: direct-load URL → view benar).
- `App.jsx` < 800 baris; tiap section < 400 baris.
- Bundle size tidak naik > 10%.
- Lint tidak menambah kelas warning baru.

**Risiko:** regressi perilaku halus (race guard, token chat, guard ref) → mitigasi: ekstraksi mekanis per-hook dengan test parity, bukan rewrite.

---

## M9 — Anchor recalibration + calibration guard (S–M)

**Tujuan:** menutup M4 R1 (drift p90 ~24,7% antara contoh anchor doc v1 vs populasi terukur) dan R12 (konsumen beda populasi → skala bintang beda).

**Scope:**
1. Studi kalibrasi ulang di atas populasi benchmark M3.3 + snapshot terkini (`calibration_verify.py` sudah membaca dev DB read-only).
2. Keputusan eksplisit owner: re-anchor doc + contoh, atau terima drift dengan disclosure (dokumen keputusan).
3. Kebijakan anchor lintas-konsumen: satu sumber populasi untuk API route + AI digest (menghilangkan divergensi R12).
4. CI guard: kalibrasi `calibration_report()` berstatus `ok` (max_pct_err < threshold) — drift mendatang gagal CI, bukan ditemukan manual.

**Acceptance criteria:**
- `docs/` anchor doc dan engine memakai populasi yang sama (assert test).
- CI job calibration hijau; threshold terdokumentasi.
- Tidak ada perubahan kontrak payload (additive `reference_population` sudah ada).

---

## M10 — Price integration (L, LICENSE-GATED)

**Tujuan:** VALUE scenario aktif + budget filter nyata (M4 R2; roadmap 3.4).

**Prasyarat (keputusan owner):** sumber harga berlisensi dengan kriteria M4 — license clear, provenance per harga, aksesibility, reproducibility. Tanpa itu, milestone tidak dikerjakan (harga TIDAK PERNAH dikarang).

**Scope setelah sumber disetujui:**
1. Schema additive: `price` + `price_as_of` + `source_reference` pada hardware/offer (migrasi via runner yang ada).
2. Ingestion fail-closed + staleness policy (harga kadaluarsa → UNKNOWN, bukan harga lama yang diklaim segar).
3. VALUE scoring aktif otomatis (path sudah ter-implementasi + fixture-tested sejak M4).
4. UI: budget chip aktif, harga tampil dengan `price_as_of`; OptimizerPanel memakai budget constraint nyata.

**Acceptance criteria:** setiap harga traceable ke sumber+access_date; tanpa harga → UNKNOWN (bukan 0); budget filter teruji deterministik.

---

## M11 — GPU benchmark integration (L, LICENSE-GATED)

**Tujuan:** menutup gap data terbesar — 0/1.879 GPU punya benchmark row (M4 R3/R4; roadmap 3.1).

**Prasyarat:** sumber berlisensi memenuhi 4 kriteria (PassMark/TechPowerUp tetap reference-only, tidak boleh bulk reuse).

**Scope setelah sumber disetujui:**
1. Import via pipeline provenance-first (family `benchmark_families` sudah ada di feature layer — scoring aktif otomatis begitu row masuk).
2. Spec-based cap (3.0) dicabut otomatis per-hardware yang punya pengukuran; sisanya tetap capped.
3. Balance build intelligence GPU-side berubah dari spec-only-unknown menjadi measured.
4. Evaluasi ulang seluruh scoring + sensivititas (pola M4 Task 9).

**Acceptance criteria:** 0 row GPU tanpa provenance; quality score per benchmark row; evaluasi ulang determinisme/monotonisitas lulus; doc scoring diperbarui.

---

## Ketergantungan & gating

```
M6 (CI+polish) ──► M7 (data II) ──► (publikasi produksi: approval owner)
      │
      └──────────► M8 (frontend arch) ──► page-transition motion (V3 D)
      │
      └──────────► M9 (anchors) ──► calibration CI guard

M10 (price)   ◄── sumber berlisensi ──┐
M11 (GPU bench) ◄── sumber berlisensi ┘ (bebas urut; M10 sebaiknya dulu — VALUE
                                        langsung hidup, lalu GPU menutup cap)
```

- M6/M7/M8 bisa berjalan paralel di worktree terpisah jika diinginkan (M7 data-side tidak menyentuh frontend; M8 menyentuh frontend yang juga disentuh M6 — hindari paralel M6+M8 pada file yang sama).
- M10/M11 **tidak mulai** sebelum sumber disetujui; keduanya dianggap terbuka permanen sampai itu terjadi (honest gate, bukan keterlambatan).

## Definition of Done (semua milestone)

- Design doc approved (`docs/superpowers/specs/`) + plan (`docs/superpowers/plans/`) sebelum eksekusi; TDD per task; SDD ledger.
- Draft PR + CI hijau + review fresh-subagent; merge hanya dengan approval owner.
- Doc readiness per milestone + residual risks diperbarui; minor tersisa masuk ledger, tidak hilang.
