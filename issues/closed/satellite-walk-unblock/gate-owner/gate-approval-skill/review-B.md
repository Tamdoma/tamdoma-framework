# Review B: gate-approval-skill

Date: 2026-11-01
Phase: check.review, initial blind review
Base: `96998448691a551a577187c5fa1bb36202e498c9`
Reviewed head: `169b8e394e4433b9349c215f95f2ebf532314554`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions. Reviewed the whole 14-file diff against the brief, design, plan, implementation report, and current callers. No code changed or commits created during this review.

## Criteria and contracts

| Criterion | Review result |
|---|---|
| C1 | Approve, A, and approved. all reach the same guard before resolution. The real blueprint is parsed and its manual gate armed through reconcileChecked. Each prompt leaves the gate awaiting_user, state.md byte-identical, and outcomes empty, with the owner named. |
| C2 | The persisted gate and transient unrun-phase skip target both carry approval_skill. The skip guard reads either target before verification or resolution. Both boundary cases pass. |
| C3 | approveSatelliteGate still uses the unrestricted resolver. The added case passes with the protected record, records both purchase caps and approved state, clears the gate, and advances. The existing purchase-approval case also asserts gate_opened_at. |
| C4 | Existing fieldless-gate approval tests still pass. The guards are conditional on the new field. Gates armed before the change retain the locked compatibility behavior. |
| C5 | The schema permits the new field. Non-string values are refused before legacy compatibility returns, covering unpinned, legacy, and current versions. The valid string case passes. |

Inspected all gate constructors: manual arming, transient skip target, completion-time arming, and the setCheckpointGate helper. Each copies the field. Effective-phase composition preserves baseline phase objects and normalizes extension phases through the updated parser. Existing gate readers, review/changes/stop handling, and resolver behavior retain their contracts. The completion-time copy has no dedicated behavioral test, as the plan explicitly records; inspection shows the direct copy and the configured typecheck passes. This leaves no brief criterion without a catching test.

Opened the changed behavior's documentation: phase-lifecycle.md, interaction-checkpoints.md, invoke-contract.md, validation.md, and the owning skill's SKILL.md, following reference-index.md and the hook/workflow area pointers. The three edited checkpoint pages describe the new generic approve/skip refusal. No AREA.md or index changes, lesson removals, runner changes, or disabled planned tests occur in this diff.

## Verification evidence

Reused current evidence instead of rerunning unchanged checks. All cited logs were read through `akrogon log`. Green proof runs follow the latest changes to their tests, fixtures, and product inputs. The implementation report uses the commands named in plan.md, with no proof-command correction.

- E1: C1/C2, 5 pass, 0 fail. `check approval-skill-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-approval-skill-tests-1793516758535-1296703.log`
- E2: C3, 22 pass, 0 fail. `check resolve-gate-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-resolve-gate-tests-1793516765625-1301995.log`
- E3: C4, 15 pass, 0 fail. `check checkpoint-skip-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-checkpoint-skip-tests-1793516763479-1299824.log`
- E4: C5, 20 pass, 0 fail. `check frontmatter-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-frontmatter-tests-1793516735686-1270673.log`
- E5: Required configured checks, including schema-version and type checks. `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-cheap-1793516795187-1308486.log`. Completed leaf verify receipt `2ddef20a-9f84-467d-9689-d9fce5029775` names the reviewed head, setup exit 0, cheap exit 0, and end time 2026-11-01T07:06:35.190Z. Receipt and unchanged head read-back: `check review-B-final-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-review-B-final-evidence-1793516913875-1401143.log`.
- E6: Recorded fail-before evidence read back: `check approval-skill-tests: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-approval-skill-tests-1793516260624-890289.log` shows all five cases red, including the real transient skip advancing to purchase. `check frontmatter-tests: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-frontmatter-tests-1793516265779-892163.log` shows the new field cases red. C3 preservation has a recorded deliberate resolver break: `check resolve-gate-tests: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-resolve-gate-tests-1793516292533-910361.log`, failing because the owner could no longer clear the gate.

Review inspection commands with exit 1/2 were searches with no matches or guessed nonexistent inspection paths, not test/check failures. They do not alter the completed configured verification result.

## Test-Change audit

