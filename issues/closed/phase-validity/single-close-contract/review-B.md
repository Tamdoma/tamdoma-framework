# Review B: single-close-contract

Date: 2026-10-29. Phase: check.review. Verdict: **fix**.

Base: `dbeb9a1de9af1debb099c1b2defd47e2971e4d54`.
Reviewed head: `e113bbf0b519efccddf4ec2c39f29518a69f09dc`.

## Fixes

### F1: Criterion 4's wrong-handoff repairs envelope has no regression test

Location: `.claude/hooks/tests/phase-advance-decisions.test.ts:817–869`, and plan.md's C4 proof mapping.

Criterion 4 explicitly requires refusal when the latest gate's `repairs.json` is bound to a different handoff. The existing missing-envelope test creates no envelope. The older-handoff test passes an older `--gate-handoff`, so it refuses before envelope lookup. The log-only foreign-envelope test writes under another handoff's directory, outside the current gate's receipt candidates. None supplies a valid, empty envelope at the current gate's report directory with a different `gate_handoff_id`.

Consequence today: the planned proof does not catch loss of that required refusal. In an isolated checkout of the reviewed head, replacing only `if (envelope.gate_handoff_id === latest.handoff.id)` with `if (true)` leaves all 109 existing tests green. Adding the missing case makes that same command fail with `Expected: "refused" / Received: "advanced"`. Restoring the reviewed product code makes all 110 tests pass. This is a criterion-specific verification gap, not a product failure on the reviewed head.

Required repair: add a case using the existing `seedRecord`, `writeRepairs` and `runDecide` helpers. Seed a completed latest gate with `reportDir`, write an otherwise valid empty envelope there using a different handoff ID, close using the actual gate's handoff, and assert refusal. Rerun the plan's complete `phase-advance-decisions.test.ts` command after the test change and update the report. No new runner or product change is needed.

Evidence, read back with `akrogon log`:

`check b-c4-binding-proof-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-b-c4-binding-proof-current-1793266254972-3426621.log`

The proof runs `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` for each of the three states and asserts their respective exits of 0, 1 and 0. The deliberate failing run is expected proof output. The scratch worktree and its temporary edits were removed. The reviewed worktree was not edited.

`check b-review-gate-binding: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-b-review-gate-binding-1793266172577-3375769.log`

## Scope and contract review

The remaining implementation matches the brief and design. Composition checks the full list after extension insertions and refuses through `invalid-selection`. `decide` prints that failure before close checks. Both shipped render-verify phases retain `repairs_with` and lose the parallel flag. The dual-close branch is unreachable and removed. The zero-unit manifest branch still serves an ordinary parallelizable phase, so retaining it is correct. The posttool path separately stops auto-advance for repair gates.

The new failure fields have no additional production consumers needing changes. No AREA.md changed. Read the reference index, hook/workflow area entries, blueprint schema, orchestrator contract, invoke contract and phase lifecycle page. The schema documents the exclusion and bumps its version. Existing close instructions describe the two artifact paths and remain consistent.

## Verification

Read the implementation's recorded red and green logs rather than rerunning completed checks without a new concern. All planned test commands use the stated runner, timeout and isolation. The three final proof runs follow the committed head and the last test/helper changes. No changed runner configuration, skipped planned test or proof-command correction was found.

| Criterion | Evidence reviewed | Result |
|---|---|---|
| C1 | Compose and decide red-first logs, then 39 actor tests and 109 advance tests green | Satisfied |
| C2 | Live-tree sweep red on the two shipped dual phases, then 9 cadence tests green | Satisfied |
| C3 | National-brand close fails before product edits and advances on the reviewed head without a manifest | Satisfied |
| C4 | Existing manifest/non-empty-envelope refusals pass, but the wrong-handoff envelope case is absent | F1 |

Retained proof receipts, all read back with `akrogon log`:

```text
check phase-actor-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-phase-actor-red-1793265676896-3106623.log
check phase-advance-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-phase-advance-red-1793265687554-3107521.log
check cadence-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-cadence-red-1793265693952-3107921.log
check c1-actor: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-c1-actor-1793266060664-3305462.log
check c13-advance: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-c13-advance-1793266061487-3306379.log
check c2-cadence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-c2-cadence-1793266061736-3307599.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-cheap-1793266089598-3314182.log
```

