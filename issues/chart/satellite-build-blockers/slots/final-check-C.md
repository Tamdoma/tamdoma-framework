# Final-shape check: satellite-build-blockers (Slot C, 2026-11-18)

## Round 1 · forks/update-draw-replay.md (1a)

- **Line 7 (`[corr: D, E] ... the fit hash equal the recorded plan's values`) breaks on peers and cycle 2**:
  - In `previewSiteDraws` (`.claude/skills/_shared/scripts/site-draws.ts:918-926`), every unaffected peer entry (`status: 'peer'`) sets `sitemap: undefined`, so `pagesHash(preview.sites)` (`.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts:158-167`) hashes `pages: []` for peers and **never** equals the recorded plan's `dilutor-eligibility.json` `binding.pages_sha256` (which hashed all sites) whenever a peer exists (including line 7's own trailing-peer fixture).
  - On line 7's cycle-2 appended-article case, `recordedFitSites` (`site-draws.ts:175-188`) places cycle 1's `new_article` inside `sitemap.pages`, whereas `previewSiteDraws` strips it into `appended` (line 2) and `pagesHash` hashes only `site.sitemap?.pages` (`dilutor-contract.ts:161`); `network-plan.ts:1289` (`if (!updateRun)`) also never computes `pagesHash` during updates.
  - *Fix*: State the invariant per covered site: `coveredDraw.record_draws` and `pagesHash([projectEmittedTitles(coveredDraw)])` equal that site's initial plan drawn-page values (and after `runPlan` writes, `recordedFitSites` hashes the recorded sitemaps).

## Round 2 · forks/headed-launch-order.md (2a)

- **Line 2 (`browser-automation.md`) drops the misleading examples and misses the op-table gate**:
  - `.claude/skills/_shared/subroutines/connectors/browser-automation.md:90-95` (`### Typical flow`) and `:187-191` (`### Step N: Drive a live tab`) still instruct `blepsis list_tabs` as step 1, and `:39` omits `[--headed]` on `launch`; line 2 must include updating `:39,90-95,187-191` (which `map-merged.md:35` included).
  - Obligation if `quit` is documented in `browser-automation.md`: `.claude/hooks/tests/pack-registry.test.ts:544` calls `checkConnectorDocMatchesAdapter` (`.claude/hooks/infrastructure/pack-registry.ts:311-372`), which fails if a `` | `quit` | `` row is added under `## Canonical Operations` without adding `'quit'` to `CANONICAL_BROWSER_OPS` (`.claude/hooks/infrastructure/pack-manifest-shared.ts:9-43`); either document `quit` outside that table or update `CANONICAL_BROWSER_OPS`.
- **Line 4 / missing leaf `Done-criteria` (Signpost 4a, `forks/signposts.md:17,54`)**:
  - Round 2 names a `Charting probe` (line 4) but no leaf `Done-criteria`. State the leaf's non-pinning done-criteria explicitly (e.g. `pack-registry.test.ts` + `browser-default-chain.test.ts` pass, with no literal-string regex test pinning markdown prose under 4a; and if any test runs `launch --headed`, guard/skip when `DISPLAY` and `WAYLAND_DISPLAY` are unset).

## Round 3 · forks/probe-accept-header.md (3a)

no objection
