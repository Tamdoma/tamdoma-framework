# Review B: optional-evidence-ids

Date: 2026-11-01. Phase: check.review. Verdict: **fix**.

Base: `96998448691a551a577187c5fa1bb36202e498c9`.
Reviewed head: `a040964cabcbfdf4e8b9d0831f5d27b6e754af2f`.
Worktree clean. Independent initial review, with no peer review read and no code changes or commits.

## Fixes

### F1 — Criterion 2's recorded-fixture assembly byte comparison is missing

The brief requires the recorded content under `fixture-network/sites/*/04-content/` to assemble byte-identically. The report says `test:satellite-fixture-network` proves that result, but its content step (`test/run-fixture-network.ts:386-400`) copies `04-content`, calls `rebuildSessionBodies`, and validates front matter. It never runs the assembler or compares assembly output bytes. `rebuildSessionBodies` derives bodies and can rewrite manifest body hashes, so that helper also cannot establish assembly byte identity.

The added recorded-fixture tests (`content-batch-schemas.test.ts:196-225`) validate schemas only. The clean assembly test (`assemble-page.test.ts:283-327`) uses the synthetic `frozen-pipes` page and checks parsed generation fields. The existing `body-binding.test.ts` parity case also uses synthetic inputs and compares against a pre-extraction assembler, not this leaf's recorded fixture population and base. None observes the recorded-fixture outcome named by criterion 2.

Source and consequence today: the brief explicitly names these committed recordings as the compatibility population. Their unchanged assembly bytes remain unverified, while the report marks that criterion complete. This is a material verification gap, not a claim that the current product output is wrong. Criterion 2 itself supplies the blocking scenario under the review rule.

Repair: record an actual before/after assembly byte comparison using the recorded content and existing Bun runner/assembly entry point, with equivalent inputs on this leaf's base and head. Keep the recordings unchanged. Add the missing case and current green evidence, and correct the report's claim about what the fixture spine proves. The existing Bun runner, assembler, fixture-copy/body reconstruction helpers and temporary-root harness already exist. This needs a proof case or proof-command correction, not new runner machinery. Under check.repair's split, hand this proof gap to A.

Trace read back:

- `check b-proof-lines: 0 implementation/check-b-proof-lines-1793516406073-974629.log` — actual fixture content step and criterion test bodies.
- `check b-byte-identity-trace: 0 implementation/check-b-byte-identity-trace-1793516376885-935337.log` — body reconstruction implementation and changed paths.
- `check b-fixture-layout: 0 implementation/check-b-fixture-layout-1793516384715-948914.log` — recorded site layout and final-head verification receipt.

## Verification and contract review

Read the brief, design, plan, implementation report, ponytail reference and full base-to-head diff. The schema changes remove both ids from every required list while retaining their property declarations. Assembly copies each id independently only when present, preserving the old insertion order. Consumer changes are type-only. No unrelated product changes found.

Read `docs/reference-index.md`, `.claude/skills/AREA.md`, the content skill, finalize subroutine, changed worker instructions and fixture README. The five named instruction files no longer ask workers to write or preserve ids. The remaining batch-skill mention describes optional copying. The review-copy lane noted by D6 is outside the requested files and is unchanged. No AREA.md or index changed. No lesson removal is present.

The existing verification receipt `37881195-ea92-49ec-a9ef-328a03396024` records setup 0 and `cheap` exit 0 on the reviewed head, with `bun run framework:verify:cheap`. Read its kept log with `akrogon log`; it includes the fixture spine completing successfully. No runner configuration or planned test was disabled, skipped or newly filtered in this diff. The filters in the report match the plan. No proof-command correction is recorded. Passing evidence is reused rather than rerun without cause.

Read back these kept results through `akrogon log`:

- `check cheap: 0 implementation/check-cheap-1793516285437-892783.log`.
- `check c1-idless-assemble: 0 implementation/check-c1-idless-assemble-1793516255372-887669.log` — real assembly, evidence/manifest schema validation and absent stamp keys, covering criteria 1 and 3's assembly/schema outcomes.
- `check c2-idc-fixtures: 0 implementation/check-c2-idc-fixtures-1793516255626-887927.log` — 21 schema tests, including recorded files.
- `check c2-idc-finalize: 0 implementation/check-c2-idc-finalize-1793516262095-890605.log` — real finalize with retained ids.
- `check c2-idc-evidence: 0 implementation/check-c2-idc-evidence-1793516262562-890909.log` — id-carrying clean assembly.
- `check c4-id-asks-gone: 0 implementation/check-c4-id-asks-gone-1793516262692-891186.log` — agent-judged instruction grep.
- `check optional-ids-noids-assembly: 1 implementation/check-optional-ids-noids-assembly-1793515832316-648280.log` — intended pre-change rejection names missing ids at root, generation and anchor judgment.
- `check optional-ids-tb1-always-stamp: 1 implementation/check-optional-ids-tb1-always-stamp-1793515910723-664086.log` — deliberate fabricated stamp fails the absence assertion.
- `check optional-ids-tb2-props-deleted: 1 implementation/check-optional-ids-tb2-props-deleted-1793515917707-664529.log` — deliberate property deletion rejects recorded id-carrying files.

