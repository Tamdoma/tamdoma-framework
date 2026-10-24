# Design: satellite-review-pinned-modules

## Binding decisions, verbatim

Shared opening map, settled (A,B), `issues/chart/satellite-version-pins/INTAKE.md` section "Agent findings":
- "#360: review-prep hands each site's pinned module table to the reviewer. `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:90,92` stops hard-coding module names. `verify-rendered-review.ts` rejects proposals outside the pinned table through the existing validator (`variant-assignment.ts:171`)."
- Reason: the reviewer, the gate and `apply-review-repair.ts` must read one table, the one the site is pinned to. Foreclosed: keeping the doc's hard-coded list (drifts on every renderer release and is wrong for every pinned site).

Fork `issues/chart/satellite-version-pins/forks/split.md` Taken (autopilot, A's pick): four standalone issues, one leaf each, `blocked-by: []`. This leaf owns #360 only.

Excluded binding decisions: upgrade planning and duplicate release in `variant-assignment.ts` `ensureNetworkAssignments` (owners `satellite-upgrade-recovery`, `satellite-upgrade-seed-release`); favicon eligibility (owner `satellite-pinned-favicons`).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no live, outside or model call is under test, so every criterion is proven by the skill's own `bun:test` tests on hand-built network fixtures in temporary roots. Each bug criterion shows its test red on the base and green after. No machinery is built or extended. Tests read the frozen renderer tables and real source functions; none keeps a hand-copied list of another file's entries. Consequential negative cases are the done-criteria below, not cases added later. Writer and checker share one rule: prep and gate both resolve the version and table through the same functions `apply-review-repair.ts` uses, and the doc carries no second copy. The existing test that requires the doc to name every module of the skill-root `modules.json` (`dev-render-satellite/test/review-doc-modules.test.ts`) is a now-false expectation and is deleted with that reason.

## Leaf architecture

Owned surfaces:
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`: per reviewed site, resolve the pinned version with `render-sites.ts` `resolveRendererVersion({ siteRoot, siteId })` (no upgrade, the same call `apply-review-repair.ts` `applyReviewRepair` makes) and load `variant-assignment.ts` `loadVariantModuleTable(version)`; hand the four listed slots' ids to the reviewer. Open for the plan: the carrier (a field on the review unit, the objective text, or a per-site file beside the capture manifest), chosen so the dispatch manifest schema stays valid. The handed pinned version and table take part in the existing request identity (`requirementsFingerprint` or the stored request record), so a request stored before this contract is not resumed as finished; the smallest way to do that is open for the plan. (A,B)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` Step 3 and the findings table: replace the module-name lists with a direction to the handed per-site list; keep the slot-pair and look-alike rules.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`: in the failed-review branch that builds repairs, check each assignment finding's `slots` against the same resolved table before the existing `ASSIGNMENT_CONFLICT` check; halt through the file's `GateHalt` with a new code. Open for the plan: reuse `variant-assignment.ts` validation (the strict parse validator) or a direct table membership check, whichever needs no file write.
- Delete `.claude/skills/dev-render-satellite/test/review-doc-modules.test.ts`.
- Tests in `.claude/skills/test-audit-satellite-network/test/` (`verify-rendered-review.test.ts` and the prep tests that exist there).

Consumers relying on changed state: `apply-review-repair.ts` `applyReviewRepair` reads `repairs.json` and already validates against the pinned table; it is unchanged. The reviewer subroutine consumes the new per-site list.

Exclusions: `apply-review-repair.ts`, `variant-assignment.ts` planning, renderer bundles.
