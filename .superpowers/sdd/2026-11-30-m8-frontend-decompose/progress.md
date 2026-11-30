# SDD ledger — plan: docs/superpowers/plans/2026-11-30-m8-frontend-decompose.md

Plan: M8 frontend decompose + router (11 tasks, 3 PR waves).
Branch strategy: work happens on `feat/m8-frontend-decompose` cut from origin/main AFTER PR #12 merges. Ruling (Task 0): owner approved design with PR #12 first; current session works on feat/m7-data-expansion only for docs commits (spec+plan committed there as 87ccc07, 2f69f71 — they ride along with the M7 PR or rebase; no M8 code on this branch).
Baseline (recorded 2026-11-30): frontend 720 tests pass, build 398.92 KB JS / 111.32 KB gzip, lint 9 warnings (set-state-in-effect x9: App.jsx 2, hooks 6, test 1), acceptance 13/13.

Task 1 DONE (e6e3525): uiShared.js + 5 utils; chrome/ ThemeControl, HeroStage, SignalReadout; App.jsx 5281->5010 lines. 728 tests pass, build 399.26 KB (+0.09%), lint 9 (baseline). Note: locale-dependent toLocaleString test fixed to reference-relative.

Tasks 2-4 (M8.1 wave) DONE (3361278): comparison/ (6 comps + decisionMeta + insightsMeta), detail/ (detailShared 270 + 4 views + ScenarioRatingsSection), build/ (4 comps + compatibilityMeta + intelligenceMeta), buildChat/ (BuildChatSection). App.jsx 2714 lines. 728 pass, build 368.25 KB (-7.7% vs baseline 398.92), lint classes = baseline (set-state-in-effect x8+1 pre-existing; only-export-components fixed by moving const exports to *Meta.js).
DEVIATION from plan constraint 'no behavior-assertion changes': 7 source-contract tests read App.jsx for markup that moved to components/ - retargeted identical assertions to the new files (buildChat x4, buildChatConversation x1, buildHardening appSource x1, markdownRendering appSource x1). Same strength, relocated target. Recorded for review.
Task 2 lesson: def-scan regex on partially-edited file caused a 919-line mega-file (ScenarioRatingsSection.jsx); fixed by split script. BenchmarkComparison + EvidenceGroup rode along in one extraction range; fixed.

LESSON (1a982fc): oxlint no-unused-vars + node tests cannot catch cross-module symbol loss: import cleanup scripts removed 50+ identifiers from App.jsx, some still used in moved code (getBuildSummary, getBuildSlotDetail, getScrollBehavior, view-model factories, EMPTY_BUILD_COMPATIBILITY, BUILD_CHAT_CONVERSATION_ERROR_KIND in BuildChatSection). Vite production build also passed (bundle inlining masked it at first, then PARSE_ERROR only for true redeclarations). Only runtime browser check caught ReferenceError. New gate: any App.jsx import-cleanup MUST be followed by Playwright smoke (nav + card->detail + intelligence) before commit.
