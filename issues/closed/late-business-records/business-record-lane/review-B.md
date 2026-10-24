# Review B

Date: 2026-10-21
Base: `905eb1491c7a01939c14ec6bca249b14a524d0f7`
Reviewed head: `54b8dd155dfd3bd7886146f588d9eb51dc10e565`
Verdict: `fix`

Read brief, design, complete plan and implementation notes, report, ponytail guidance, reference index, affected area entry points, skill shape contract, new skill, halt procedure, handoff contract, product diff and both acceptance tests. Debate is disabled, so no positions/rebuttal artifacts apply. No peer review was read. No code was changed or committed.

## Fixes

### F1 — The new fork cannot pass real context delivery

Location: `.claude/skills/admin-add-business-records/SKILL.md:28-40`; `.claude/hooks/tests/business-record-lane-resume.test.ts:184-191`.

Real source: the documented recovery dispatch invokes this new `context: fork`, `argument-kind: handoff` skill through Skill. Its SKILL.md contains zero context injection page lines. The live skill-shape contract requires ten ordered injector calls. At terminal completion, `skill-completion.ts:230-247` calls `checkContextDelivery` for forked handoff skills and records a hard break on failure. `context-delivery.ts` requires all ten page fingerprints.

Consequence today: this skill's real prompt has no injected page fingerprints, so its fork completes blocked with `CONTEXT_DELIVERY_FAILED`, even after writing every record. This breaks criterion 1's completed recovery dispatch and criterion 4's usable registered lane. Static scanners reporting COMPLIANT do not establish successful completion.

Evidence: `check review-B-delivery-proof: 0 implementation/check-review-B-delivery-proof-1792579666747-751419.log`, read back through `akrogon log`. Feeding the actual new SKILL.md into the completion classifier reports:

```text
injectedPageLines: 0
context-delivery incomplete (expected 10, found 0)
```

The acceptance test hides this defect by calling `forkPromptEntry('lane-worker', SESSION)` without a build argument. That helper manufactures ten valid pages from its generic fixture text, independently of the skill being reviewed. Add the normal context injection to the new skill and make a regression exercise its actual delivery surface so removing that injection fails. Keep synthetic transcript identity/effort fields, but do not supply unrelated successful context as proof of this skill's delivery.

### F2 — Criterion 1 does not prove preserved approvals or phase entry time

Location: `.claude/hooks/tests/business-record-lane-resume.test.ts:128-144,200-212`.

Criterion: brief done-criterion 1 explicitly requires unchanged `phase_entered_at`, checkpoint outcomes and earlier approvals. The plan's P4 checklist also requires checkpoint outcomes absent or unchanged.

Evidence: `check review-B-checkpoint-evidence: 0 implementation/check-review-B-checkpoint-evidence-1792579707885-755109.log`, read back through `akrogon log`. `seedWorkspaceState` creates no `phase_entered_at` or approval history. `stateSnapshot` captures only two Markdown files and `skill_dispatches`; checkpoint outcomes live separately in hook state's `checkpoint_outcomes` and are neither seeded nor compared anywhere in this test. The only earlier dispatch is the freshly blocked prep.

Consequence today: the acceptance proof stays green if the recovery resets existing checkpoint approvals or deletes an existing phase entry timestamp. No test of this lane catches those explicitly required preservation failures. The report claims criterion 1 fully proven despite these missing observations.

Seed a representative prior checkpoint approval/outcome and phase entry timestamp, then compare them before and after the recovery dispatch through the existing harness. Preserve the existing tuple and prior-dispatch assertions. This needs an additional case/capture with existing machinery, not a new runner or a design change.

## Verification

