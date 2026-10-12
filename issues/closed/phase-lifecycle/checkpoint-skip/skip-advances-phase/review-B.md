# Review B — 2026-10-12

Verdict: **fix**
Base: `9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3`
Reviewed head: `ead3c87a4d19f9dae561e00b25d4a7a436a52990`
Initial blind review. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No code was changed or committed.

## Fixes

### F1 — Unknown phase fields bypass validation on the blueprint this leaf changes

Source: editing `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`, which has no `_schema_version`, through the existing frontmatter-validation boundary. Replace its `approval_required: true` with the misspelling `approval_requred: true`.

Trace: `validateYamlFrontmatter` invokes `validateFrontmatter`, whose legacy-version return precedes the new unknown-phase-key loop. The real blueprint with the typo returns `allowed: true`, with a compatibility warning. Adding a current `1.0.2` schema pin to the same content returns `allowed: false` and `phases[3].approval_requred: unknown phase field`. `normalizePhase` reads only `phase.approval_required === true`, so the accepted typo becomes false.

Consequence today: an ordinary edit can silently remove the approval-only protection from backlink-review, allowing SKIP into backlink-promote. This misses D5 and the design's requirement that unknown/misspelled phase fields fail validation at write time. The compatibility path also skips type validation of the new field. No committed test exercises the new unknown-key rejection against an unpinned or older-version blueprint.

Evidence: `implementation/review-B-validator-probe.log`, exit 0, records the real-content boundary probe. The current-pin comparison was also run during review and rejected the typo. Fix the validation boundary so this requirement is effective on supported blueprint content, and add a regression at that boundary.

### F2 — SKIP does not reject a gate from a previous phase entry

Criterion: brief criterion 3 requires refusal with unchanged state when the gate does not match the current phase **and entry**. D1 and the binding design also require an entry-bound checked transition.

Trace: `resolveGateTransition` checks blueprint, phase index and phase name, then `advanceFromChecked` only checks that `phase_entered_at` exists. Neither compares the live gate with that entry. `CheckpointGateState` carries `createdAt`, but no captured phase-entry identity.

Criterion reproduction: reuse the existing `checkpoint-skip.test.ts` mismatched-gate case with a gate matching `BP`, `worker_gate`, index 0, and `createdAt: readState().phaseEnteredAt - 1000`. This gate necessarily predates the current entry. The real UserPromptSubmit SKIP hook advances from worker_gate to manual_gate instead of refusing. `implementation/review-B-stale-entry-probe.log` records the failed unchanged-phase assertion, exit 1.

Consequence: the named stale-entry refusal outcome is not implemented, and the skipped outcome is recorded against the current entry even though the gate predates it. This is a criterion failure, not a claim that the handcrafted fixture demonstrates a production entry point. Bind gates to their actual phase entry and verify the bound entry before resolving. Keep approval behavior exclusions in mind when correcting the plan/shared contract. Add a regression for this criterion.

## Verification

- Read brief, plan, design, report, affected hook/workflow area entry points, phase-lifecycle.md, interaction-checkpoints.md, invoke-contract.md, schemas, and real backlink blueprint. Reviewed the full 19-file diff. No AREA.md changes or lesson removals occur. The changed behavior is documented as an advancing waiver with approval-required refusal.
- Validated stored check evidence: parity, contracts, test, test_changed, cheap exit successfully. Final selftest log `check-selftest-1791828671746-2008452.log` ends with 3730 pass, 0 fail and contains the final checkpoint-skip, step-commit and validator cases. The earlier schema-pin failures have a cause in the leaf and were corrected, so no unrelated-red comparison is needed.
- The latest test edits are the validator fixture pins at reviewed head. The final selftest ran afterward. Product code is unchanged since the successful cheap/typecheck evidence. No planned suite was removed, filtered or disabled in the implementation.
- Ran the configured setup under the git installation lock, then a temporary copy of the real SKIP suite with absolute imports and one stronger assertion: after draining the existing batch notice, hook-state remains equal across the deliverable refusal. All 7 cases passed, 57 assertions. Evidence: `implementation/review-B-refusal-probe.log`. Temporary scripts and fixture roots were removed.
- The stale-entry probe is a separate targeted criterion reproduction derived from that temporary suite. It changes only the mismatched-gate fixture to the matching-name/index, older-entry case described in F2. No configured check was rerun solely to repeat existing evidence.
- The report contains base-red evidence for the initial behavior. It does not record the design's deliberate-break proofs for criteria 2–7. The missing stale-entry case is material and accounted for in F2. Repair verification should include current proof of each named outcome.

## Test-Change trailers

Read the installed akrogon `src/test-files.ts` path rule. All changed test files match it. Trailers in base..HEAD:

