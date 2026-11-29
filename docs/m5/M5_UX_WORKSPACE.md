# M5 UX — Intelligence Workspace

Surface map, density decisions, motion contract, empty states. Owner-approved
spec: `docs/superpowers/specs/2026-11-28-m5-intelligence-workspace-design.md`.

## Surface map

```
nav: [Explore] [Compare] [Build] [Intelligence] [About]
                                     └─ sets intelligenceView=true (state swap, not scroll)

#intelligence (when active; catalog/compare hidden via .detail-hidden)
├─ section head: INTELLIGENCE / Intelligence Workspace / [Back to catalog]
├─ IntelligenceWorkspace (left, flex)
│  ├─ chip row: [CPU|GPU] + 8 profile chips + Budget(disabled) + 1080p/1440p/4k(advisory)
│  └─ candidate list (rank order)
│     ├─ TOP card: rank · name · stars · bar · confidence badge
│     │   └─ 4-scenario micro-strip (gaming/workstation/daily/value)
│     └─ other cards: rank · name · stars · bar — click expands
│        └─ rank explanation + trade-offs
└─ OptimizerPanel (right rail, 320px ≥1024px)
   ├─ title + optimizer version
   ├─ swap cards: slot · from→to · +improvement · basis · rationale · trade-offs · [Apply]
   └─ constraint echo: name: value (classification)
```

## Density decisions (B2 — minimal cards)

- One line per candidate: rank, name, stars, bar. No paragraph text until expand.
- Confidence badge + micro-strip only on the TOP candidate — the eye needs one
  anchored summary, not eight repeated badges.
- Stars are the accessible value (`aria-label`); the bar is `aria-hidden`
  decoration sharing the same `effective_score`.
- Expand-on-click swaps reading cost for focus: detail (explanation,
  trade-offs) exists per candidate but is one click away.

## UNKNOWN first-class

| Case | Render |
|---|---|
| `effective_score` null | bar omitted (`candidateBarWidth → null`), em-dash chip |
| VALUE scenario (no price data) | strip cell `—`, never `0` |
| Stars 0 / unrated | `—` instead of empty star row |
| Budget | chip disabled, `title="no price data"` |
| Optimizer constraint value null | `—` with classification shown |

## Motion contract

Base rule: `transform`/`opacity` only, everything inside
`@media (prefers-reduced-motion: no-preference)`. Durations reuse the
`--spectra-motion-*` tokens; stagger step is `--spectra-motion-stagger`
(40ms), capped at 6 cards.

| Animation | Property | Duration |
|---|---|---|
| `m5-stagger` (cards, optimizer swaps in) | opacity + translateY | 420ms ease-out, 40ms steps |
| `m5-bar-grow` (bar fill) | scaleX, origin left | 420ms ease-out, once |
| `m5-expand` (candidate detail) | opacity | 200ms ease — **owner-approved exception** (documented 2026-11-28) |
| Press states (card head, Apply) | opacity 0.7 | instant |

Reduced motion: all of the above resolve to static final states (verified:
computed `animation-name: none` under `prefers-reduced-motion: reduce`).

## Empty & error states (honest, one line each)

- No candidates: "No candidates for this filter set."
- Loading: "Loading candidates…" / "Optimizing…"
- Request failure: "Recommendations unavailable (<status>)" / "Optimizer unavailable (<status>)"
- Empty build optimizer: "Add CPU/GPU to optimize." — and **no request is sent**
  (the hook refuses to POST `/build/optimize` without a cpu/gpu id).
- Zero swaps for a built config: "No swaps suggested for this build."

## Apply parity

Optimizer **Apply** never mutates slots directly. It calls the App handler,
which resolves the suggested id (build slot detail → loaded catalog →
`requestHardwareDetail(id)`) and then routes through the existing
`addToBuild`: chat token reset (CPU/GPU), `setBuildConfig`, and
`loadBuildSlotDetail` — identical behavior to adding from the catalog/detail
views.
