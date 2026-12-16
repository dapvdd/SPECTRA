# SPECTRA frontend

React + Vite single-page UI for SPECTRA: catalog browsing for six component
categories, comparison, the six-slot build planner with compatibility
verdicts, suitability ratings, and build chat. See the
[repository README](../README.md) for the full picture and
[docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md) for the container setup.

## Develop

```bash
npm ci
npm run dev        # Vite dev server (expects the backend API)
npm test           # node --test src/*.test.js
npm run lint       # oxlint
npm run build      # production bundle into dist/ (git-ignored)
```

The API base URL is configured at build time via `VITE_API_BASE_URL`
(see `.env.example`; defaults to `/api` behind the compose nginx proxy).

## Layout

- `src/App.jsx` / `src/App.css` — application shell and styling
- `src/catalog.js`, `src/comparison*.js`, `src/build*.js` — catalog,
  comparison, build-planner, and build-chat logic modules
- `src/*.test.js` — Node test-runner suites next to the modules they cover
- `src/assets/`, `public/` — static assets
- `scripts/` — frontend helper scripts