The final proof runs follow the last test edit (`97214aa4`) and the final product head. The intended red and deliberate-break logs are not failed required checks. B's `b-runner-proof` inspection exited 2 because its final glob named nonexistent receipt paths. `b-fixture-layout` subsequently read the actual receipt from `issues/verify-runs.jsonl`; this was an inspection error, not a product/test failure.

## Test-Change trailers

Read back `check b-head-history: 0 implementation/check-b-head-history-1793516341874-921062.log`. The installed `src/test-files.ts` path rule matches all four changed test files. Trailers in `96998448..HEAD`:

| Commit | Exact path | Trailer reason and judgment |
| --- | --- | --- |
| `eced2298` | `.claude/skills/write-satellite-content/test/assemble-page.test.ts` | Adds id-less draft case and copied-id assertions. Supported by brief criteria 1–3. |
| `eced2298` | `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` | Adds recorded-fixture validation. Supported by criterion 2. |
| `eced2298` | `.claude/skills/write-satellite-content/test/finalize-network.test.ts` | Asserts finalize retains ids. Supported by criterion 2. |
| `eced2298` | `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/contract-test.ts` | Relaxes ids to present-means-non-empty. Supported by the brief's optional-id contract and plan D5, replacing the now-false required-id expectation. |
| `97214aa4` | `.claude/skills/write-satellite-content/test/assemble-page.test.ts` | Annotates slug instead of a cast. Type-only tidy of the criterion case; no expectation removed or weakened. |

All four old test files are accounted for. Existing assertions otherwise remain. The actual test changes support their stated outcomes, subject to F1's missing recorded assembly comparison.

## Nits and operator actions

None. No live or paid action, env value or grant was needed.

## Disposition

Request `check.repair` with verdict `fix` for F1. No product defect identified. The command's result determines whether this records B's verdict while A is outstanding or moves the leaf.

## 2026-11-01 check.repair

Read both initial reviews and refreshed the brief, design, plan, report and skill references. B's F1 is the only Fix. A recorded no Fixes; its N1 remains a deferred, out-of-scope instruction concern.

Head remains `a040964cabcbfdf4e8b9d0831f5d27b6e754af2f`, with a clean worktree and no diff since review. Read back `check b-repair-scope: 0 implementation/check-b-repair-scope-1793516471902-1056186.log`. No product repair, commit, operator action or live proof is required in B's repair scope. Existing green proof and verification evidence remain current; no checks were rerun without a change.

### Handed to A

- **F1 / criterion 2** — Add the missing before/after assembly byte-comparison case for recorded `fixture-network/sites/*/04-content/` content, using the existing Bun runner, real assembler, fixture/body reconstruction helpers and temporary-root harness. Record current evidence and correct the report's fixture-spine proof claim. Exception: check.repair assigns missing proof cases using existing tools, and needed proof-command corrections, to A.

Disposition: request `check.fix` for this proof-only handoff. No other Fix remains with B.

## 2026-11-01 re-check after check.fix

Verdict: **fix**. F1 is resolved. New repair-introduced Fix: F2.

Prior reviewed base/head: `96998448691a551a577187c5fa1bb36202e498c9` / `a040964cabcbfdf4e8b9d0831f5d27b6e754af2f`.
Refreshed base/head: `fc5a3a56ac282bb0af4b9471178b11f611cb7b8e` / `93996359e649220b04a54400656d8a8c04570e9e`.

Computed and read back `git range-diff 96998448691a551a577187c5fa1bb36202e498c9..a040964cabcbfdf4e8b9d0831f5d27b6e754af2f fc5a3a56ac282bb0af4b9471178b11f611cb7b8e..93996359e649220b04a54400656d8a8c04570e9e`: all four original commits are equal after rebase; only `93996359` is added. Reviewed its changes to `content-batch-schemas.test.ts`, not main's hook commits. Worktree remains clean. Evidence: `check b-recheck-range: 0 implementation/check-b-recheck-range-1793517185231-1593073.log`.

### F1 resolved

The new case runs real base/head assembler sources against identical inputs rebuilt from recorded site-2/site-4 contact pages. It compares the page, evidence and manifest strings byte-for-byte, including the actual recorded ids. Read back the successful replay and full-file logs, plus the deliberate break which drops generation ids and fails the evidence-byte comparison. The report now correctly distinguishes fixture copying from assembly proof. Only contact briefs are recorded, and the replayable pair excludes recorded body-h1 inputs already rejected by both revisions; these limits are documented. This is a representative recorded-input proof of the changed id-copy behavior, combined with schema validation of the complete recorded manifest population.

