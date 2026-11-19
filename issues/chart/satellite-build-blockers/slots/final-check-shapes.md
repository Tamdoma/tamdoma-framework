# Proposed final shapes: satellite-build-blockers, A's autopilot picks (rounds 1, 2, 3)

Three forks, one proposed final shape each. Corrections taken from rebuttals are marked [corr: slot]. Each shape is checked separately.

## Round 1 · forks/update-draw-replay.md · A's pick 1a

1. A site whose `snapshot !== null` (snapshot `03-ia/sitemap.json` under `snapshot.tree_root`, the same predicate as kept personas `site-draws.ts:698-702`) does not call `generateSitemap` for its drawn pages: its snapshot's drawn pages are the draw result. [corr: C] The predicate is snapshot coverage, not `recordedSitemap !== null`, because `recordedSitemap` falls back to `artifact_root` (`site-draws.ts:900-904`) and `markDeployed` sites without a snapshot must still redraw (`network-plan.test.ts:1128-1139`, `:1335-1353`).
2. [corr: C, B] Pages whose slug is an earlier cycle's `new_article` `planned_slug` are stripped from the reused list before cycle ideas re-append (same set as `network-plan.ts:365,1424-1428`), so an already-emitted article keeps its position exactly once on cycle 2.
3. [corr: B] Covered sites' record ids and QA slugs are reserved before any fresh draw in the run, whatever their config position.
4. Sites with no snapshot draw exactly as today (all-peers exclusion, brief-6f.md:5). [corr: C] C's config-order plus trailing-peer retry for uncovered sites is dropped.
5. [corr: B] Accepted property, stated in the design: after deploy, a covered site's pages do not follow pool edits; pool edits reach only fresh draws. What still catches drift: checkDrift on every other staged file (schema, link-plan, slot-plan) and on appended pages; recorded networks do not rebuild pools (`arch-discover-providers/SKILL.md:106`).
6. Tests: `network-plan.test.ts:1671` is rewritten so a pool edit on a covered site plans with byte-equal drawn pages and no halt; `:1687` keeps its atomicity property (no final-path change after a second-site halt) with a drift source 1a still detects (a recorded link-plan anchor, as `:1727`).
7. Done-criteria: one passing and one failing case on the property (4a): two same-type covered sites with the affected one first plus a record-bearing trailing peer, and a local_qa pair with topic-ownership bound, plan with no `PLAN_DRIFT`; the same fixtures at head halt. One appended-article cycle 2 case. [corr: D, E] `record_draws` and the fit hash equal the recorded plan's values.
8. Leaf: framework, one leaf.

## Round 2 · forks/headed-launch-order.md · A's pick 2a

1. `search-providers.md`: `blepsis launch --headed` is the first blepsis command of the invocation; its `browser_already_running` refusal is the status check; never-quit and the named recovery (wait, or the operator closes the idle browser) stay.
2. `browser-automation.md`: [corr: B] states that the first command that launches the dedicated browser on a cold profile starts it headless, so a caller that needs headed launches first; `:223` false claim replaced; the `chrome_not_found` rows (`:147`, `:162`) corrected to errors blepsis throws.
3. No blepsis change, no new command, no hook or lint on order.
4. Charting probe (free, local, isolated runtime, cleanup `blepsis quit` on the probe's own browser): `launch --headed` as the first op pins `mode: headed`; a later `launch --headed` against it refuses `browser_already_running`.
5. Off route, recorded only: dead `chrome_not_found` branches in `form-integration.md`, `page-speed.md`, `build-check.md`; blepsis error text "Run blepsis quit"; detached daemons; `render-*` dir leak.
6. Leaf: framework, one leaf.

## Round 3 · forks/probe-accept-header.md · A's pick 3a

1. One exported header constant in `.claude/workspaces/seo/satellite-network/lib/` with `Accept: text/html,application/xhtml+xml,*/*;q=0.8`, no User-Agent, imported by `fetchDilutorOnce` (every redirect hop) and `probe-source.ts`.
2. [corr: C, D, E] No `application/xml` token; no pre-pass URL dedup (recorded off route, separate mechanism).
3. [corr: E] `dilutor-probe-identity.test.ts` assertions unchanged; its runtime-default wording corrected.
4. Done-criteria [corr: B, test the response not the string]: loopback server answering 500 unless Accept holds `text/html` reads live through `runNamedCheck('check-dilutor-liveness')` and `probe-source.ts`; an always-500 server still reads dead after 2 attempts.
5. Leaf: framework, one leaf.

Split: three standalone framework issues, one leaf each, no blocked-by.
