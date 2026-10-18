# Review B: frozen-status-read

Date: 2026-10-18. Phase: check.review. Verdict: **fix**.

Base: `99543924cacc11e2309d0a0a41d8b70a02b46e71`.
Reviewed head: `6ade8815c2a4b60daf6e2ee79e2e61a6490b84bd`.

Initial blind review. Debate is off, so positions-B.md and rebuttal-B.md are absent. No peer review was read. No code was changed or committed.

## Fixes

### F1: Apply direct mode to the teardown handoffs too

Locations: `.claude/skills/admin-satellite-decommission/SKILL.md:38`, `admin-satellite-decommission-stage2/SKILL.md:33`, `admin-satellite-decommission-abort/SKILL.md:36`.

Source: an operator runs one of the three documented shutdown wrappers on a frozen workspace retaining `blueprint: satellite-network`. Each wrapper first instructs the agent to draft the `admin-satellite-network-decommission` handoff without selecting direct mode. The new direct-mode instruction explicitly applies only to the later status refresh. The resolver requires an explicit mode, and blueprint mode still resolves the retired blueprint. Thus the shutdown handoff itself retains the ambiguity this leaf is meant to remove and can fail before teardown or refresh starts.

Trace: the CLI invocation `bun .claude/hooks/infrastructure/handoff-resolver.ts draft admin-satellite-network-decommission` exits 1 with `--mode must be blueprint or direct`. The probe records and asserts that refusal, so its enclosing check exits 0. `resolveBlueprintContext` skips blueprint lookup only for direct mode (`handoff-resolver.ts:620`), while `loadEffectiveBlueprintContext` throws for invalid selection. This violates the brief's four-wrapper direct-mode requirement and the design's frozen shutdown route. Add `--mode direct` to each teardown handoff instruction, retaining the separate refresh guidance. This is prose reviewed for meaning, not a claim about agent adherence.

Evidence: `check review-B-teardown-draft: 0 implementation/check-review-B-teardown-draft-1792285694370-4180896.log` (read back with `akrogon log` using its absolute leaf path).

### F2: Criterion 1 does not detect wrong site-root bindings

Location: `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts:679-691`.

Criterion 1 explicitly requires each card to show its own site's recorded business name and deployment details, and a wrong site-root binding to turn the proof red. The assertion searches the entire HTML for every expected name and deployment ID. Swapping two sites' complete artifact roots preserves that set and passes, even though both cards show the wrong businesses and deployments. No other test ties these frozen cards to their identities.

Concrete criterion probe: in a private copy of the status module graph, change only the frozen network's root resolver to exchange site-1 and site-3. Leave fixtures and assertions unchanged. The real `runPerNetwork` renders the swapped artifacts, yet all 51 cases pass, including `FROZEN_0_5_0_NETWORK`; `MUTATED_SUITE_EXIT 0`. Site-2 is untouched, so the removed-persona case also stays green. The worktree files were never mutated and the private copy was removed.

Evidence: `check review-B-wrong-binding-probe: 0 implementation/check-review-B-wrong-binding-probe-1792285687978-4175611.log` (read back). This is a named done-criterion verification failure, not a speculative product defect. Assert the expected name and deploy ID within each site's rendered card, then record this deliberate swap turning that proof red and the correct binding green. The existing runner can perform this proof. Under the repair split, correction of the existing expectation belongs to A.

## Verification and scope

- The config read schema references the writer's six leaves and validates the containing objects. The writer schema and `readSatelliteConfig` are unchanged. The frozen fixture is byte-identical to the historical example: SHA-256 `ab86e96b682f0b2379e5b97e9a1540f41a127dc5f826572de3006e814365ef01`. Evidence: `check review-B-frozen-provenance: 0 implementation/check-review-B-frozen-provenance-1792285671151-4154947.log` (read back).
- Read the status skill's documented entry point, affected wrapper processes and runbook, plus skills/hooks area entries via docs/reference-index.md. Documented behavior changes are the frozen read surface, teardown display and direct-mode handoffs. Refresh-failure guidance preserves the committed teardown result, reports its own code and forbids repeating teardown. F1 is the remaining documentation defect. No AREA.md or lesson removal is in the diff.
- Read back the implementation's kept logs using absolute leaf paths. `check status-fixtures: 0 implementation/check-status-fixtures-1792285547287-4018641.log` reports 51 cases. `check frozen-admission: 0 implementation/check-frozen-admission-1792285550827-4019310.log` reports 4 passing cases. `check shutdown-proof: 0 implementation/check-shutdown-proof-1792285561996-4025610.log` reports every shutdown and negative step passing, including invalid refresh. `verify cheap: 0 implementation/check-cheap-1792285598535-4031485.log` records the required checks run.
- Those runs follow the plan's commands. Status fixture code/helpers were unchanged after its green run, wrapper/admission inputs were unchanged after their green run, and the final shutdown-proof correction was included in its green run and the subsequent verify. No runner, package, lockfile or planned check was skipped, filtered or disabled in this diff. Required checks were not rerun without a code change or missing receipt. The targeted wrong-binding probe addresses F2 and does not replace verify.
- Before the dependency-using probe, setup passed: `check review-B-setup: 0 implementation/check-review-B-setup-1792285673838-4156327.log`.
- Existing proof supports criteria 2-5's runtime outcomes, subject to F1's wrapper contract. F2 prevents accepting criterion 1. The real frozen consumer acceptance remains outside this leaf as design requires, with #194 open.
- Relative implementation log paths initially returned `nomatch` from this worktree. Absolute paths under the supplied leaf resolved successfully. No verification evidence was lost.