The repair adds the missing case to the same planned full-file command, without removing assertions or changing a runner configuration. Its `Test-Change: .claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` trailer cites the recorded fixture source and byte-comparison outcome required by F1/criterion 2. The trailer's old short base reference predates the rebase; the actual test pins the refreshed base above, whose assembler sources are unchanged by main's hook-only commits.

### F2 — New replay never cleans its temporary tree

Location: `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts:301-341`.

Real source: a developer runs the planned schema test file, or its new `-t byte-identically` case. The test allocates `optional-ids-replay-*`, copies both revisions' source closures and site fixtures, and creates node_modules symlinks. It has no teardown or `finally` cleanup. Nothing in this standalone Bun test invocation removes that directory.

Consequence today: one successful case leaves **308 regular files, 1,804,538 bytes**, plus directories and symlinks under the caller's temporary directory. Repeated direct test runs accumulate these copies. Assertions or child-process failures also bypass cleanup. This is a concrete resource leak introduced by the repair and conflicts with the task's temporary-file cleanup requirement.

Reproduction: after the configured locked install, run `bun test ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts -t byte-identically` with TMPDIR bound to a fresh reviewer-owned directory, then inspect that directory. The replay passes, but an assertion that no `optional-ids-replay-*` tree remains fails. The wrapper deletes its own enclosing directory in `finally` and confirms absence, so B left no proof fixtures behind.

Read back `check b-replay-cleanup-exec: 1 implementation/check-b-replay-cleanup-exec-1793517235669-1613975.log`. It contains the real replay's passing test name, leftover count/bytes, failing cleanup assertion and successful reviewer cleanup. This red is caused by the new test, so the unrelated-red retry/known-red process does not apply.

Repair: remove the allocated root on success and failure using the existing local test cleanup pattern, keeping all byte comparisons intact. This needs no expectation correction, new proof case or operator action and remains with B in check.repair.

### Verification evidence

Read back:

- `check c2-byte-replay: 0 implementation/check-c2-byte-replay-1793517080745-1472912.log` — current byte comparison passes.
- `check c2-batch-file: 0 implementation/check-c2-batch-file-1793517087202-1483064.log` — all 22 schema tests pass after the latest test edit/rebase.
- `check cf-deliberate-break: 1 implementation/check-cf-deliberate-break-1793517061475-1439210.log` — intended missing-generation-ids break fails the byte comparison.
- `check c1-idless-assemble: 0 implementation/check-c1-idless-assemble-1793517087745-1483998.log`, `check c2-idc-finalize: 0 implementation/check-c2-idc-finalize-1793517089079-1485051.log`, and `check c2-idc-evidence: 0 implementation/check-c2-idc-evidence-1793517089580-1487990.log` — unchanged criterion outcomes remain green.
- `check cheap: 0 implementation/check-cheap-1793517142493-1523462.log` — required checks green, receipt `7d25c1fd-7eb1-4cf7-b2cc-0c6002f39d62` on `93996359`, setup 0. Read the log and receipt; the schema gate names the refreshed base and reviewed head.

B also ran `check b-recheck-setup: 0 implementation/check-b-recheck-setup-1793517221480-1609125.log` before the focused reproduction. The first `b-replay-cleanup` invocation supplied Python through stdin, which run-check did not forward; its exit 0 proves nothing and is excluded. The corrected `python -c` invocation above executed the reproduction and cleanup.

No product documentation or AREA.md changed in the repair. The fixture README remains consistent with recorded content replay. The report's refresh note claiming no residual id mention is inaccurate: batch SKILL.md:92 still describes optional copying, as already accepted in initial review. It does not ask for ids, so criterion 4 remains satisfied. No new Nit or operator action is held.

Disposition: request `check.repair` with verdict `fix` for F2 only. No code changed or committed during this re-check.

## 2026-11-01 check.repair — F2 resolved

Verdict: **ready**. Starting head `93996359e649220b04a54400656d8a8c04570e9e`; repaired head `cd54875fffde03cd9f81d00de973b28ce9bc56ea`. Base remains `fc5a3a56ac282bb0af4b9471178b11f611cb7b8e`.

F2 was the only open Fix. Added one regression file exercising the actual Bun replay command in isolated temporary directories. It checks cleanup after a passing replay and after an extraction failure induced by a PATH without git. Both cases clean their enclosing test fixture in `finally`. On the pre-fix head, both cases reached the directory-absence assertion and failed because an `optional-ids-replay-*` directory remained. Committed this reproduction first as `3df9d6b6a`.

Fixed F2 in separate commit `cd54875ff`: wrap the existing replay in `try/finally` and remove its allocated root with `rmSync`. No catch, fallback or assertion change. Its `Test-Change` trailers name both the modified schema test and the new regression file, F2's real planned-command source and the cleanup reason. With whitespace ignored, the diff is the rmSync import and the cleanup block only.

