# Design: satellite-predeploy-dilutor-swap

## Binding decisions, verbatim

Fork `issues/chart/satellite-frozen-content-repair/forks/dilutor-swap-baseline.md` Taken (A's pick under autopilot, 2026-10-23), verbatim:

"**O1 reuse**, shaped as follows. Reason: the swap engine (choice unit, swap repair, finalize replay, deploy close) already exists; only the opener and the never-deployed baseline are missing, so the fix adds one small entry point instead of a lane.

1. A dedicated opener takes `network_id` and the failed URL. It finds every citing page on every never-deployed site, builds candidates, and calls `openUpdateCycle()` inside the ledger lock with pending `dilutor_refresh` ideas. It writes no drip bookkeeping.
2. Membership: the opener writes a cycle entry for every never-deployed site, with empty `ideas` where nothing cites the URL. `affectedSites()` and its consumers stay unchanged. Entries close on each site's first deploy through the existing finish path.
3. Baseline: `CycleSite` gets a typed baseline union, `deployed {revision, dist_tree_hash} | none`. No placeholder hash fills a deployed field, no retained content copy, and no deployed snapshot is published before a real deploy. Pre-deploy discard stays refused by its existing halt.
4. Candidates: `dilutor-eligibility.json` validated with `assertFitCurrent()`; per site, the intersection of eligible URLs over every page citing the failed URL, minus the failed URL and URLs already cited on any source page. An empty set halts before any write, naming site and URL. The choice unit may still choose null.
5. No liveness probe in the opener. The existing network-build liveness audit stays the one barrier; a dead replacement is swapped by running the opener again.
6. Repeated failures: while a pre-deploy cycle is open, the opener appends a `dilutor_refresh` idea to the open entries instead of halting `UPDATE_CYCLE_OPEN`. Nothing closes the cycle early.
7. Entry: the existing `--at content-review` re-entry; network-plan does not rerun. Which step records the applied outcome on that entry is open for the plan (B Q1), proven by the criterion below.
8. Binding done-criterion (B F1): a one-page swap run in the real order (choice judged on the old body, swap repair rewrites it) ends with `dilutors.json` swapped, the ledger outcome `applied`, no link to the old URL, and valid evidence. If the existing choice-hash transition blocks it, the leaf fixes that transition.

Rejected: O2 separate lane (duplicates choice, repair, outcome and replay); O3 loosening cadence's deploy gate (live-only membership, drip bookkeeping, drops unbuilt sites); O4 re-fit or hand edits (rewrites every page or leaves no record); O5 liveness bypass or hash restamp (locks)."

Locks carried from the chart: no liveness bypass (401/403/429 stay unverified); no hand edits of frozen content and no false evidence.

Fork `issues/chart/satellite-frozen-content-repair/forks/split.md` Taken (A's pick): three standalone issues, one leaf each, no `blocked-by`, debate no. This leaf owns #362 only.

Door decisions at handoff (A):
- Stored compatibility: cycles already stored in consumer ledgers keep today's flat `baseline_revision` / `baseline_dist_tree_hash` strings and must read unchanged as the deployed form; the no-baseline form is a distinct typed variant. No ledger migration.
- Mixed networks: the opener covers never-deployed sites only. A citing page on a deployed site is named in the opener's output as not covered (publish cadence owns deployed sites); it is not silently skipped and does not halt.
- Placement: the opener is a script in an existing satellite skill; no new skill, admin command or blueprint phase.

Excluded binding decisions: content-verify's h1 check belongs to `satellite-verify-body-h1` (#368); the photo-gate `keep` guard belongs to `satellite-photo-keep-guard` (#369). A swap rewrites body links, so once #369 lands, `keep` refuses swapped pages that hold inline photos and the operator re-places them with `done --placements`; that is #369's behavior.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no live, outside or model call is under test. The property under test is script behavior (opener, cycle types, finalize/verify transition, deploy close), so every criterion is proven by the owning skills' own `bun:test` tests over hand-built network fixtures in temporary roots, running the real scripts. Criterion 4 supplies the choice file and the rewritten body by hand in the shape the choice unit and swap repair produce, checked by the existing validators (`isValidChoiceFile`, assembly); no model stage runs in the proof, so no recording or grant is needed. Criterion 4 is red on the base if the choice-hash transition blocks `applied`, and the fix shows red then green. Criteria 2 and 3 are the consequential edge cases, set here at charting. No machinery is built or extended: deploy tests reuse the existing `dev-cf-pages-deploy/test/_helpers/network-fixture.ts` helpers and the offline deploy seams they already use.

## Leaf architecture

Owned surfaces:
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`: the `CycleSite` baseline union and an append mutator for an open entry (`openUpdateCycle` keeps halting `UPDATE_CYCLE_OPEN` for every other caller).
- The opener script and its test, placed by the plan in an existing satellite skill (`write-satellite-content` or `arch-plan-satellite-network`).
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` `maybeHashIdenticalUpdate`: returns null for the no-baseline form.
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`: writes the deployed form; behavior unchanged.
- The existing content-verify repair/finalize integration criterion 4 needs: `verify-network.ts` `main`/`repairBrief`, `finalize-network.ts`, `update-units.ts`, and, only where the chosen transition requires it, `assemble-page.ts` (`swapContexts` enters swap mode only for applied outcomes) and the existing satellite batch and repair instructions. Open for the plan: the smallest integration that finalizes on the actual `--at content-review` path and keeps source binding across the intended body rewrite. No new lane or phase. (A,B)
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` `rejectSatelliteGate`: a no-baseline entry goes to the pre-deploy halt path (`halt_sites`, `writeHaltReasons`), never to `discard_sites` or `discardUpdate`; deployed-baseline entries keep today's discard. (A,B)
- The ledger schema, if it describes `update_cycles` site entries.
- Docs: `.claude/workspaces/seo/satellite-network/runbook.md` (the pre-deploy route) and `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` halt guidance naming the opener.

State and preconditions this change alters, with consumers:
- Never-deployed sites gain an open cycle entry. Consumers of `affectedSites()` / `openCycleSite()`: `prepare-briefs.ts` (open entry with empty ideas yields no units for that site), `finalize-network.ts`, `verify-network.ts`, `render-sites.ts`, `photo-gate.ts`, `prepare-rendered-review.ts`, `run-network.ts`, `admin-satellite-approve` `resolve-gate.ts` (`admin-satellite-reject` is decided above), `check-chrome-set.ts`, `site-draws.ts`, `purchase-approval.ts`, `discard-update.ts`, `network-plan.ts` (`updateRun` is true once any cycle exists). Open for the plan: check each consumer's preconditions against an open entry on a never-deployed site with empty or dilutor-only ideas, and fix only consumers that misbehave; `network-plan.ts` is not run on this route but must not break if the operator later re-enters earlier.
- Baseline union. Consumers: `deploy-core.ts` `maybeHashIdenticalUpdate`, `run-drip-cadence.ts`, `discard-update.ts` (keeps refusing without a deployed snapshot), test fixtures building `CycleSite` (`dev-cf-pages-deploy/test/_helpers/network-fixture.ts`, `test-audit-satellite-network/test/run-fixtures.ts`).
- Applied outcome on a `--at content-review` entry. Open for the plan (B Q1): `verify-network.ts` `main` emits repair briefs through gate-repairs and does not call finalize; find which step records the applied outcome and the `dilutors.json` swap on this entry and make criterion 4 pass through it.
- Choice-hash transition. Open for the plan (B F1): `isValidChoiceFile` binds each judged source's body hash, and `resolveCycleSite` records `applied` only for a valid choice whose bodies already link the replacement; the existing finalize "applied" test sets the choice hash to the already-swapped body, so the real order is unproven.
- Never-deployed: Open for the plan: define it from existing records (no current snapshot and no completed `09-deploy` entry), reusing an existing helper if one exists.

Exclusions: the liveness check itself and its status rules; `network-plan.ts` dilutor allocation and drift check; frozen renderer bundles; publish cadence's proposal and drip bookkeeping.