Applied the installed command's `src/test-files.ts` path rule to `<base>..HEAD`. All changed existing test files have trailers; the new checkpoint-approval-skill.test.ts requires none. Exact trailers:

T1, `bbc2d01be6f89dcb963788745e1348722bee173f`:

```text
Test-Change: .claude/hooks/tests/resolve-gate.test.ts adds 'approveSatelliteGate resolves an armed approval_skill gate, records caps, and advances the phase'; no existing expectation changed
Test-Change: .claude/hooks/tests/validate-yaml-frontmatter.test.ts adds approval_skill schema cases (non-string refused at every _schema_version, string validates); no existing expectation changed
```

Accepted: these add C3/C5 cases without changing existing expectations or fixtures.

T2, `52dbb789d4811da9c0a389b46aa7317618f19cc9`:

```text
Test-Change: .claude/hooks/tests/validate-yaml-frontmatter.test.ts schema bump to 1.0.4 made the 1.0.3 fixture pins legacy and skipped the refusal paths they assert; repinned to 1.0.4, no expectation changed
```

Accepted: the actual schema bump changes the validator's current-version boundary. Repinning preserves the existing extension_points/project_binding refusal assertions and current-pin coverage; it does not weaken an expectation. E4 runs after this correction. No old assertion or regression case was deleted.

## Disposition

Ready for merge from slot B. No reusable Nit remains to record as a lesson. Aggregate phase movement belongs to `akrogon phase` after both blind verdicts.

## Merge pass 2026-11-01: rejected verification

Attempt: `84905df8-eef6-48e6-96b4-0345af74d494`
Rebase target: `4256d3ca732e2a2ffdf89e0d013c4a5c304f4be3`
Tested/rejected head: `186e7659584f4a484831cb44a4bb6f620eba4639`
Red merge run: `159b84c0-2ed4-43d0-afa2-1fecaed57ab7`

The command applied the rebase. B did not fetch, rebase, edit code, or commit. Independent range-diff of the prior reviewed range against the handed-off range shows all four commits unchanged (`=`), and the worktree is clean. Evidence, read back with `akrogon log`: `check merge-B-rebase: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-merge-B-rebase-1793520063284-3324556.log`.

The command ran `akrogon verify --attempt 84905df8-eef6-48e6-96b4-0345af74d494`. Its receipt records setup exit 0 and configured command `bun run framework:verify` exit 1, completed at 2026-11-01T08:00:34.800Z. Kept output, read through `akrogon log`: `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-verify-1793520033990-3131469.log`.

### F1: schema bump leaves current-version validation fixtures legacy

Source: the required merge check runs `.claude/hooks/tests/phase-decomposition-rules.test.ts` through `hooks:selftest`. Its fixtures in cases 10, 11, 12, 13, and 16 still declare schema 1.0.3. This leaf bumps blueprint.schema.yaml to 1.0.4. The validator consequently returns from compatibility mode before the required-field, inputs-type, and parallel-with checks.

Consequence today: five real tests fail because invalid phases are allowed where their assertions require refusal. This blocks the configured merge check. The failures are:

- F1a: `10. Invalid parallel-with target is blocked by validator`.
- F1b: `11. Phase missing name is blocked`.
- F1c: `12. Phase missing skill is blocked`.
- F1d: `13. Phase missing checkpoint is blocked`.
- F1e: `16. Phase inputs scalar is blocked`.

Representative kept failure:

```text
error: Invalid parallel-with should be blocked
Expected: false
Received: true
```

Narrow reproducing command for A, from this worktree:

```sh
akrogon run-check --name phase-decomposition-tests -- bun test ./.claude/hooks/tests/phase-decomposition-rules.test.ts
```

Correct the fixture/version mismatch while preserving the refusal assertions, citing the schema bump as the source and adding the required Test-Change trailer. This is the same mechanism already corrected in validate-yaml-frontmatter.test.ts during implementation. Reproduction and repair evidence belong to A's check.fix pass. No retry/known-red exemption applies to the rejected merge command because F1 has a direct cause in this leaf's diff.

### F2: approval fixtures have aged beyond their audit TTL