| Commit | Path | Cited source and judgment |
|---|---|---|
| 62ace024d | .claude/hooks/tests/step-commit-baseline.test.ts | Adds C3c/C3d, changes no old expectation. Accepted. |
| ad2a50aad | .claude/hooks/tests/hook-state.test.ts | Binding design removes the override flag path. Deletes three tests of the removed mechanism. Accepted. |
| ad2a50aad | .claude/hooks/tests/checkpoint-skip.test.ts | Drops override:null literals because gate type loses the field. Accepted. |
| 4317748b3 | .claude/hooks/tests/checkpoint-skip.test.ts | Real admission auto-creates outputs.deliverable_dir. Uses top-level deliverable_dir to exercise an actual verification failure. Accepted. |
| ead3c87a4 | .claude/hooks/tests/phase-decomposition-rules.test.ts | Schema 1.0.2 makes pinned 1.0.1 fixtures legacy and bypasses their tested enforcement. Updates fixture pins, retains expectations. Accepted. |
| ead3c87a4 | .claude/hooks/tests/validate-yaml-frontmatter.test.ts | Same schema compatibility source. Updates fixture pins, retains expectations. Accepted. |

## Operator actions

None.

## check.repair — 2026-10-12

Repair head: `f786ef9c0` (prior reviewed head `ead3c87a4`). Read both initial reviews. A has no Fixes. Its Nits do not expand this repair.

### F1 repaired

- Reproduction commit: `b293eef41`. Adds one boundary regression using the real backlink blueprint with `approval_requred`, exercising absent, older and current schema pins while retaining valid-content checks. No existing expectation is changed. Test-Change trailer cites F1 and the real blueprint edit.
- Before fix: `bun test ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts` gives 15 pass / 1 fail, because the unpinned typo returns allowed:true. Log: `implementation/repair-B-F1-red.log`.
- Fix commit: `f786ef9c0`. Moves the phase-key validation before the compatibility return and processes errors before compatibility warnings. Unknown fields are rejected once for all schema versions; known legacy phase fields still use compatibility mode.
- After fix: the same command gives 16 pass / 0 fail, including all three schema-pin variants. Log: `implementation/repair-B-F1-green.log`.
- Direct planned criterion suites: `bun test --isolate ./.claude/hooks/tests/checkpoint-skip.test.ts ./.claude/hooks/tests/step-commit-baseline.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` gives 25 pass / 0 fail. Log: `implementation/repair-B-criteria.log`. These existing suites cover criteria 1–7 as originally mapped. F2's stale-entry refusal remains unresolved.

### Handed to A

- **F2:** plan correction required. D1 claims gate/entry matching but specifies no captured entry identity or gate-creation changes. The plan must define that missing step across gate creation, resolution and tests, and reconcile the design's exclusion of approval-semantic changes. B cannot edit plan/design, so no F2 code or test was changed. The existing failed criterion reproduction remains in `implementation/review-B-stale-entry-probe.log`.

No operator action remains. No reusable Nit is held by B.

### Configured checks at repair head

Every command uses `akrogon run-check --name <name> -- sh -c '<locked configured setup> && akrogon guard own-modules && sh -c <script>'`, with configured setup `bun install --frozen-lockfile --backend=copyfile` under `git rev-parse --git-path akrogon-install.lock`.

| Name | Script | Result / log |
|---|---|---|
| parity | bun run hooks:parity | exit 0; check-parity-1791829079141-2083052.log |
| contracts | bun run contracts:verify | exit 0; check-contracts-1791829079521-2083494.log |
| test | bun run hooks:parity && bun run contracts:verify | exit 0; check-test-1791829080931-2083592.log |
| cheap | bun run framework:verify:cheap | exit 0; check-cheap-1791829103781-2089536.log |
| selftest | bun run hooks:selftest | first exit 1 at checkout guard despite 3731 passing tests; one retry exit 0, 3731 pass / 0 fail; check-selftest-1791829209965-2086466.log and check-selftest-1791829423997-2404977.log |

Selftest first-run failure had no plausible cause in the leaf diff. The concurrently running test_changed generated eight `.temp/homepage-variant-process/rendered-variant-review/` files observed by the checkout guard. Recorded `compare-B-selftest.json` before retry, then removed exactly those eight generated files and reran the same whole command after other checks completed. Green retry is inconsistent, with no base run. The material concurrency difference is recorded explicitly.

The first test_changed run exited 1 only for the unrelated browser playback unit `pause persistence observes the page re-entry callback inside the window` (`click did not pause the video`). First log: check-test_changed-1791829333677-2084078.log. Recorded compare-B-test_changed.json before its one identical whole-command retry; retry runs alone. No leaf file touches the playback test or its runner. No merge_checks command was run.

Test_changed retry: exit 0, all 138 scripts completed. Log: /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-lifecycle/checkpoint-skip/skip-advances-phase/implementation/check-test_changed-1791829666019-2471415.log. Comparison disposition: inconsistent. All configured checks are now green. F2 remains handed to A.

## check.review re-check — 2026-10-12

