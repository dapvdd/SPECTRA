# SPECTRA — Hardware Decision Intelligence

**SPECTRA** is a personal, evidence-driven PC-hardware platform: explore and
compare CPUs, GPUs, RAM, storage, motherboards, and PSUs, assemble a full
build, and get compatibility verdicts and workload-suitability ratings that
show their evidence — or honestly say `unavailable` when evidence is missing.

> Every recommendation should be explainable. Every rating should be
> evidence-aware. Every missing data point should be acknowledged.

## What it does

- **Catalog** — six component categories with per-field provenance: every spec
  value traces to a registered source, or is marked unavailable rather than
  invented.
- **Build planner** — six-slot builds with a fail-closed compatibility engine
  (socket, RAM type, PSU wattage, storage interface): missing data yields
  "cannot verify", never a false "compatible".
- **Comparison & suitability** — side-by-side specs plus ratings for gaming,
  workstation, productivity, content creation, and AI/ML workloads, separating
  measured benchmark evidence from specification-based assessment.
- **Recommendations & build chat** — workload-driven alternatives and an
  AI-assisted chat (optional Gemini provider) grounded in catalog evidence.
- **Data-quality pipeline** — reproducible acquisition, validation,
  reconciliation, and idempotent publishing of hardware datasets, with audit
  reports per milestone.

## Status

- `main` includes the M7 data-expansion merge (PR #13): verified RAM, storage,
  and PSU catalog growth on top of the M3.1 acquisition pipeline, M4
  intelligence, M5 workspace, and M6 CI.
- Roadmap and open items (price and GPU-benchmark integration wait on licensed
  sources) are tracked in [docs/SPECTRA_ROADMAP_M6_M11.md](docs/SPECTRA_ROADMAP_M6_M11.md).
- This is a single-user tool: auth is opt-in, there is no multi-user or public
  sharing surface, and prices are owner-entered rather than scraped.

## Quick start (Docker Compose)

```bash
cp .env.example .env   # optional; fill only what you need, never commit .env
docker compose up -d --build
```

Frontend on <http://localhost:8080>, backend health at
`http://localhost:8000/health`. Details, environment variables, and the
persistent SQLite volume are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Local development

```bash
# Backend (FastAPI + SQLite)
pip install -r requirements.txt
uvicorn backend.app.main:app --reload --port 8000

# Frontend (React + Vite)
cd frontend && npm ci && npm run dev
```

Tests (as run in CI, see `.github/workflows/ci.yml`):

```bash
python -m pytest backend -q
cd frontend && node --test src/*.test.js && npx oxlint src && npx vite build
```

## Repository map

| Path | Contents |
|---|---|
| `backend/app/` | FastAPI app: `models/`, `services/` (catalog, compatibility, recommendation, build chat), `importers/`, `migrations/`, `scripts/`, and the backend test suite (`test_*.py` alongside the code) |
| `backend/tests/` | Additional backend tests and evaluation fixtures |
| `frontend/` | React + Vite UI (`src/` components, logic modules, and `*.test.js`); see [frontend/README.md](frontend/README.md) |
| `data/research/` | Curated research batches and milestone manifests that feed the catalog. Raw dumps, scratch files (`_*`), and acquisition progress checkpoints are git-ignored and not versioned |
| `data/dev/` | Development calibration/recovery notes |
| `docs/` | Design specs, milestone contracts, audits, release reports, and evidence archives — start at [docs/README.md](docs/README.md) |
| `compose.yaml`, `Dockerfile.backend`, `Dockerfile.frontend` | Local/self-hosted container deployment |
| `STABILIZATION_REPORT.md` | Historical stabilization gate report (2026-11-04) |

## Key documents

- [Documentation index](docs/README.md) — every document by topic, with a reading order
- [Deployment guide](docs/DEPLOYMENT.md)
- [Build planner design spec](docs/superpowers/specs/2026-11-10-build-planner-design.md) and [M1 data-foundation plan](docs/superpowers/plans/2026-11-10-build-planner-m1-data-foundation.md)
- [Data model](docs/DATA_MODEL.md) · [Data sources](docs/DATA_SOURCES.md) · [Scoring methodology](docs/SCORING_METHODOLOGY.md)
- [Roadmap M6–M11](docs/SPECTRA_ROADMAP_M6_M11.md)

## Data discipline

SPECTRA does not fabricate specs or benchmark results. Only sources with a
clear license status in the source registry are auto-imported; everything else
is owner-curated. Historical evidence (screenshots, CSVs, run logs under
`docs/**/evidence/` and `data/research/`) is kept as the audit trail behind
catalog values.