- `check review-B-targeted: 0 implementation/check-review-B-targeted-1792579667921-751476.log`: 11 tests pass on the reviewed head. Read back through `akrogon log`. These passes do not resolve F1/F2.
- `check review-B-planned-regressions: 0 implementation/check-review-B-planned-regressions-1792579730804-765783.log`: the exact four-suite regression command in plan.md passes, 74 tests across four files. Read back through `akrogon log`.
- Existing `check hooks-typecheck: 0 implementation/check-hooks-typecheck-1792579222901-720598.log` was read through `akrogon log` and is clean. Product TypeScript did not change after that run.
- Existing configured cheap receipt `implementation/check-cheap-1792579591842-737527.log` was read through `akrogon log`. It covers the current head, including the final added pre-existing-record case, but does not run the new acceptance tests or full hook selftest. No configured check was rerun without cause.
- The report's retained `check-lane-regression-1792579215154-718749.log` actually contains 52 tests across three suites, omitting `user-phase-gate.test.ts`. The fresh exact planned regression command above supplies that missing evidence.
- The report states the deliberate create-only break went red but supplies no kept red-run reference for that break. Repeat and retain that observation after repair, together with current acceptance runs. Full `hooks:selftest` remains required before merge by the plan.

The documentation changes describe the intended lane and facts-with-source, Write-only/create-only contract. No AREA.md changed, so no changed-area path listing applies. Existing invalid path resolution precedes the named-skill bypass. Normal exact-producer authority remains separate. Window-to-agent binding and Bash hardening remain explicit design exclusions.

## Test-Change trailers

Both changed test files match the installed akrogon `src/test-files.ts` path rule. Reviewed trailers in base..HEAD:

- `a21f1e3fe`: lane test category expectation changed to `administration`. Supported by the live registry prefix mapping. Accepted.
- `b42cbbb13`: both tests use qualified `website/ecommerce-website` before workspace seeding. Supported by blueprint lookup's workspace resolution. Accepted.
- `e1304f2ff`: both tests seed `.spec/config.md`; classifier test passes resolved produces. Supported by spec initialization and classifier's existing explicit-produces API. Accepted.
- `9451eb3ed`: resume test supplies the host transcript identity/effort fields and materializes allowed Write results. Those fixture corrections match the live boundary. Its unrelated generic context prompt is inadequate for the new skill and is covered by F1.
- `54b8dd155`: lane test adds a record that exists before dispatch. Supported directly by criterion 2. Accepted. Fresh targeted run above covers this latest case.

No planned test or runner was disabled or filtered in the diff. No proof-command replacement was recorded. The acceptance commands used here preserve the plan's `--isolate` semantics and run both files without filtering.

## Operator actions

None. No live model, external service or operator credential was needed.

## Nits

None retained.

## 2026-10-21 — check.repair

Starting head: `54b8dd155dfd3bd7886146f588d9eb51dc10e565`.
Repaired head: `0881b012f8c042e5d87464edd604e289a103cf80`.
Both initial reviews were read. A has no Fixes. B's F1 product defect is repaired; the acceptance-proof changes below remain with A under the repair split.

### F1 repaired

- Reproduction commit `a89130353b028130ce23ed62322ea26865ffb579` adds one test that expands the actual new SKILL.md shell injection commands with a representative direct recovery handoff, then checks the resulting prompt through the real delivery classifier. No canned paged prompt is supplied. The temporary handoff directory is removed in `finally` on success or failure.
- Fix commit `0881b012f8c042e5d87464edd604e289a103cf80` adds the ten standard host context-injection commands. No write-gate behavior or existing test expectation changes.
- Before fix: `check repair-B-delivery-red: 1 implementation/check-repair-B-delivery-red-1792579853103-908889.log` — actual skill expansion fails with `context-delivery incomplete (expected 10, found 0)`.
- After fix: `check repair-B-delivery-green: 0 implementation/check-repair-B-delivery-green-1792579871134-916151.log` — real expansion passes, including operator facts delivered in the prompt.
- Existing planned proofs, written before this repair: `check repair-B-lane: 0 implementation/check-repair-B-lane-1792579879145-918107.log` (10 tests), and `check repair-B-resume: 0 implementation/check-repair-B-resume-1792579879079-918106.log` (1 test). Commands exactly match plan.md. These validate the repair against proofs B did not write; they do not close F2.
- All four cited proof logs were read back with `akrogon log`.
- Added one dated implementation note to plan.md identifying the context-delivery step already required by the brief's completed fork outcome and the live skill-shape contract. No locked design changes.