Evidence read back with `akrogon log`:

- `check b-f2-regression-red-current: 1 implementation/check-b-f2-regression-red-current-1793517372128-1646089.log` — both success/failure cases reproduce leaked directories before the fix.
- `check b-f2-regression-green: 0 implementation/check-b-f2-regression-green-1793517397450-1667684.log` — both cases pass after the fix, confirming temporary-directory absence.
- `check b-f2-planned-proof: 0 implementation/check-b-f2-planned-proof-1793517397237-1667688.log` — the exact planned full schema-file command passes all 22 tests, including A's unchanged byte-comparison assertions. This is a planned proof B did not write, run after the final test change.
- `check b-f2-minimal-diff: 0 implementation/check-b-f2-minimal-diff-1793517401751-1677627.log` and `check b-f2-final-state: 0 implementation/check-b-f2-final-state-1793517425239-1713680.log` — minimal cleanup change, expected trailer, committed head and clean worktree.
- `check cheap: 0 implementation/check-cheap-1793517440644-1701401.log` — `akrogon verify` green on committed `a460e27797a5dd544fa234e8d702087959931d4d`, setup 0, receipt `0f629a56-7244-4b28-8e15-6d121ff9e243`. No merge_checks run.

The cleanup regression's first draft used an empty PATH, which Bun treated as the default lookup path. The final committed draft uses the isolated temporary directory as PATH; its red run above proves both intended branches. No earlier draft run is counted as the final reproduction.

The only changed existing proof file was the schema suite, rerun above. No production source, schema, shared fixture/helper, config or lockfile changed. Earlier green id-less assembly, retained-id finalize/assembly and instruction-review evidence therefore remains current. F1 remains resolved. No live/paid action, operator action, reusable Nit or item handed to A remains. No iteration-created helper file was left behind.

The first merge move refused because the frozen-test guard also requires a citation for the new regression file. Amended the fix commit's message only (`a460e2779` → `cd54875ff`) to include it. `akrogon verify` then reused green receipt `0f629a56-7244-4b28-8e15-6d121ff9e243` for identical tree `4afbad4511ec3bf11c0b8d8f492a031fb15040a3`. `check b-f2-cited-head: 0 implementation/check-b-f2-cited-head-1793517494050-1794074.log` confirms both trailers, the clean worktree and no code diff across the amendment.

Disposition: move to `merge`.

## 2026-11-01 merge — rejected run, handoff to A

Attempt: `705dc30a-ffab-4d17-91ae-8960921ac544`, wake `red`.
Rebase target: `49217fd227e9d045edc986e0b3de13a146c63a54`.
Rejected/tested head: `b8477f09f626160772c1a907c84cf8c514ed6821`.
Prior reviewed base/head: `fc5a3a56ac282bb0af4b9471178b11f611cb7b8e` / `cd54875fffde03cd9f81d00de973b28ce9bc56ea`.

The command applied the rebase. B computed `git range-diff fc5a3a56ac282bb0af4b9471178b11f611cb7b8e..cd54875fffde03cd9f81d00de973b28ce9bc56ea 49217fd227e9d045edc986e0b3de13a146c63a54..b8477f09f626160772c1a907c84cf8c514ed6821`: all seven commits are equal. Worktree is clean at the supplied top. B fetched/rebased nothing and made no commits. Evidence read back: `check b-merge-rebase: 0 implementation/check-b-merge-rebase-1793522391883-460233.log`.

The command's merge verification was `akrogon verify --attempt 705dc30a-ffab-4d17-91ae-8960921ac544`. Receipt `a6e8cabb-d1f6-432b-8ecf-1b1361e73c3e` records setup 0 and configured command **`bun run framework:verify` exit 1** on the rejected head. Read back its receipt and failing log via `akrogon log`: `check b-merge-red-receipt: 0 implementation/check-b-merge-red-receipt-1793522391643-460171.log`; `implementation/check-verify-1793522364090-275409.log`.

### F3 — B's cleanup regression violates the existing runner contract

Failing unit: `test:satellite-content`, invoked as `bun test --isolate ./.claude/skills/write-satellite-content/test/` inside `framework:verify:rest-d`.

Actual failing test: `owned surfaces spawn no test files, lanes or self-test runs > no banned literal inside any spawn call` in `no-test-respawn.test.ts:126`.

Short failure excerpt:

```text
.claude/skills/write-satellite-content/test/content-batch-cleanup.test.ts :: spawnSync -> test
.claude/skills/write-satellite-content/test/content-batch-cleanup.test.ts :: spawnSync -> content-batch-schemas.test.ts
543 pass, 1 fail
```