The same merge output also records four failures in `test:satellite-update-discard` (`bun test --isolate ./.claude/skills/admin-satellite-discard/test/`): discard-envelope invalidation, successful intent approval, failing review-envelope refusal, and missing-caps refusal. Their shared fixture seeds `network_audit_completed_at` from `FIXTURE_NOW = '2026-10-01T12:00:00.000Z'`; its approval CLI uses the current clock. On 2026-11-01 the 30-day TTL expires before those cases reach their intended branch.

Representative kept error:

```text
SATELLITE_APPROVAL_STALE_AUDIT: network_id=discard-fixture-2026-q4 completed_at=2026-10-01T12:00:00.000Z ttl_days=30
```

The shared fixture and approval script are untouched by this leaf. This is an additional observed red, not a proven base red: no completed base reproduction is held, no known-red exemption is claimed, and no issue was filed. A should reproduce the failing cases with the narrow command:

```sh
akrogon run-check --name satellite-discard-approval-tests -- bun test --isolate ./.claude/skills/admin-satellite-discard/test/discard-update.test.ts ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts
```

Source inspection for F1/F2, read back through `akrogon log`: `check merge-B-schema-fixtures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-merge-B-schema-fixtures-1793520092997-3326695.log`.

### Merge disposition

Rejected before merged --check or push. Hand the red configured merge check to A through check.fix under the merge-issue Shared endings rule. After repair, evidence must identify this rejected base/head, show the narrow reproduction red before the repair, and record the rerun commands, base/head, and passing results. No code or test expectations were changed by B in this pass.

## Re-check 2026-11-01 after check.fix

Verdict: **ready**. No new Fix, Nit, or operator action.
Base: `4256d3ca732e2a2ffdf89e0d013c4a5c304f4be3`.
Prior reviewed/rejected head: `186e7659584f4a484831cb44a4bb6f620eba4639`.
Reviewed repair head: `90d239b1a5282c241110eacd81cf777c6309db11`.

Independently computed:

```sh
git range-diff 4256d3ca732e2a2ffdf89e0d013c4a5c304f4be3..186e7659584f4a484831cb44a4bb6f620eba4639 4256d3ca732e2a2ffdf89e0d013c4a5c304f4be3..90d239b1a5282c241110eacd81cf777c6309db11
```

All four earlier commits are unchanged. The only addition is `90d239b1a5`, changing eight schema pins in phase-decomposition-rules.test.ts from 1.0.3 to 1.0.4. No assertions, production code, runner configuration, or test selection changed. No documented behavior changed; the hook area and phase-lifecycle documentation were reopened. No AREA.md or lesson changes occur in the repair.

### Earlier findings

F1 resolved. All eight current-version fixtures now reach the intended validation rather than the legacy early return. The actual schema bump is the source justifying the fixture changes. The five refusal assertions remain intact. The exact narrow command recorded in the merge handoff and replayed by A is:

```sh
bun test ./.claude/hooks/tests/phase-decomposition-rules.test.ts
```

The implementation report identifies the rejected merge command, base/head, its failing cases, the repair commit, and the narrow green rerun. Read-back confirms red on the rejected head (10 pass, 5 fail) and green after the fixture edit (15 pass, 0 fail). The repaired test has no later edits. This is a fixture correction, with no product repair or proof-command correction.