The implementation records `akrogon verify` green on the reviewed head. Its cheap log was inspected. No unrelated red requiring retry or known-red handling was found. No external service, paid action or fixture grant was needed.

## Test-Change trailers

The base-to-head range contains these trailers on `204517fc33cd07dac1d23dedc7f12c314e91ac72`:

```text
Test-Change: .claude/hooks/tests/phase-actor.test.ts plan D1-D3: criterion 1 composeEffectivePhases refusal case
Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts plan D6: dual-close tests deleted and replaced by decide refusal plus criterion 3 national-brand gate advance
Test-Change: .claude/hooks/tests/blueprint-checkpoint-cadence.test.ts plan D4: criterion 2 shipped-tree sweep and flag assertions
```

All three paths match `src/test-files.ts` in the installed akrogon repository. The actor and cadence changes add criteria tests. The advance changes replace dual-close expectations that design Q4 explicitly removes because the fixture can no longer reach close logic. Existing generation and gate refusal assertions remain. The cited outcomes justify these changes. F1 concerns an additional required scenario, not the removed expectations.

Range and trailers were read back from:

`check b-review-inventory: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-b-review-inventory-1793266132157-3355693.log`

## Nits and operator actions

None. No reusable Nit or lesson was recorded. No commits were made during review.

## 2026-10-29 check.repair

Head remains `e113bbf0b519efccddf4ec2c39f29518a69f09dc`. Read the current brief, design, plan, implementation report and review-B.md. No review-A.md exists in the leaf folder, so there are no additional recorded initial Fixes to process. F1 is the sole recorded Fix.

No product repair is required: the reviewed implementation already refuses the wrong-handoff envelope. F1 requires only a missing case using existing proof helpers, which check-issue's check.repair rule assigns to A. No code or tests changed, no commits were made, and unchanged green proofs were retained. No operator actions or reusable Nits remain.

Evidence, read back with `akrogon log`:

`check b-repair-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-b-repair-context-1793266361782-3433307.log`

`check b-repair-handoff-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-b-repair-handoff-scope-1793266382571-3434161.log`

### Handed to A

- F1 / C4: missing-case exception. Use the existing `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` runner and `seedRecord`, `writeRepairs`, `runDecide` helpers to assert refusal when the current gate's report directory contains a valid empty repairs envelope with another `gate_handoff_id`. The existing isolated proof above already demonstrates this case catches a bypassed binding check and passes on current product code. Add the permanent case, rerun the complete planned test file after its latest change, and update the implementation report.

## 2026-10-29 check.review after check.fix

Verdict: **ready**. F1 is resolved. No new Fixes, Nits or operator actions.

Prior base: `dbeb9a1de9af1debb099c1b2defd47e2971e4d54`.
Prior reviewed head: `e113bbf0b519efccddf4ec2c39f29518a69f09dc`.
Handed-off base: `06df22700d14236fc32b7358a25e769824d7944e`.
Reviewed repair head: `4395fc3b22f6e77db55e220368cf90aa5fec1a2d`.

Computed `git range-diff dbeb9a1de9af1debb099c1b2defd47e2971e4d54..e113bbf0b519efccddf4ec2c39f29518a69f09dc 06df22700d14236fc32b7358a25e769824d7944e..4395fc3b22f6e77db55e220368cf90aa5fec1a2d`. All four original commits compare equal. Only the added repair commit `4395fc3b22` requires review. Main's commits were excluded from repair scope.

The repair adds one case at `.claude/hooks/tests/phase-advance-decisions.test.ts:838`, using the existing real `decide` boundary and helpers. It puts a valid empty envelope with a different handoff ID in the current gate's report directory and asserts refusal identifying the current handoff. This covers exactly the C4 outcome missing in F1. No existing assertions, fixtures, runner configuration or product code changed in the repair. No documented behavior changed. No AREA.md changed.