Real source: the standard satellite-content suite scans its owned test files. B's new `content-batch-cleanup.test.ts` launches `bun test content-batch-schemas.test.ts`, violating the already-existing no-test-respawn contract. The guard exists on the original reviewed base as well. This is B's repair defect, not a rebase conflict or an incorrect guard expectation. F2's cleanup remains implemented, but its regression proof needs correction to exercise the replay without nesting another test run. Preserve the guard and the byte comparisons; do not evade its literal scan or add an allowlist.

Narrow reproducer for A: `bun test --isolate ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`. Correct the regression proof using the repository's existing runner semantics and record the proof correction and current green results. The merge skill assigns needed proof-command corrections to A, so B makes no in-place test repair. A must reproduce this failure on the rejected head before changing its proof.

### Other red unit: expired discard approval fixtures

Failing unit: `test:satellite-update-discard`, invoked as **`bun test --isolate ./.claude/skills/admin-satellite-discard/test/`** inside `framework:verify:rest-c`.

The same kept merge log records four failed tests:

- `discard envelope > repairs.json is deleted, restored review bytes equal the snapshot, and approve then fails envelope-invalid` (`discard-update.test.ts:107`).
- `approve --from-recorded-intent > approves on full match, consumes the intent in the same run, and a rerun is a no-op success` (`intent-approve.test.ts:36`).
- `approve --from-recorded-intent > a failing re-review envelope refuses with the envelope error and leaves gate plus intent` (`intent-approve.test.ts:129`).
- `approve --from-recorded-intent > a cycle needing purchase caps refuses PURCHASE_CAPS_MISSING` (`intent-approve.test.ts:145`).

The error output identifies `SATELLITE_APPROVAL_STALE_AUDIT`, `network_id=discard-fixture-2026-q4`, `completed_at=2026-10-01T12:00:00.000Z`, `ttl_days=30`. The tests now encounter the audit-expiry gate before their intended approval/envelope assertions. The leaf touches neither these tests nor the approval TTL check. This appears unrelated to the leaf, but B has not run a base comparison and does not claim proven known-red status or file it as such.

The overall configured merge command has a direct cause in the leaf (F3), so it does not qualify as an unchanged-head retry for a red with no leaf cause. No full merge-suite rerun was launched. A should reproduce the narrow failing units, correct its owned proof under the proof-command rule, and address or establish the status of the additional red using the required red-check process. No stale-fixture expectation was changed by B.

Disposition: request `check.fix` under the same attempt. No merged gate, push, completion or broadcast occurred.

## 2026-11-01 re-check after merge rejection — F3 resolved

Verdict: **ready**. Reviewed base `49217fd227e9d045edc986e0b3de13a146c63a54`, prior rebased/rejected head `b8477f09f626160772c1a907c84cf8c514ed6821`, repaired head `d3a1a0d0ab56960a083a7d06e9d6fbdea2a615ed`.

Computed the range-diff from B's recorded merge base/head to the handed-off base/head. All seven previously reviewed commits are equal; only `d3a1a0d0` is added. Its three changed files are the two replay tests and extracted `content-batch-replay.ts`. No production files, schemas, fixture recordings, guard expectations, runner configuration or documentation changed. Worktree clean. `check b-f3-range-receipt: 0 implementation/check-b-f3-range-receipt-1793522900346-794376.log` records the range and current verification receipt.

### Repair and proof equivalence

F3 is resolved: both tests call `runReplay` in-process. The helper spawns the real assembler script, never a test file or test lane. The existing no-test-respawn guard remains unchanged. The extracted function retains base/head staging, all six emitted-file comparisons and finally-scoped cleanup. The cleanup cases still exercise success and failure, now using an unavailable assembler binary to force failure after staging. Neither test mocks the replay being checked. F1 and F2 remain resolved.

This corrects the internal proof invocation: the old cleanup proof spawned `bun test content-batch-schemas.test.ts -t byte-identically`; the new cleanup proof calls the same replay function through the normal Bun suite. The criterion command remains `bun test ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts`. The rejected unit was `bun test --isolate ./.claude/skills/write-satellite-content/test/`; the narrow guard reproduction/rerun is `bun test --isolate ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`. The report identifies the rejected merge attempt and error, repair, head/base, red reproduction, green guard, cleanup and full-suite evidence. These agree with the kept outputs and the diff.

Read back:

- `check f3-reproduce: 1 implementation/check-f3-reproduce-1793522573853-538658.log` — before repair, guard names the nested test spawn on the rejected head.
- `check f3-respawn-guard: 0 implementation/check-f3-respawn-guard-1793522659024-611420.log` — all 7 guard checks pass after repair.
- `check f3-cleanup-regress: 0 implementation/check-f3-cleanup-regress-1793522675834-618932.log` — success and failure cleanup cases pass.
- `check f3-suite: 0 implementation/check-f3-suite-1793522701140-620237.log` — all 544 satellite-content tests pass, including the guard, byte comparison and both cleanup cases, after the final helper/test changes.
- `check b-f3-equivalence-break: 0 implementation/check-b-f3-equivalence-break-1793523019522-847929.log` — B independently removed the generation-id copies in a disposable worktree of the repaired head. The current byte-comparison case correctly failed on the missing ids. The wrapper required that failure and confirmed worktree removal. The unchanged comparison still detects the original deliberate break after extraction.
- `check cheap: 0 implementation/check-cheap-1793522793471-646657.log` — setup 0, required checks green on `d3a1a0d0`, leaf receipt `2fc3710a-12cc-4666-8fbc-dad1b76e9b7e`. This is leaf verification, not a green merge receipt.

