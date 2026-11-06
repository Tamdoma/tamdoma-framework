# Review B: passed-outcome-verdict

Date: 2026-11-05. Phase: check.review. Verdict: **ready**.

Base: `d2939bbfed10e02bfc49179aa38859a37b5456b9`.
Reviewed head: `a6ec889b86d13dee635b301be6b379499e84e9bd`.

## Findings

No Fixes or Nits. Reviewed the whole six-file diff against the brief, locked design, plan and implementation report, without reading the peer review. No code changes or commits made.

## Behavior and scope

- V1: The hub changes only the empty live non-break evidence branch to require `completion_outcome === 'passed'`. The blocked-without-evidence rule, carried-break check and accepted-current evaluation remain intact. No completion-time requirement was added to partial attempt views.
- V2: The manifest own-record check uses the design's exact acceptance excusal before rerun proof. Traced `recordExcusedByProof` and `supersededWindows` through `triageRefusals`, including the separate hard-break timing/scope guards.
- V3: The sibling waiting list uses the hub with freshness read once. Unfinished records still wait and the selected record remains excluded. The real CLI replay proves the passed sibling disappears from the waiting result.
- V4: No evidence writers, preserved-copy writers, killed-run classifier, replay selector, retention logic, client `.spec`, runner configuration or dependencies changed. Existing killed-run replay tests remain green.

Opened `docs/reference-index.md`, both area entry points, `.claude/workflow/orchestrator/residue-triage.md`, `verification.md`, the parallel close contract and `.claude/docs/phase-lifecycle.md`. No documented contract needs changing: recheck already recovers verified completion and phase close already admits cleared evidence. No `AREA.md` changed, so no changed-area path listing applies.

## Verification evidence

Read the retained logs with `akrogon log`. The final full-file runs exercise the same three planned files and cases, without filters or disabled tests. Their abbreviated filename selectors resolve to the named files, as their logs show. All final runs occurred after the last test/helper change and after the reviewed head was committed. No proof-command correction or replacement of planned coverage occurred.

| Evidence | Result | Kept check line |
| --- | --- | --- |
| Residue verdict full file | 23 pass, 0 fail | `check pov-final-rv: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-final-rv-1793890204286-3072852.log` |
| Phase decision full file | 125 pass, 0 fail | `check pov-final-pa: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-final-pa-1793890204690-3073018.log` |
| CLI replay full file | 49 pass, 0 fail | `check pov-final-pr: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-final-pr-1793890220318-3073158.log` |
| Hook typecheck | Clean | `check pov-final-tc: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-final-tc-1793890226888-3076312.log` |
| Configured cheap check through verify | Green | `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-cheap-1793890251190-3076964.log` |

The completed leaf verify receipt is `8dec3130-b5e5-4b8d-9e72-0faf66182c04`, SHA `a6ec889b86d13dee635b301be6b379499e84e9bd`, tree `4bc52ad3cc7b204d8341ccc897150332ed259d5e`, setup 0, cheap 0. Inspected its kept output and causal fit. Receipt and call-chain evidence: `check pov-b-verify-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-b-verify-receipt-1793890368911-3105808.log`.

Reused current green evidence rather than rerunning unchanged proofs. No merge checks ran in this seat.

## Criterion and red-proof audit

- C1: Real recheck writes `passed`, preserves the evidence bytes, and manifest advance closes. Before implementation the same replay refused closure with uncovered unit `u1`: `check pov-pr: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-pr-1793889693104-3042253.log`.
- C2: The stored passed-state decision advances without a new command or migration. Base refusal and manifest refusal are recorded in `check pov-pa-base2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-pa-base2-1793889743288-3043712.log`.
- C3: The manifest close and later sibling recheck both pass. Removing the manifest excusal makes its close test fail: `check pov-v-upc: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-v-upc-1793889803844-3049679.log`. The base replay log above also shows the passed sibling incorrectly waiting.
- C4: Current full-file logs retain refusal for blocked evidence, post-open breaks, voided acceptance, early attempts and other workers. Read the deliberate-break logs `check-pov-v-clear-1793889796644-3048273.log`, `check-pov-v-carry2-1793889799607-3049129.log`, `check-pov-v-acc-1793889702752-3042608.log`, `check-pov-v-timing2-1793889747059-3043824.log` and `check-pov-v-scope-1793889749631-3043933.log`, all under `implementation/` and all exit 1, confirming the relevant assertions turn red when their guard is broken.
- C5: Legacy no-outcome verdict remains blocked in the final residue suite. The widened-outcome violation turns it red: `check pov-v-outcome: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-v-outcome-1793889793565-3045850.log`.
- C6: The real recheck asserts unchanged evidence bytes. The replay suite also passes the landed-log killed-run case and the HALT-handback veto. The diff leaves their classification and selection unchanged.