Read A's deliberate-break evidence: bypassing the binding check makes only the new case fail, with an advanced outcome instead of refusal. Restoring product code yields 110 passing tests. After the branch refresh and latest test change, the exact planned commands ran again on the handed-off head: actor 39 pass, advance 112 pass, cadence 9 pass. The advance log includes the new wrong-handoff case, the national-brand successful close and the existing manifest/non-empty-envelope refusals. The two additional upstream cases account for 112 rather than 110. All four criteria now have passing evidence. No proof-command correction or stale proof was accepted.

The report records `akrogon verify` green on this same head. Read its current cheap log and retained the existing verification without an unnecessary rerun. The deliberate red was expected proof output, not an unresolved check failure. The worktree is clean, and B made no code changes or commits.

Read back these retained logs with `akrogon log`:

```text
check b-recheck-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-b-recheck-context-1793266519215-3459106.log
check b-recheck-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-b-recheck-range-1793266526821-3468341.log
check f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-f1-red-1793266455849-3441890.log
check f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-f1-green-1793266459383-3442764.log
check r1-actor: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-r1-actor-1793266473181-3443911.log
check r13-advance: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-r13-advance-1793266473518-3443998.log
check r2-cadence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-r2-cadence-1793266473677-3444081.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-cheap-1793266493550-3444330.log
```

The three original `Test-Change:` trailers remain as reviewed above. The added repair trailer is:

```text
Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts criterion C4: missing wrong-handoff envelope case per review-B F1
```

The path matches akrogon's test-file rule. The cited criterion and finding justify the added case, with no changed old expectation. No reusable Nit remains to record as a lesson.

## 2026-10-29 merge: rejected full verification

Attempt: `08f3597b-3b58-48ba-88f3-87ff3044ddb0`.
Rejected run: `5b39435c-9061-42fa-ae2e-b956be0a4c00`.
Rebase target / rejected base: `06df22700d14236fc32b7358a25e769824d7944e`.
Recorded top / tested head: `4395fc3b22f6e77db55e220368cf90aa5fec1a2d`.
Worktree remains clean at that head. No fetch, rebase, commit or push was performed by B.

### F2: Schema version bump makes current-schema validation fixtures legacy

The command's `akrogon verify --attempt 08f3597b-3b58-48ba-88f3-87ff3044ddb0` ran the configured merge command `bun run framework:verify`. It exited 1. The failing unit is `hooks:selftest`: 4707 passed and 9 failed across 313 files. The logged tests and assertions are complete, not a runner launch failure.

Real source and trace: the configured merge build runs `.claude/hooks/tests/phase-decomposition-rules.test.ts` and `.claude/hooks/tests/validate-yaml-frontmatter.test.ts`. Their failing blueprint fixtures declare `_schema_version: "1.0.2"`. This leaf changes `.claude/schemas/blueprint.schema.yaml` from 1.0.2 to 1.0.3. `validate-yaml-frontmatter.ts:178–208` compares the fixture version with the live schema, sets `isLegacy`, and returns before required-field and cross-field validation. The expected refusals therefore become allowed outcomes. Neither these two test files nor that validator changed in the leaf's diff. The changed live schema version is the direct cause.

The five failures in `phase-decomposition-rules.test.ts` are invalid parallel-with target, missing phase name, missing skill, missing checkpoint, and scalar phase inputs. The four failures in `validate-yaml-frontmatter.test.ts` are missing extension-point after_phase, missing extension_ids, project_binding naming an undeclared binding, and project_binding without bindings. Representative failing output:

```text
error: Invalid parallel-with should be blocked
Expected: false
Received: true
```

Consequence today: the required full merge check is red, and the fixtures no longer exercise their intended current-schema validation paths. This blocks merge regardless of the earlier green cheap checks and leaf criterion proofs. Because the cause is in this leaf's schema diff, the unrelated-red retry / known-red procedure does not apply. No unchanged full-suite retry was run.

Evidence, read back with `akrogon log`:

```text
verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-verify-1793266817180-3472580.log
check b-merge-red-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-b-merge-red-receipt-1793266859857-3658842.log
check b-merge-schema-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-b-merge-schema-trace-1793266912843-3662649.log
```