## Test-Change trailers

Inspected every trailer in base..HEAD against the changed-file rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`:

1. `e35f0961d`: `run-fixtures.ts` adds synthetic frozen, removed-persona and six-field negatives, citing criteria 1-2. These are added cases, with F2 above concerning their sufficiency.
2. `e35f0961d`: `test/fixtures/frozen-0-5-0.network-config.json` cites the shipped `3a60ccc27^` example and criterion 1. Provenance matches exactly.
3. `e35f0961d`: `shutdown-proof.ts` adds real status refresh, path/suppression and invalid-config cases, citing criteria 3-4. Existing teardown assertions remain.
4. `e35f0961d`: wildcard `test/fixtures/** network-config.json` cites six fields/personas for criteria 3-4. `5d426acbf` supplies each exact existing path separately: `test/fixtures/shutdown-proof/network-0-2-0/network-config.json`, `test/fixtures/shutdown-proof/network-0-3-0/network-config.json`, and `test/fixtures/teardown-fixture/network-config.json`, all under `admin-satellite-network-decommission`. The edits add fields needed by the new status reader while retaining teardown inventory values. No old expectation is removed.
5. `e35f0961d`: new `frozen-status-admission.test.ts` cites direct admission, blueprint refusal, retired-name resolution and wrapper command presence, criterion 5. Admission exercises the real hook. Literal `--mode direct` presence is permitted command checking but does not prove the meaning of every handoff instruction, as F1 shows.
6. `6ade8815c`: existing `shutdown-proof.ts` expectation correction cites the observed failed worker run and atomic writer's actual `STATUS.html.tmp.<uuid>` names. The correction scans for actual temporary files rather than awaiting a nonexistent path. The writer source supports this correction and the final proof reran afterwards.

No reusable Nits or operator actions remain. Verdict: **fix**, request `check.repair`.

## check.repair: 2026-10-18

Read both initial reviews for `6ade8815c2a4b60daf6e2ee79e2e61a6490b84bd`. A has no Fixes. B's F1 is repaired in `ef6fddffe4e993270d3efc2727bb2dea1b0fe2af` (`fix(satellite): draft teardown handoffs in direct mode`). The three shutdown wrappers now specify `--mode direct` on their teardown handoff as well as their status refresh. No runtime, fixture or test was changed.

Before: each teardown instruction said to draft with `handoff-resolver.ts` without choosing a mode. After: that same instruction says to draft using `--mode direct`. Reviewed all three lines for meaning and retained the refresh-failure guidance. Before evidence: `check repair-B-context: 0 implementation/check-repair-B-context-1792285744785-10266.log`. After evidence and dedicated F1 commit: `check repair-B-F1-commit: 0 implementation/check-repair-B-F1-commit-1792285751289-12517.log`. Both logs were read back with `akrogon log` using absolute leaf paths.

The changed wrapper inputs trigger criterion 5's planned proof. After the configured locked setup, `bun test ./.claude/hooks/tests/frozen-status-admission.test.ts` passes 4/4 on the repaired head: `check repair-B-frozen-admission: 0 implementation/check-repair-B-frozen-admission-1792285754495-13859.log` (read back). This proof predates B's repair and was not written by B. Criteria 1-4's runtime inputs are unchanged, so their prior green runs are retained, with criterion 1's F2 proof defect still open. No external resources or live operations were used. The worktree is clean.

### Handed to A

- F2: correction of an existing test expectation is excluded from B's repairs by check-issue. Criterion 1's existing `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts` runner needs assertions binding each business name and deployment ID to its own rendered site card, plus the recorded wrong-root swap turning that case red and the correct binding green. The existing runner and private-copy probe suffice. No machinery or external authorization is missing.

`akrogon verify` passed on committed head `ef6fddffe4e993270d3efc2727bb2dea1b0fe2af`: `verify cheap: 0 implementation/check-cheap-1792285783140-14059.log` (read back with `akrogon log`). No merge checks were run. No operator actions or reusable Nits remain. Request `check.fix` for F2.

## check.review re-check: 2026-10-18

Verdict: **ready**. Prior reviewed base/head: `99543924cacc11e2309d0a0a41d8b70a02b46e71` / `6ade8815c2a4b60daf6e2ee79e2e61a6490b84bd`. Handed-off base/head and current reviewed head: `214021e271be66c6164098ff7efb8f7bdd722720` / `25481d5233f8073d1b626064dc291c37e7cc83bd`.

Computed `git range-diff 99543924c..6ade8815c 214021e27..25481d523` myself. All five originally reviewed commits are unchanged (`=`). The only added commits are F1's rebased `70dd08510` and F2's `25481d523`. Reviewed those additions, including the three wrapper instructions and the test assertion change. No conflict resolution changed an earlier patch. Evidence: `check recheck-B-range: 0 implementation/check-recheck-B-range-1792285891714-74232.log` (read back).

- F1 resolved: all three teardown handoff instructions now select `--mode direct`, and their separate refresh instructions retain the error-code and no-repeat guidance. The rebased patch preserves B's accepted repair.
- F2 resolved: `FROZEN_0_5_0_NETWORK` now locates the card by its exact site ID and checks that card's business name and deployment ID before its closing `</details>`. Compared this boundary with the real renderer, which produces one non-nested details element per site. The config-byte and no-partial checks remain. The changed existing expectation's `Test-Change:` trailer names the exact `run-fixtures.ts` path, brief criterion 1 and review F2. This is a supported correction of the prior whole-document assertion. All older trailers retain the judgments already recorded above.

Read the kept evidence with `akrogon log` using absolute leaf paths:

- `check wrong-binding-break: 1 implementation/check-wrong-binding-break-1792285831705-44412.log`: the deliberate root swap makes `FROZEN_0_5_0_NETWORK` fail. Other identity-sensitive cases also fail in that deliberate break. This is intended red evidence, not a failing required check on the accepted head.
- `check status-fixtures: 0 implementation/check-status-fixtures-1792285835454-45759.log`: the restored correct binding passes all 51 cases, including the strengthened frozen assertion, removed-persona case and field negatives.
- `check frozen-admission: 0 implementation/check-frozen-admission-1792285840170-48433.log`: 4/4 pass on the handed-off head.
- `check shutdown-proof: 0 implementation/check-shutdown-proof-1792285841483-48651.log`: all shutdown/abort and invalid-refresh steps pass, with resolved reader paths recorded.
- `verify cheap: 0 implementation/check-cheap-1792285870893-50417.log`: required checks passed after the final test edit on `25481d523`.

The planned commands were used and evidence follows the final assertion edit. No planned test, runner or configuration was skipped, filtered or disabled. No additional rerun is needed. No documented runtime behavior changed in F2, and F1's documentation now matches the direct-mode decision. No AREA.md or lesson file changed in the repair. No new defect, Nit or operator action was found. Both initial findings are closed. No code changes or commits were made during this re-check. Request `merge`.

## merge: 2026-10-18

Attempt `ed813765-e202-46db-bfb9-4622b3c18afc`, no members. Applied top and tested head: `5d255da16d2296661ba7e3fe72b36a18c56e8353`, built on `5319be6502399d03d1aa668cfd3b963a0cb1afb2`. Worktree clean. B did not fetch, rebase or commit. Computed `git range-diff 214021e27..25481d523 5319be650..HEAD`: all seven reviewed commits are unchanged. Completion owner is the standalone frozen-status-read issue; read its ISSUE.md and the leaf brief. Evidence: `check merge-B-owner: 0 implementation/check-merge-B-owner-1792311149647-2145364.log` (read back).

`akrogon verify --attempt ed813765-e202-46db-bfb9-4622b3c18afc` passed on the exact applied top. Configured `merge_covers: [cheap]` is covered by the full merge check: `verify verify: 0 implementation/check-verify-1792312026588-2143597.log`, read back with `akrogon log`. The full suite, including browser captures, completed green. No advisory failures, mechanical repairs, operator actions or live fixtures were required. Real frozen consumer acceptance remains outside this leaf as the brief/design state.