The full residue base run also isolates the intended natural red: `check pov-rv-full: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-rv-full-1793889838524-3053118.log`. Seeded state feeds the real hub, decision and CLI boundaries. None mocks the changed unit under test. These intentional planning reds are resolved by the final runs, not outstanding failing checks.

## Test-Change trailers

Enumerated `d2939bbfed10e02bfc49179aa38859a37b5456b9..HEAD` and applied `src/test-files.ts` from the registered akrogon repository. Only `0e126a9e62381c49b5c39e052bb843b7837be090` changes existing matched test files. Its trailers are:

```text
Test-Change: .claude/hooks/tests/residue-verdicts.test.ts brief criteria 1,4,5: hub verdict cases for passed-over-stale-evidence, post-open break carry, unaccepted and voided residue, and no-outcome records
Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts brief criteria 2,3,4,6: rerun close on a stored passed record, manifest-phase unit count, blocked/carried/out-of-scope refusals, evidence text unchanged
Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts brief criteria 1,3,6: real recheck-completion pass over an unrun-gate record replaces the dispatch break and closes the manifest phase; sibling recheck no longer lists the passed attempt
```

Each trailer matches its cited brief outcomes and actual additions. Existing assertions, fixtures and recorded outputs are retained. The other three commits change production code only. Enumeration evidence: `check pov-b-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-b-context-1793890295612-3097535.log`.

## Operator actions and remaining work

None. No covered live or paid operation is planned or present in the proof logs, so grant launch accounting does not apply. No reusable Nit or lesson remains to record.

Requested destination: merge, verdict ready. The phase command's result determines actual movement.

## Merge wake: 2026-11-05

Attempt: `dfc0978d-d03e-4ecd-97fb-c2cb53098d11`. Wake: red. Rejected merge verify run: `48d94569-ca03-48ce-ba0d-22b7285dfd63`.

Rebase target and recorded base: `d2939bbfed10e02bfc49179aa38859a37b5456b9` (`origin/main`). Prior reviewed head, applied top and rejected tested head: `a6ec889b86d13dee635b301be6b379499e84e9bd`. The worktree is clean and remains at the applied top. No fetch, rebase, repair, commit or push was performed by this seat.

The command already ran `akrogon verify --attempt dfc0978d-d03e-4ecd-97fb-c2cb53098d11`. Its merge receipt records setup 0 and the configured command `bun run framework:verify` exit 1, with log `/home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-verify-1793890767011-3112458.log`. Read the receipt and failing output with `akrogon log`. The completed hook runner reports 4994 pass, 1 fail across 330 files.

### F1: existing close-branch fixture omits the required log path

Actual source: the configured `bun run framework:verify` invokes `hooks:selftest`, which runs `.claude/hooks/tests/residue-disposition-branches.test.ts`, test `close branch > failed window supersedes its break once its units prove complete`. At lines 294-297 its handcrafted `records` views omit `log_path`, although the stored dispatch immediately above has `log_path: 'l.md'`. `closeRefusals` casts these incomplete views with `as never` into the real `triageRefusals` boundary.

The leaf's changed `unitsProvenComplete` now calls `recordExcusedByAcceptance` before scanning rerun proof. That reaches `attemptEvidenceClear` -> `attributedProblems` -> `normalizeRepoRelative(undefined)` after unit proof succeeds. Consequence today: the required merge check throws instead of reaching the existing expected break-supersession assertion. This is a fixture/caller-contract mismatch exposed by the leaf's new call, not an unrelated base failure or an intermittent check.

Failing output excerpt:

```text
TypeError: undefined is not an object (evaluating 'filePath.replace')
at normalizeRepoRelative (.../infrastructure/paths.ts:86:22)
at unitsProvenComplete (.../workflow/scripts/advance-phase.ts:405:55)
(fail) close branch > failed window supersedes its break once its units prove complete
```

Read-first evidence: `check pov-merge-failure-source: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-merge-failure-source-1793890817488-3322309.log`. No production missing-log-path source was established. Repair the test's caller inputs to satisfy the existing contract rather than weakening the verdict or adding an undefined fallback.

### Handed to A

F1 requires a test-fixture correction, outside the merge seat's enumerated mechanical repair classes. Preserve the test's behavioral assertions. The narrow reproducer for A is `bun test --isolate ./.claude/hooks/tests/residue-disposition-branches.test.ts -t 'failed window supersedes its break once its units prove complete'`, run through `akrogon run-check` under the repository runner setup. Record the reproducer red on the rejected head, the corrected fixture's current green run, the exact repair and its `Test-Change` trailer, plus the required verification evidence in `implementation/report.md`.

No full-suite retry or known-red comparison was run because the failure has a direct cause in this leaf's diff. No operator action, live proof or paid operation is needed. Requested ending: `check.fix` for A, with this attempt ID. The command's result determines actual movement.