All three `Test-Change` trailers in `d3a1a0d0` name the exact changed paths and cite F3. The old schema-test assertions retain the same comparison, and the cleanup-test change follows the existing runner contract instead of weakening the guard. The new helper trailer accounts for the added test-directory path. No required case was skipped or disabled.

### Unrelated discard red independently confirmed

A's two kept head runs (`check discard-red-1: 1 implementation/check-discard-red-1-1793522715800-634877.log`, `check discard-red-2: 1 implementation/check-discard-red-2-1793522725889-639856.log`) run `bun test --isolate ./.claude/skills/admin-satellite-discard/test/` and fail the same four real tests listed in the merge entry above. B read both logs, then ran that exact command on detached base `49217fd227e9d045edc986e0b3de13a146c63a54`, retaining `check b-f3-discard-base: 1 implementation/check-b-f3-discard-base-1793522974284-826228.log`: 46 pass, 4 fail, all 50 tests completed. The names and `SATELLITE_APPROVAL_STALE_AUDIT` output match. The leaf changes neither the discard tests nor the approval implementation. This is a proven base red for that narrow suite, outside this leaf's done-criteria.

B used A's existing detached comparison worktree, then removed that leaf-owned proof worktree and confirmed absence (`check b-f3-remove-base-proof: 0 implementation/check-b-f3-remove-base-proof-1793523030476-850494.log`). B's deliberate-break worktree was also removed. No code was changed in the leaf worktree.

Applied seed-issue's lifecycle covering-report rule. The CLI issue read returned HTTP 401; the connected GitHub fetch succeeded and confirmed the supplied open report https://github.com/Tamdoma/tamdoma-framework/issues/521 covers the same fixed October 1 audit timestamp, 30-day TTL and four failing tests. No new issue or comment was posted.

Last operation: existing report found https://github.com/Tamdoma/tamdoma-framework/issues/521
Next: none existing report found

The base-red comparison does not turn the rejected full merge run green. The next merge attempt still needs its configured merge receipt and known-red adjudication where applicable. No leaf Fix, reusable Nit or operator action remains. Request `merge` with verdict `ready`; no commit made during review.

## 2026-11-01 merge attempt de838af0 — comparison failed

Attempt `de838af0-c19c-4c51-bf86-17a221d35474`. Target/base `49217fd227e9d045edc986e0b3de13a146c63a54`, tested/rejected head `d3a1a0d0ab56960a083a7d06e9d6fbdea2a615ed`. The supplied top is unchanged from the latest review, and the worktree is clean. No code, commit, fetch or rebase by B.

Read each kept verification log with `akrogon log` and inspected the receipts:

| Run | Invocation | Result and kept log |
| --- | --- | --- |
| Command-run head `8d9851c7-5b96-4a57-954f-f580f662942e` | `akrogon verify --attempt de838af0-c19c-4c51-bf86-17a221d35474` | Setup 0, `bun run framework:verify` exit 1. `implementation/check-verify-1793523795231-1036881.log`. Only the four known discard tests failed. |
| B's unchanged-head retry `ae1cc928-15a6-4003-a354-109e7f7ee809` | `akrogon verify --attempt de838af0-c19c-4c51-bf86-17a221d35474` | Setup 0, `bun run framework:verify` exit 1. `implementation/check-verify-1793524125998-1241956.log`. Same discard failures plus DNS/browser/server failures below. |
| Base comparison `99697248-73b7-4f85-82e2-2bf7c5b4e2ac` | `akrogon verify --attempt de838af0-c19c-4c51-bf86-17a221d35474 --known-red` | Setup 0, same full command exit 1 on base, but only the four discard tests failed. `implementation/check-verify-1793524511866-1418438.log`. Overall known-red command exit **1**, `verify known-red d3a1a0d0...: fail`. |

Receipt evidence: `check b-merge2-final-evidence: 0 implementation/check-b-merge2-final-evidence-1793524565787-1604367.log`. All three runs completed, and the base receipt explicitly compares the retry. No run was stopped or killed.

### Retry-only failures requiring narrow reproduction

These are failures of the required merge run, with no traced cause in this leaf's changed files. The initial same-head run and completed base run did not reproduce them. They cannot be accepted as shared base reds, and the overall retry was not green, so the merge rule's `inconsistent` green-retry disposition does not apply.