Verdict: **ready**
Prior reviewed base: `9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3`
Prior reviewed head: `ead3c87a4d19f9dae561e00b25d4a7a436a52990`
Handed-off base: unchanged `9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3`
Reviewed repair head: `da66df6ac117b389519399d4b9f70b659a07d110`

Scope: only `ead3c87a4..da66df6ac`, including B's F1 repair and A's F2 repair. The report records no branch refresh/rebase, so no range-diff is required. No product code or tests changed during re-check.

### Findings resolved

- **F1 closed:** phase-key validation precedes the legacy compatibility return, and the public validator handles errors before compatibility warnings. The boundary regression uses the real backlink blueprint and covers absent, old and current schema pins. Valid content remains accepted. This repair was already demonstrated red before / green after in B's repair evidence.
- **F2 closed:** gates carry `phase_entered_at`. Worker completion binds the checked live snapshot's entry. Manual entry and every production advancement/arming caller pass the same generated timestamp written to state.md. Same-entry re-arming stays idempotent. SKIP compares the stored entry with the current snapshot and refuses before progression or outcome writes. Approval keeps its existing resolution semantics. The appended plan correction defines the missing binding step. The new stale-entry regression passes at the final head.

No new blocking finding or reusable Nit is held. No operator action remains.

### Verification evidence

Read the appended plan correction and check.fix report, inspected every repair file and all arming callers, and followed the changed checkpoint documentation. No AREA.md or lesson removal occurs in the repair. The fixture-network script's signature update retains its behavior and is reachable through existing configured test_changed checks; no cheap check was stranded at merge.

The report's final runs postdate the last test/helper changes at da66df6ac. No planned suite or runner configuration was skipped, filtered or disabled. Stored final evidence:

| Check | Evidence under implementation/ | Outcome |
|---|---|---|
| parity | check-parity-1791830065718-2746324.log | exit 0 |
| contracts | check-contracts-1791830066108-2746780.log | exit 0 |
| test | check-test-1791830067494-2746864.log | exit 0 |
| test_changed | check-test_changed-1791830306039-2747329.log | exit 0, whole selected scripts |
| selftest | check-selftest-1791830388500-3007141.log | exit 0, 3732 pass / 0 fail |
| cheap | check-cheap-1791830396282-3073792.log | exit 0, hook typechecks included |

The final selftest log explicitly includes the F1 legacy-pin regression, F2 previous-entry refusal, normal SKIP advancement, step commits, manual-entry arming and same-entry re-arm. The repair report records F2 red on f786ef9c0 and green after the fix. All named outcome suites run through the planned selftest command. Existing successful evidence is current and leaves no concern requiring a rerun. `git diff --check ead3c87a4..HEAD` passed and the worktree is clean.

### Repair Test-Change trailers

- b293eef41: validate-yaml-frontmatter.test.ts adds the F1 real-blueprint regression. Accepted, no old expectation changed.
- 0fe9e1b8b: checkpoint-skip.test.ts adds the criterion-3 stale-entry regression. Accepted, no old expectation changed.
- da66df6ac: manual-gate-entry.test.ts supplies the entry required by the new signature and retains its same-entry idempotency assertion. Accepted.
- da66df6ac: step-commit-baseline.test.ts binds its no-output live gate to the fixture's existing phase_entered_at=1. Accepted, no assertion weakened.
- da66df6ac: satellite-network/test/run-fixture-network.ts supplies advancement.enteredAt to the changed arming signature. Accepted, no expectation changed.

No merge_checks run was rejected during this repair, so merge replay evidence is not required. Requesting merge with verdict ready.

## merge — 2026-10-12

Attempt: `45663524-ff78-413d-ac39-5f74cae71204`
Batch base: `9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3`
Applied top: `da66df6ac117b389519399d4b9f70b659a07d110`
Members: none. HEAD matches the applied top and worktree starts clean. No fetch, rebase or commit performed.

Refreshed AKROGON_BASE from config. All six leaf checks are in merge_covers. Required merge command: `'akrogon' 'run-check' '--name' 'verify' '--' 'sh' '-c' 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`.

Read checkpoint-skip ISSUE.md, its only leaf brief, and phase-lifecycle EPIC.md. The issue can close with this leaf, while the epic has other open issues. Completion context is held for any completion lines printed by the command.

Merge verify: exit 0 at applied top da66df6ac. Evidence: implementation/check-verify-1791830854418-3079229.log. The first merged --check call refused solely because verification generated an untracked Python __pycache__ folder. Removed that generated cache; no source changed and no check rerun is needed. Repeating the same attempt check on a clean worktree.

Merge ending: merged --check returned ok for attempt 45663524-ff78-413d-ac39-5f74cae71204. The subsequent merged call exited 0 and printed moved merged, epic complete phase-lifecycle, deployed 9ac6e93c798e..da66df6ac117. The command pushed the tested top and moved the epic under issues/closed/phase-lifecycle.