F2 remains an unrelated base failure, now reproduced and filed by A as [#521](https://github.com/Tamdoma/tamdoma-framework/issues/521). Read both completed head runs and the completed base run: each runs 16 real tests across two files, with the same four named failures and the same expired audit timestamp. The compared base is 4256d3ca and the repaired head is 90d239b1a5. The command is:

```sh
bun test --isolate ./.claude/skills/admin-satellite-discard/test/discard-update.test.ts ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts
```

Those fixture/approval inputs are unchanged by the repair, and the failures match the rejected merge output. The issue was independently read through the GitHub connector after local gh returned HTTP 401. No operator intervention is needed for this review. No duplicate filing or extra base run is needed.

### Evidence and verification scope

All listed logs were read through `akrogon log`.

- E7: repair range, exact diff, trailer, and receipt. `check recheck-B-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-recheck-B-repair-diff-1793520398484-3522334.log`.
- E8: F1 red. `check phase-decomposition-tests: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-phase-decomposition-tests-1793520195671-3367736.log`.
- E9: F1 green. `check phase-decomposition-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-phase-decomposition-tests-1793520201818-3377233.log`.
- E10: F2 head and retry, both exit 1. `check satellite-discard-approval-tests: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-satellite-discard-approval-tests-1793520213405-3384667.log` and `check satellite-discard-approval-tests: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-satellite-discard-approval-tests-1793520220398-3398847.log`.
- E11: identical F2 base failures. `check satellite-discard-approval-tests-base: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-satellite-discard-approval-tests-base-1793520280410-3473932.log`.
- E12: current configured leaf checks. `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-cheap-1793520248597-3409256.log`. Completed receipt `1edc9a73-08e1-4c6b-8120-0e3b78ef900f` names the full repair head, setup 0, cheap 0, and end time 2026-11-01T08:04:08.613Z.

The receipt is green for configured leaf checks. The report's phrase “the full suite ran clean on head” is not supported by that receipt: it ran cheap, not hooks:selftest or the whole merge suite. Acceptance rests on the actual narrow repair proof plus the current leaf receipt. The full merge command has not been rerun green on the repair head; its required receipt and any known-red comparison still belong to the next merge attempt. No done-criterion proof input changed in this repair, so earlier C1–C5 evidence remains applicable.

### Repair Test-Change audit

T3, `90d239b1a5282c241110eacd81cf777c6309db11`:

```text
Test-Change: .claude/hooks/tests/phase-decomposition-rules.test.ts schema bump to 1.0.4 made the 1.0.3 fixture pins legacy and skipped the refusal paths they assert; repinned to 1.0.4, no expectation changed
```

Accepted under the test-file path rule. It cites the real schema change and preserves all refusal assertions. Earlier T1/T2 trailers and their judgments remain unchanged. No reusable Nit remains to record. Request merge with verdict ready.

## Merge attempt dc92dccb, 2026-11-01

Attempt: `dc92dccb-2d7a-4e41-b627-63bb17931af3`.
Rebase target/compared base: `49217fd227e9d045edc986e0b3de13a146c63a54`.
Tested/rejected head: `a089ff6a21c8f29950323257961dc3a18d512eb2`.

Independent range-diff from the prior reviewed range (4256d3ca..90d239b1a5) to the handed-off range (49217fd2..a089ff6a) shows all five commits unchanged. No code changes, commits, fetch, or manual rebase by B. Worktree remains clean. Read-back evidence: `check merge2-B-rebase: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-merge2-B-rebase-1793522796639-668127.log`.

### Verification results

All completed command logs below were read with `akrogon log`. The configured command in each receipt is exactly `bun run framework:verify`.

- E13: initial command-owned merge run `c02bc26c-7b6f-4902-9589-39bc15b15061`, on rejected head, exit 1. Only the four F2 audit failures were red. `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-verify-1793522769984-461555.log`.
- E14: required unchanged-head retry, `akrogon verify --attempt dc92dccb-2d7a-4e41-b627-63bb17931af3`, run `ceb9f456-7152-406e-8b47-153cf2e374ef`, exit 1. Same four F2 failures plus F3 below. `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-verify-1793523054203-668310.log`.
- E15: `akrogon verify --attempt dc92dccb-2d7a-4e41-b627-63bb17931af3 --known-red`, exit 1, ending `verify known-red a089ff6a21c8f29950323257961dc3a18d512eb2: fail`. It reused the completed red head and ran the full configured command on the compared base as run `2aa65ca1-3675-41b1-92db-3266f144ee65`. Base setup 0, command 1, completed 2026-11-01T08:56:20.544Z. `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-verify-1793523380175-854105.log`.

F1 remains resolved in the full merge runs. F2's four real test names and expired timestamp match on head and base, with complete runner summaries of 46 pass / 4 fail across 50 tests in seven files. The unchanged fixture's audit timestamp is 2026-10-01T12:00:00.000Z and the approval CLI still compares it to the current clock under a 30-day TTL.

### F3: capture settle-bound test fails on retry but passes on compared base

The configured merge command runs the real `test:cf-workers-deploy` suite. Its test `capture enforces its settle bound while a load handler blocks page tasks`, in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10242`, failed on the head retry at its elapsed-time assertion:

```text
Expected: < 1800
Received: 2336
```

The suite completed with 574 pass / 1 fail across 575 tests in 11 files. On the compared base the exact test passed in 552.83 ms. This test and capture implementation are outside the leaf diff; no causal link to approval_skill is established. It is an unresolved configured-check failure, not a claim that the leaf introduced a capture defect.

Judgment: the base comparison establishes F2, but does not cover F3. The known-red exit is nonzero and B does not accept a passing merge receipt. No timing-threshold correction, extra full rerun, or unrelated product repair was made. A should reproduce with the smallest failing test command:

```sh
akrogon run-check --name capture-settle-bound -- bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture enforces its settle bound while a load handler blocks page tasks'
```

Any later correction must preserve the test's actual capture bound and carry the required test-change source. Record narrow red/green or inconsistent evidence without claiming this base run reproduced F3.

### Lifecycle filing and disposition

Used seed-issue's lifecycle filing read-only check. Root akrogon.yaml routes to Tamdoma/tamdoma-framework. GitHub connector lookups searched that repo's filing account reports created since 2026-10-30 (limit 15) and `SATELLITE_APPROVAL_STALE_AUDIT` (limit 8), both states. Both returned #521. Its open body covers the same fixed-date fixture, four failing cases, and TTL error. No duplicate issue, comment, or other mutation was sent. F3 is not filed as a base red because the completed base run passed it.

Last operation: found report https://github.com/Tamdoma/tamdoma-framework/issues/521
Next: none existing report found

Gathered all eight epic leaf briefs for completion context. Merge is rejected before merged --check or push. Under merge-issue Shared endings, a failing known-red exit routes this attempt to check.fix. A receives the exact configured command, compared base and rejected head, logs, and narrow F3 reproduction above. No operator action is required.

## Re-check 2, 2026-11-01

Verdict: **ready**. No new Fix, Nit, or operator action.
Base: `49217fd227e9d045edc986e0b3de13a146c63a54`.
Prior rejected and current reviewed head: `a089ff6a21c8f29950323257961dc3a18d512eb2`.

The repair diff is empty. Independently ran range-diff from 49217fd2..a089ff6a to the handed-off range: all five commits are unchanged. Worktree is clean. No test, helper, fixture, runner, production input, or trailer changed. T1/T2/T3 judgments remain applicable, with no new Test-Change trailer required. No documented behavior changed; reopened phase-lifecycle.md. No AREA.md or lesson changes.

F3 disposition: **inconsistent**. A replayed the narrow command supplied in the merge handoff on the rejected head:

```sh
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture enforces its settle bound while a load handler blocks page tasks'
```

It passes the actual test in 565.31 ms, with six assertions, 1 pass, 0 fail. Its filtered scope is the one failing test, not a replacement for the merge suite. E14 preserves the red source (2336 ms against the 1800 ms assertion); both logs were read. No assertion was weakened and no product repair or proof-command correction occurred. The narrower green retry resolves the unrelated red under the check.review retry rule. It establishes inconsistent execution, without establishing the underlying timing cause or proving the absence of a capture defect. Do not file F3 as a base red.

F1 stays resolved. F2 remains the four matching base failures already recorded under #521, with its completed head/base evidence held from the merge pass. Nothing in this pass changes their verification status or claims a green merge receipt.

### Current evidence

- E16: independent range-diff, unchanged head, clean tree, and current receipt. `check recheck2-B-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-recheck2-B-diff-1793523573505-1101794.log`.
- E17: F3 green retry, read back through akrogon log. `check capture-settle-bound: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-capture-settle-bound-1793523507733-1037605.log`. Its red source is E14, also reread this pass.
- E18: configured leaf checks, read back through akrogon log. `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-cheap-1793523543107-1037921.log`. Completed receipt `3de6ed8c-3890-49b3-aaec-35f826df3779` names the reviewed head, setup 0, cheap 0, and end 2026-11-01T08:59:03.110Z.

The report records the rejected merge/base/head, failure, and narrow retry. Its final claim that cheap includes hooks:selftest is incorrect: the actual command is `bun run framework:verify:cheap`, and that receipt runs leaf checks only. Full merge verification remains required in the next merge attempt. The supporting evidence above is sufficient for this review disposition without relying on that claim. Original done-criterion inputs are unchanged, so earlier C1–C5 proof remains applicable. No additional rerun, code change, or reusable Nit is needed in this pass. Request merge with verdict ready.

## Merge attempt 1c4caea6, 2026-11-01

Attempt: `1c4caea6-d0df-459f-b61a-8cc5175697b6`.
Base: `49217fd227e9d045edc986e0b3de13a146c63a54`.
Tested head: `a089ff6a21c8f29950323257961dc3a18d512eb2`.
The applied top, reviewed head, and worktree are unchanged and clean. No code edits, commits, fetch, or manual rebase by B. Reopened the brief, design, plan, report, reviews, current checkpoint docs, and all eight epic leaf briefs. Existing trailer judgments remain valid.

### Verification and judgment

The configured command is `bun run framework:verify` throughout. All logs below were read through `akrogon log`.

- E19: initial run `d1c33273-0fb9-4b4c-bcf9-307966663b4d`, head exit 1. Only F2's four audit failures. `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-verify-1793524886409-1605413.log`.
- E20: unchanged-head retry `akrogon verify --attempt 1c4caea6-d0df-459f-b61a-8cc5175697b6`, run `edff9a5f-c078-445a-8d8d-cf3d95fea0e7`, exit 1. Exactly the same four failures, no additional red test. `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-verify-1793525470448-1905797.log`.
- E21: `akrogon verify --attempt 1c4caea6-d0df-459f-b61a-8cc5175697b6 --known-red`, **exit 0**, ending `verify known-red a089ff6a21c8f29950323257961dc3a18d512eb2: pass`. It compares E20 with base run `65ae93e9-3cb1-4567-bf44-2d5e19d17cae`, setup 0, configured command exit 1, completed 2026-11-01T09:35:39.765Z. `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/gate-owner/gate-approval-skill/implementation/check-verify-1793525739391-2091401.log`.

B agrees with the comparison. Both complete runners execute 50 discard tests across seven files, with 46 pass / 4 fail. The four real failing test names match exactly: discard-envelope invalidation, intent approval success, failing-review refusal, and missing-caps refusal. All stop at the same stale-audit condition before their intended approval branch:

```text
SATELLITE_APPROVAL_STALE_AUDIT: network_id=discard-fixture-2026-q4 completed_at=2026-10-01T12:00:00.000Z ttl_days=30
```

The shared fixture seeds that fixed timestamp while the real approval CLI uses the current clock. Neither input is in this leaf's diff. No other head failure remains unmatched. F3 passes in the full head retry (550.63 ms) and the full base run (560.00 ms). F1 and the leaf's C1–C5 cases also pass in the full head run. These are unrelated base failures, not a failing outcome of this leaf's done-criteria. Accept the known-red result for the configured merge command.

### Lifecycle filing

Reused seed-issue's lifecycle filing procedure without another verification run. Inspected the fixture and its approval caller. Root akrogon.yaml routes to Tamdoma/tamdoma-framework. GitHub connector lookups on that repository searched the filing account's reports since 2026-10-30 (limit 15) and SATELLITE_APPROVAL_STALE_AUDIT (limit 8), both states, and found open #521. Read its body and confirmed it covers the identical fixed-date mechanism and four failures. No duplicate report or other remote mutation was made.

Last operation: found report https://github.com/Tamdoma/tamdoma-framework/issues/521
Next: none existing report found

Known-red comparison is accepted; proceed to merged --check for this unchanged tested top.

`akrogon phase gate-approval-skill merged --slot B --check --attempt 1c4caea6-d0df-459f-b61a-8cc5175697b6` returned `ok`. Verification, ancestry, trailer, and remaining merge gates accepted the tested top. All eight completion-owner briefs were gathered before the final merge call.

Final merge call `akrogon phase gate-approval-skill merged --slot B --attempt 1c4caea6-d0df-459f-b61a-8cc5175697b6` exited 0 and printed `moved merged` and `deployed 49217fd227e9..a089ff6a21c8`. The command pushed the tested head and moved the leaf to merged. No issue-complete or epic-complete line was printed, so this pass has no broadcast to send.