| Failing unit and exact invocation | Observed failure in retry |
| --- | --- |
| `test:playback-probe`: `bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` | `a page with no matching video records unknown with a reason and wait time`: `blepsis serve: no response within 30000 ms for navigate`. |
| `test:emdash-kit`: `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/` | `startLocalEmDash resolves after listen on 127.0.0.1 and localhost` and `startLocalEmDash listens on the requested origin when the project already has a server`: dev server failed to start within 30 seconds, child exited 1. |
| `hooks:selftest`: `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests` | `stages 8-9: real astro build, published record, post-build gate > astro build emits every planned route plus the build records`; `print-plan builds the recorded research inputs before planning`; `capture-verify.ts --case record keeps failure evidence at caller and default holders`. Fixture installs report `getaddrinfo EAI_AGAIN github.com` and ffmpeg-static install failure. |
| `test:version-migration`: `node .claude/skills/dev-build-astro/test/version-migration/run.js` | `MIGRATION_CANDIDATE_UNBUILDABLE`, `DNSResolveFailed` downloading emoji-regex, ansi-regex and ansi-styles manifests. |
| `test:variant-parity`: `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` | `page.goto` timed out after 30000 ms navigating to loopback `variant.html`. |
| `test:sb-hero-first-paint`: `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` | Fixture install failed resolving package dependencies, including ofetch, undici and css-tree. |

The retry log contains the full failing output and paths. The base log records passing results for the named playback, EmDash and hook tests, and exits 1 only because of the four discard failures. Runner completeness and causal fit therefore agree for the discard failures but **disagree for the full retry failure set**. The satellite-content suite remains green on the head (544 tests); F1–F3 remain resolved. This is a verification handoff, not a claim of a new leaf product defect.

### Shared discard failure

`bun test --isolate ./.claude/skills/admin-satellite-discard/test/` again fails the same four tests on both head and base with `SATELLITE_APPROVAL_STALE_AUDIT`, `completed_at=2026-10-01T12:00:00.000Z`, `ttl_days=30`, as documented above. Existing covering report: https://github.com/Tamdoma/tamdoma-framework/issues/521. No new report was filed for the retry-only failures because the base did not reproduce them. Nothing was posted to GitHub or Discord in this pass.

### Disposition

The merge skill requires `check.fix` after a failing known-red comparison. A must reproduce the failed units with their narrowest commands through run-check, retaining current output and preserving runner semantics; run-check must not run the entire configured merge suite. The commands, arguments, head/base SHAs, rejected run, failed comparison and errors are recorded above for A's repair/report. No expectation correction, check skipping or adjacent product change was made by B.