### Handed to A

- **F2** — Criterion 1 lacks only a preservation case with the existing `business-record-lane-resume.test.ts`, `seedWorkspaceState`, and hook-state helpers: seed existing checkpoint approvals/outcomes and `phase_entered_at`, then capture and compare them after lane completion. This is the skill's explicit missing-case/capture exception.
- **F1 proof portion** — Replace the resume test's unrelated default `forkPromptEntry` build with context derived from the actual skill/injector. The product defect is fixed and the new reproduction guards it, but correcting the existing resume transcript fixture/expectation belongs to A under the test-expectation exception.
- **Existing proof recording** — Retain the planned create-only deliberate-break red/restore/green evidence, which the original implementation report asserts without a kept red log. The runner and case already exist. Complete the planned `hooks:selftest` before merge. These require recording/current proof, not new machinery or a product change.

No operator actions are open. No additional reusable Nits retained. The regression suites from review remain valid because their product inputs and helpers were not changed; the lane-specific tests were rerun because they copy the changed skill.

Configured verification on committed head `0881b012f8c042e5d87464edd604e289a103cf80`: `akrogon verify` returned `verify leaf 0881b012f8c042e5d87464edd604e289a103cf80: green`, with `verify cheap: 0 implementation/check-cheap-1792579907383-918721.log`, read back through `akrogon log`. This includes typechecking the new reproduction. Worktree is clean, and `git diff --check 54b8dd155..HEAD` passes. No merge checks were run. Handoff destination: `check.fix` for the listed A-owned proof work.

## 2026-10-21 — repair re-check

Verdict: `ready`.
Prior reviewed base: `905eb1491c7a01939c14ec6bca249b14a524d0f7`.
Prior reviewed head: `54b8dd155dfd3bd7886146f588d9eb51dc10e565`.
B repair handoff head: `0881b012f8c042e5d87464edd604e289a103cf80`.
Reviewed head: `e61392082ba0d1d7956626b5f298743cdffce347`.

Re-read the skill, ponytail guidance, brief, design, plan including implementation notes, and implementation report. Reviewed only repair commits `a89130353`, `0881b012f`, and `e61392082` since the original reviewed head. A made no branch refresh; no range-diff is required. The worktree is clean and the repair diff passes `git diff --check`. No additional findings or retained Nits.

- **F1 closed:** SKILL.md now carries the ten standard injector calls. The dedicated reproduction expands those actual calls, checks the real delivery classifier, and observes the supplied operator fact. A's resume test now expands the same actual skill against its real lane handoff and passes the resulting prompt through fork terminal completion. The unrelated generic context fixture is gone.
- **F2 closed:** the resume fixture now seeds a phase entry timestamp and an approved checkpoint outcome. Its before/after comparison covers the complete workspace state bytes and checkpoint outcomes separately, alongside the existing progression and earlier-dispatch assertions.
- **Proof recording closed:** the retained deliberate-break run fails the pre-existing-record refusal when `!exists` is removed. The restored run passes. Full hook selftest and current configured verification are recorded after the final test change.

### Evidence

All listed implementation logs were read back with `akrogon log`:

- `check checkfix-break-red: 1 implementation/check-checkfix-break-red-1792580042898-941477.log`: pre-existing declared record incorrectly exits 0 with the deliberate break, so the refusal assertion fails.
- `check checkfix-break-green: 0 implementation/check-checkfix-break-green-1792580045470-941719.log`: restored lane suite, 10 pass.
- `check checkfix-resume: 0 implementation/check-checkfix-resume-1792580050890-942335.log`: final resume proof, 1 pass with 31 assertions.
- `check checkfix-delivery: 0 implementation/check-checkfix-delivery-1792580051172-942671.log`: actual skill context delivery proof, 1 pass.
- `check checkfix-selftest: 0 implementation/check-checkfix-selftest-1792580101581-942885.log`: planned `bun run hooks:selftest`, 4486 pass, 0 fail, 297 files, including all three lane test files.
- `verify cheap: 0 implementation/check-cheap-1792580132665-1000071.log`: configured verification on `e61392082`, as recorded by A's report and phase handoff. No product or test edits followed that run.

The proof commands retain the planned runners and cases. No test filtering, disabling, or proof-command replacement was introduced. Existing successful runs are sufficient; B did not repeat them without cause.

### Repair Test-Change trailers

- `a89130353`: new delivery reproduction cites F1's actual Skill recovery dispatch and the missing fingerprints. Accepted against the live skill-shape and fork completion contracts.
- `e61392082`: changed resume test cites F2's required timestamp/approval preservation and F1's actual injected prompt. Accepted against brief criterion 1 and the live context-delivery contract. Existing state and dispatch assertions remain intact.

No AREA.md or documentation changed in A's repair. The earlier documented recovery procedure remains consistent with the repaired skill. No operator actions or handed-off items remain. Requested next phase: `merge`.

## 2026-10-21 — merge attempt 3ee0c1fd-ba0b-4a3c-ac8e-3fb1172cdf92

Applied rebase target: `152ea7a238e5d74030a37004d12947e836ae030e`.
Prior reviewed head: `e61392082ba0d1d7956626b5f298743cdffce347`.
Recorded top / rejected tested head: `793c10173afbd2415e0ff057e9512f3c193aba5c`.
Command-owned rejected run: `6a77e4fb-0434-4c76-b851-0dd9f2052b2a`.

The command already applied the rebase. Worktree was clean at the recorded top. `git range-diff 905eb1491..e61392082 152ea7a238e5d74030a37004d12947e836ae030e..793c10173afbd2415e0ff057e9512f3c193aba5c` shows all 14 commits unchanged. No fetch or second rebase was performed.

Read rejected merge log `implementation/check-verify-1792580421380-1014706.log` through `akrogon log`. The only failing check is `hooks:verify-libraries`: `FAIL [coverage-drift] .claude/hooks/tests/context-loading-coverage.md -> regenerate with bun .claude/hooks/tests/scan-context-loading.ts`. This has a direct leaf cause: adding the new skill changes the generated skill inventory. It is not an unrelated or inconsistent red.

Failing configured command and arguments:

```sh
sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Mechanical repair commit `f666599e0fe100e9dd9739be80b88aa78318d244` regenerates the inventory, adding exactly one row: `admin-add-business-records | no_libraries | 0 | 0 | -`. No assertion or existing expectation was corrected. The commit carries the required `Test-Change:` trailer for the generated file under `tests/`, citing the real scanner output and newly registered skill.

`check merge-B-coverage: 0 implementation/check-merge-B-coverage-1792580469619-1238774.log` records the configured setup followed by `bun .claude/hooks/tests/scan-context-loading.ts`, its passing 97-skill classification and the one-row diff. Read back through `akrogon log`. `git diff --check` passes and the worktree is clean. Completion context gathered from both leaf briefs under the parent issue `late-business-records`.

Repaired-head merge verification: `akrogon verify --attempt 3ee0c1fd-ba0b-4a3c-ac8e-3fb1172cdf92` exited 0 and printed `verify merge f666599e0fe100e9dd9739be80b88aa78318d244: green`. Retained log `implementation/check-verify-1792580668777-1239319.log` was read through `akrogon log`. The same full configured command now passes after regeneration. No known-red waiver or proof-command change was used. `akrogon phase business-record-lane merged --slot B --check --attempt 3ee0c1fd-ba0b-4a3c-ac8e-3fb1172cdf92` returned `ok`. Proceeding with the command-owned push of the tested head.
