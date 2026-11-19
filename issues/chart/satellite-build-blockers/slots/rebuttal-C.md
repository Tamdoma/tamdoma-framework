# Rebuttal: satellite-build-blockers (Slot C)

## Tag corrections (`map-merged.md` citing C for lines `map-C.md` did not write)

- `map-merged.md:16`: Drop `C` from the `:223` clause (`claims "blepsis does not auto-spawn Chrome on attach"`). `map-C.md:26` cited `.claude/skills/_shared/subroutines/connectors/browser-automation.md:39,90-95,187-191` (`Typical flow` step 1 + missing `--headed`/`quit`), not `:223` (though `:223` is verified false at HEAD, 2026-11-18).
- `map-merged.md:57,65`: Drop `C` from `"unreachable chrome_not_found"` / `"Dead chrome_not_found branches"`. `map-C.md:49,64` warned that making `list_tabs` non-launching under `2b` would send `.claude/skills/_shared/subroutines/validation/build-check.md:23-30` to Fallback Mode unless repointed; `map-C.md` did not claim `chrome_not_found` is dead at HEAD (verified: `ChromeNotFoundError` at `blepsis:scripts/cdp-core.mjs:237-245` is never instantiated, 2026-11-18).

## Substantive challenges and precision fixes

- **Q1 (`1a` predicate & cycle-2 append guard, `map-merged.md:28`)**:
  - Drop C's config-order/retry variant on uncovered sites in favor of A/D/E's simpler all-peers exclusion (`issues/closed/topical-page-planning/page-records/implementation/brief-6f.md:5`), **provided `1a` branches strictly on snapshot coverage** (`snapshot !== null` at `join(snapshot.tree_root, '03-ia/sitemap.json')`, matching `keptPersonas` at `.claude/skills/_shared/scripts/site-draws.ts:698-702`), **not** `recordedSitemap !== null` (`site-draws.ts:900-904` falls back to `artifact_root`). In `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts:1128-1139` and `:1335-1353`, `site-1` has `artifact_root/site-1/03-ia/sitemap.json` on disk with `snapshot === null` (`markDeployed`) and must redraw disjoint from trailing peer `site-3`.
  - Also specify that `1a` strips `effectiveIdeas` `planned_slug`s when reading `drawnSitemap` from `snapshot/03-ia/sitemap.json` (matching `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:365`), because `site-draws.ts:1236-1237` re-appends all applied + new `emittedIdeas`; keeping prior cycle `new_article` pages inside `drawnSitemap` duplicates `url_path` on cycle 2 (`.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:803`).
- **Q2 (`2b` cross-repo order objection, `map-merged.md:36`)**:
  - Challenge `"two repos with no cross-repo blocked-by"` as a disqualifier for `2b`: `open_tab` (`blepsis:scripts/cdp-core.mjs:3318-3321`) still auto-launches headless and prints the full 32-hex `targetId` (`:3177-3182`, needing no `list_tabs`). Repointing the 7 `list_tabs`-first framework subroutines to `open_tab` passes both before and after `blepsis` makes `list_tabs` read-only, while `2a` leaves `list_tabs` spawning an unquittable headless daemon (`autoMode` `.claude/settings.json:66`) whenever any agent inspects tabs first.
- **Q3 (`3a`, `map-merged.md:42`)**:
  - Concur with `Accept: text/html,application/xhtml+xml,*/*;q=0.8` in one shared constant; keep pre-pass URL dedup in `.claude/skills/dev-render-satellite/scripts/render-sites.ts:765-796` as a low-cost cut to redundant per-site origin hits during `network-build`.

## Fallback defense if A picks against C (one line per question)

- **Q1** (if not `1a`): Defend **1b** — config-order exclusion prefix on snapshot-covered draws fixes `#686` and `#686b` while keeping `network-plan.test.ts:1671,1687` intact, without `1c`'s `jointSelection` position-retention complexity.
- **Q2** (if not `2b`): Defend **2a** — mandate `blepsis launch --headed` first in `search-providers.md:16` and fix `browser-automation.md:90-95,187-191,223` without adding `2c`'s new `status` op (Signpost 2a/3a) or `2d`'s unsafe quit.
- **Q3** (if without pre-pass dedup): Defend plain **3a** — one shared `Accept: text/html,application/xhtml+xml,*/*;q=0.8` constant imported by `audit-core.ts:1143` and `probe-source.ts:25` over `3b`'s duplicated literals.