Completion-owner briefs were gathered (the evidence-provenance issue's leaf brief, plus all epic leaf briefs for completion context), but no green merge receipt exists, so no merged gate or push was attempted and no broadcast is due. Request `check.fix` under this same attempt.

## 2026-11-01 re-check after de838af0 — narrow retries green

Verdict: **ready**. Base remains `49217fd227e9d045edc986e0b3de13a146c63a54`; rejected and reviewed head both remain `d3a1a0d0ab56960a083a7d06e9d6fbdea2a615ed`. No commits, diff, rebase or worktree changes since the prior review. Read back `check b-retry-review-state: 0 implementation/check-b-retry-review-state-1793525264770-1967407.log`.

A's latest report records the rejected merge, the DNS/browser/server failures, each unit's current green retry and the runtime-pin correction. Compared its evidence with the rejected full-run logs already read above. Read the current kept logs through `akrogon log`:

| Previously failing unit | Current result and kept evidence |
| --- | --- |
| Playback probe | `check retry-playback: 0 implementation/check-retry-playback-1793524681783-1628007.log` — 7 pass, including the no-matching-video case that timed out. |
| EmDash kit | `check retry-emdash-kit: 0 implementation/check-retry-emdash-kit-1793524784083-1692628.log` — 135 pass, including both previously failing server-start cases. |
| Version migration | `check retry-version-migration: 0 implementation/check-retry-version-migration-1793524849161-1760426.log` — all positive, no-op and expected-refusal fixtures pass, ending `version-migration: ok`. |
| Variant parity | `check retry-variant-parity: 0 implementation/check-retry-variant-parity-1793524904813-1789443.log` — browser scenarios, import isolation and failure-reporting checks pass. |
| Hero first paint | `check retry-hero-first-paint: 0 implementation/check-retry-hero-first-paint-1793524973243-1803148.log` — painted-route and gate cases pass. |
| Hook selftests | `check retry-hooks-selftest-pinned: 0 implementation/check-retry-hooks-selftest-pinned-1793525202348-1858306.log` — all 4819 tests pass, including the three previously failing build/replay cases. |

The commands and arguments for these units are in the prior merge entry. These are completed green reruns of those units on the same head, not a new full merge run. Their prior retry-only errors are inconsistent results; no leaf repair or test weakening was needed.

The initial hook retry (`check retry-hooks-selftest: 1 implementation/check-retry-hooks-selftest-1793525019289-1808942.log`) ran all 4819 cases but failed only the runtime-pin assertion under ambient Bun 1.4.4. A reran the same suite with the repository's `node_modules/.bin` first on PATH, matching the configured runner's Bun revision `620b50f6a`, and all cases passed. Read `bun-runtime-pin.test.ts` and the final log: the runtime requirement and all three original failure cases are exercised, with no filtering or configuration edit. This is a justified environment correction preserving the suite and its checks, not a bypass. `check b-retry-pin-contract: 0 implementation/check-b-retry-pin-contract-1793525281113-1991272.log` also records the existing green leaf receipt.

F1–F3 remain resolved. No new product behavior, documentation, AREA.md, test expectation, helper or fixture changed, so no new Test-Change trailers or criterion reruns are required. The prior green satellite-content proof (544 tests), deliberate-break evidence and required leaf receipt `2fc3710a-12cc-4666-8fbc-dad1b76e9b7e` remain current for this exact tree and config. B reran no checks without cause and committed nothing.

The separate four discard failures remain established base failures, tracked by https://github.com/Tamdoma/tamdoma-framework/issues/521. These narrow green retries do not replace the next required full merge verification or turn the previous failed known-red comparison into a passing receipt. No operator action, reusable Nit or outstanding leaf Fix remains.

Disposition: request `merge` with verdict `ready`.

## 2026-11-01 merge attempt 4560b364 — known-red comparison accepted

Attempt `4560b364-f482-4772-b0a1-584f3850bbbb`. Rebase target/base `a089ff6a21c8f29950323257961dc3a18d512eb2`; applied/tested head `0d93e31059b66333a96f6cfcb85eb447f1ddccec`. B computed the range-diff from prior reviewed base/head `49217fd227e9d045edc986e0b3de13a146c63a54..d3a1a0d0ab56960a083a7d06e9d6fbdea2a615ed` to this base/head: all eight commits are equal. Clean worktree; no B code change, commit, fetch or rebase. Read back `check b-merge3-context: 0 implementation/check-b-merge3-context-1793526117232-2458319.log`.

Completed verification and read back the kept logs:

| Run | Command | Result |
| --- | --- | --- |
| Initial head `36495454-1cd5-4c19-88e9-b74eb34c1e41` | `akrogon verify --attempt 4560b364-f482-4772-b0a1-584f3850bbbb` | Setup 0; `bun run framework:verify` exit 1; only the four discard approval failures. Log `implementation/check-verify-1793526093492-2273334.log`. |
| Unchanged-head retry `b770f298-ae9f-4c71-b4bd-3aa6fe9757e9` | `akrogon verify --attempt 4560b364-f482-4772-b0a1-584f3850bbbb` | Setup 0; same full command exit 1; exactly the same four failures. Log `implementation/check-verify-1793526375313-2458524.log`. Satellite-content suite: 544 pass, 0 fail. |
| Base comparison `28552bc4-8b20-4980-b110-ef8a0be48478` | `akrogon verify --attempt 4560b364-f482-4772-b0a1-584f3850bbbb --known-red` | Base setup 0; same full command exit 1 on `a089ff6a`; exactly the same four real test failures. Log `implementation/check-verify-1793526631793-2643835.log`. Overall comparison **exit 0**, `verify known-red 0d93e310...: pass`. |

The only failing unit on all three runs is `test:satellite-update-discard`, invoked as `bun test --isolate ./.claude/skills/admin-satellite-discard/test/`. Its four failing tests are the discard-envelope invalidation, recorded-intent approval success, failing re-review refusal and missing-purchase-caps refusal listed above. The fixture's October 1 audit timestamp crosses the 30-day TTL and reports `SATELLITE_APPROVAL_STALE_AUDIT`. Both head and base completed real named tests. B's runner-completeness and causal-fit judgment agrees with the comparison: no head-only failures, no leaf done-criterion failure, no check skipped. The earlier DNS/browser failures did not recur in these completed runs.

Receipt evidence: `check b-merge3-receipts: 0 implementation/check-b-merge3-receipts-1793526659323-2824532.log`, including the base receipt's explicit comparison to the head retry. Acceptance is under the known-red rule, not a claim that the four shared tests passed.

Applied seed-issue's lifecycle covering-report rule within this pass: the connected GitHub read confirmed open report https://github.com/Tamdoma/tamdoma-framework/issues/521 describes the identical timestamp/TTL defect and four tests. No duplicate issue or comment was posted.

Last operation: existing report found https://github.com/Tamdoma/tamdoma-framework/issues/521
Next: none existing report found

The evidence-provenance completion owner's leaf brief has been gathered. Proceed to the tested-head merge gates, then command-owned push/completion under this attempt. No advisory finding, operator action or live fixture remains.