## Re-check after check.fix: 2026-11-05

Verdict: **fix**, for the repair evidence record only.

Repository base remains `d2939bbfed10e02bfc49179aa38859a37b5456b9`. Repair diff reviewed: `a6ec889b86d13dee635b301be6b379499e84e9bd..215572e8d2d394392df8e82382f3f88000249254`. No branch refresh occurred, so no range-diff is needed. Worktree clean. The only repair is commit `215572e8d2d394392df8e82382f3f88000249254`, adding the two required fixture log paths. No assertions, production code, runner configuration or other fixture inputs changed. No documented behavior changed and no AREA file changed.

### F1 resolved

The old record view now uses `l.md`, matching its stored dispatch, and the replacement view uses `/.spec/testing/logs/h-sup-new.md`, matching its handoff. This repairs the missing-field caller contract without a fallback or weakened verdict.

Read the retained evidence with `akrogon log`:

- `check pov-fix-repro: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-fix-repro-1793890910942-3343552.log` shows the original TypeError in the same test and call chain as the rejected merge.
- `check pov-fix-verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-fix-verify-1793890931220-3376737.log` shows that case green, reaching all three assertions.
- `check pov-fix-file: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-fix-file-1793890933572-3379148.log` shows all 13 cases green, with 42 assertions.

The new `Test-Change` trailer is:

```text
Test-Change: .claude/hooks/tests/residue-disposition-branches.test.ts review-B F1: merge verify run dfc0978d red — fixture views lacked the required log_path once recordExcusedByAcceptance reads it
```

Accepted against F1's configured merge failure and the concrete stored-dispatch/handoff fields. The short merge-attempt reference resolves through F1. The previous three trailers remain covered by the initial review. Diff/trailer evidence: `check pov-b-recheck-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-b-recheck-diff-1793891138427-3540952.log`.

### F2: missing exact repair-proof commands in implementation/report.md

Source: the `check.fix` report appended for rejected merge attempt `dfc0978d-d03e-4ecd-97fb-c2cb53098d11`. It records the failing configured command and output, the repair, before/after heads, check labels and results. It does not record the commands and arguments actually used for `pov-fix-repro`, `pov-fix-verify` or `pov-fix-file`. The kept logs contain test output rather than invocation arguments.

Consequence today: the red/green repair proof cannot be replayed from its report or checked for exact runner/selector equivalence. The explicit check.review rule for a repair after a red merge requires the report to carry the rerun command and arguments, base/head and green result, and treats missing evidence as a Fix. This is a missing repair-pass evidence record, not a new product defect or a request to rerun the full merge suite.

Required correction: record the exact existing invocations and arguments beside their check labels and associate them with the reported rejected/repaired heads and unchanged base. If the original invocations cannot be established, supply an explicit current narrow proof command and its result and state what is unknown. Preserve existing red output and green results. No production or test changes are requested.

Report evidence read-back: `check pov-b-recheck-proof-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-b-recheck-proof-context-1793891163450-3544896.log`.

The current leaf verify receipt `889bdb27-bc47-4f67-9368-f609f03f84e7` records setup 0 and cheap 0 on repaired SHA `215572e8d2d394392df8e82382f3f88000249254`. No merge suite was rerun by this review seat. Earlier brief proofs exercise unchanged code and remain applicable. No operator action, covered launch or reusable Nit remains. Requested destination: check.repair, verdict fix, solely for F2.

## check.repair: 2026-11-05

F2 resolved in `implementation/report.md`: recorded the rejected verify invocation,
unchanged base, rejected/repaired full SHAs, retained red output, exact new narrow
and full-file commands with arguments, and their current green results. The old
invocation arguments could not be recovered from A's recorded session and are
explicitly marked unknown rather than inferred from test output. This follows
F2's requested alternative of an explicit current proof.

Before evidence: the previous report gave only `check pov-fix-repro: 1`,
`check pov-fix-verify: 0` and `check pov-fix-file: 0`. After evidence:

- `check pov-f2-case: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-f2-case-1793891348785-3552797.log`: the affected case passes with all 3 assertions.
- `check pov-f2-file: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-f2-file-1793891348791-3552798.log`: all 13 cases pass, 42 assertions.

Read both new logs and the retained original red with `akrogon log`. Repository
setup ran first under the configured installation lock. No proof command,
dependency, test, fixture or production code changed. The earlier done-criterion
proof inputs remain unchanged, so no further criterion rerun is needed.

The report and this review are pass artifacts under the authoritative leaf,
outside the code worktree. No tracked change or code commit was needed for this
artifact-only repair. Head remains `215572e8d2d394392df8e82382f3f88000249254`.
F1 remains resolved. No Handed to A item, operator action, covered operation or
reusable Nit remains. Ready for the merge move and its required leaf verification.
