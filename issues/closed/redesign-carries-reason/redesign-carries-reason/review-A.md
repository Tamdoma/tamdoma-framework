# Review A: redesign-carries-reason

Base `2bc76891e7d9e7f35cdfd7e91bc83cf9bf104fa3`. Reviewed head `ccdb09f268ca7c18a4d0ecd0399048b75e27d292` (commits f3d434c8b, feeabd253, d77447049, 428ccbefc, ccdb09f26).

Verdict: **nits**

## Verification evidence

The code has not changed since the implement proofs, so no proof was rerun. Evidence from `implementation/report.md`, all on `ccdb09f26`:
- Criteria 1-5: `check proof-criteria-1-5: 0` (11 pass).
- Spec keys: `check proof-instructions: 0`.
- `--check-subroutines`: `check proof-check-subroutines: 0`.
- Old-shape fixtures: `check proof-old-fixtures: 0` (133 pass) and `check proof-old-fixtures-network-plan: 0`.
- Typecheck: `check proof-typecheck: 0`.
- `akrogon verify`: `verify leaf ccdb09f26...: green`.
- The three deliberate breaks the plan owes (revision filter, consumed clause, `logIsDone` clause) each turned only their own test red.

## Diff against plan and criteria

- D1/D4 (`design-prep.ts` `Redesign`, `SiteUnit.redesign`): keys are omitted when they don't apply. The object is set only when `repair === null && (operatorRedesign || pkg !== null)`, so rebind and repair units carry none. Criteria 1 and 4 hold.
- D2 (`parseDesignRequest`): runs before the site loop and before any `consume`. It refuses a non-object map (including `null` after `ccdb09f26`), a stray key, a blank or non-string value, and a pending named site with no entry. Consumption uses the same `readPackage(...)?.revision ?? 0` the loop uses. Criterion 3 holds.
- D3 (`liveReviewReasons`, blocked rows read once): the repair branch and the redesign object now share one filter. Blocked rows are filtered by site and by `pkg.revision`. `consume` still runs after the spec is built, so criteria 1 and 2 hold. On rerun the review request is not consumed at `currentRevision`, so its reasons stay. The criterion 5 test asserts this.
- D5: only a unit with `replaced_revision` gets the redesign objective. No consumer matches the objective text (searched `Design the homepage` across the repo: only the new test).
- D6: the handoff write rule is unchanged. The spec is also rewritten for a redesign unit when its text differs and the log is not done. The rebind guard stays because a rebind never carries `redesign`. Criterion 5 holds.
- D7 (`check-design-instructions.ts`): `redesign` was added to `SITE_KEYS`, and its keys are checked the same way the `repair` block checks its keys.
- Design exclusions hold: network-plan.ts, run-satellite-live-replay.ts, the repair route and `DESIGN_REPAIR_ALLOWANCE` are untouched. There is no package deletion and no comparison of package bytes.
- The plan's model-choice reading for criterion 6 is recorded. The text in site-design.md:24-26 says that whenever `redesign` is present, every listed reason is resolved. It also says that with `replaced_revision` the saved package in `output_dir` is being replaced and is read only to see what failed. `repairs_used: 0` is kept at :71. Whether the designer follows this is unproven, as stated.

## Docs

- The changed behavior is described in SKILL.md:50 and runbook.md:74. Both name the request file, `operator_named_sites` and `operator_reasons`, which meets criterion 7.
- No other doc names the request or operator redesigns (searched `.claude` and `docs` for operator-named, operator redesign, operator_named).
- No `AREA.md` is in the diff.

## Tests

- Every criterion has a test at the prep CLI boundary or at the spec-check CLI. No test mocks the unit under test.
- The old-shape fixture edits only add `operator_reasons`. The source is the D2 refusal (signpost 6a). No expectation changed.

## Nits

1. **A refusal leaves an earlier run's handoffs on disk.** `refuseDesignRequest` exits before `pruneHandoffs` and the prep ledger write. Handoffs from an earlier prep run therefore remain in `homepage-design-handoffs/`. This is the same posture as the existing `RENDERER_UPGRADE_INVALID` and `INPUT_MISSING` halts, and the lane halts on a non-zero prep exit. It is deferred because no run has been shown dispatching a stale handoff after a prep halt. It becomes a Fix with a real lane run that does dispatch one.
2. **The `null` refusal has no test.** `ccdb09f26` refuses `operator_reasons: null`, but the planned cases cover only string and array maps. It is deferred because the code path is the same `typeof`/`Array.isArray` guard the string and array cases exercise. It becomes a Fix with a real request file carrying `null` that passes.
3. **The replan preview does not warn about a missing reason.** `network-plan.ts --preview` (network-plan.ts:925-938) reports an operator redo for a named site but does not check `operator_reasons`. An operator could see a clean preview and then hit `DESIGN_REQUEST_INVALID` at prep. It is deferred because the design keeps network-plan.ts reading only `operator_named_sites`, and the refusal is loud and names the site. It becomes a Fix with an operator run where the late refusal cost a round.