The receipt capture records the exact underlying command, run ID, base, head and red result. The trace records the compatibility early return, fixture pins, schema version and unchanged validator/test diff.

### Handed to A after red merge

- F2: test-fixture / expectation correction exception. Restore the existing validation cases' intended current-schema coverage without weakening their refusal assertions. Reproduce the rejected head with `akrogon run-check --name <label> -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-decomposition-rules.test.ts ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts`, then rerun that same narrow command after repair and record both results, arguments, base and head in implementation/report.md. Record the correction's source in `Test-Change:` trailers. Run the required leaf verification through `akrogon verify` after repair. Do not reproduce by launching the whole merge suite through run-check. B's merge rule forbids correcting a test expectation in place, so no repair was committed in this pass.

No operator-only blocker or external fixture cleanup is involved. F1 remains resolved.

## 2026-10-29 check.review after F2 repair

Verdict: **ready**. F2 is resolved and F1 remains resolved. No new Fixes, Nits or operator actions.

Prior reviewed / rejected head: `4395fc3b22f6e77db55e220368cf90aa5fec1a2d`.
Base before and after repair: `06df22700d14236fc32b7358a25e769824d7944e`.
Reviewed repair head: `7508d5b10b5434c25de41067fe273ff68ab2a31a`.

Computed the range-diff between the prior base-to-head range and the handed-off base-to-head range. The first five commits compare equal. The sole added commit is `7508d5b10b`, changing only 15 schema-version fixture pins across the two failing test files. The eight phase-decomposition pins and seven frontmatter pins now target the live 1.0.3 schema. The approval typo test retains unpinned and legacy 1.0.1 coverage while moving its current-version case to 1.0.3. All refusal assertions remain unchanged. This restores the tests' intended validation paths without changing product behavior or weakening expectations.

The source for these fixture corrections is the real rejected merge run recorded under F2, not an invented expected result. Both new `Test-Change:` trailers cite that finding:

```text
Test-Change: .claude/hooks/tests/phase-decomposition-rules.test.ts criterion C4 guard per review-B F2: fixture pins follow the schema version so current-schema refusals are exercised
Test-Change: .claude/hooks/tests/validate-yaml-frontmatter.test.ts criterion C4 guard per review-B F2: fixture pins follow the schema version so current-schema refusals are exercised
```

Both paths match akrogon's test-file rule. These trailers join the four already reviewed trailers in the full base-to-head range. The actual source cited as F2 supports the fixture update, independently of the trailers' broad C4 label.

Confirmed the implementation report records the rejected merge command and run, failure count and cause, rejected base/head, exact narrow reproducer and arguments, and repaired base/head with its passing result. Read both reproducer logs: the rejected head fails the same nine tests as the full merge run, and the repaired committed head passes all 31 tests. The identical command is:

`bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-decomposition-rules.test.ts ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts`

The latest criterion proofs also pass after this repair: actor 39, advance 112 and cadence 9. The advance log still includes F1, the shipped national-brand gate close and the original refusal guards. The report records leaf `akrogon verify` green on the reviewed head, and its latest cheap log completes successfully. No stale proof, filtered test, disabled runner or proof-command correction was accepted. Full merge verification remains the next merge attempt's responsibility.

Read back the following logs with `akrogon log`:

```text
check b-f2-review-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-b-f2-review-context-1793267082296-3804019.log
check b-f2-review-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-b-f2-review-diff-1793267089676-3808711.log
check f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-f2-red-1793266990750-3683354.log
check f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-f2-green-1793267025460-3731680.log
check rr1-actor: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-rr1-actor-1793267035784-3747048.log
check rr13-advance: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-rr13-advance-1793267036181-3747582.log
check rr2-cadence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-rr2-cadence-1793267036346-3747812.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-cheap-1793267056817-3747999.log
```

Reopened the hooks area and validation documentation and checked the live compatibility branch. No documented behavior or AREA.md changed in this repair. The worktree is clean. B made no code changes or commits and retained completed verification without unnecessary reruns. No reusable Nit remains to record as a lesson.
