# Review B: block-ledger-codes

Date: 2026-12-04. Phase: check.review. Verdict: **fix**.

Base: `a6e1e6048e30561a226eaabed1227ba4f1505b92`.
Reviewed head: `a20d01143e9cb151590a646ac115573bb8283cce`.
Worktree was clean. Review was independent of slot A's review. No code or test was edited, no covered operation was launched, and no new check was necessary to establish the findings below.

## Fixes

### F1: Restore the planned criterion-4 proof and correct its report

Source: `implementation/report.md:28,42` substitutes a seven-file decision run for the nine-file command in `plan.md` under “Criterion 4 — decisions unchanged.” It says two planned files were removed by main. The files it names, `pretool-skill-scope.test.ts` and `issue-lifecycle-scope.test.ts`, are absent but are not in that planned command.

The saved `c4-decisions` run actually executed `validate-spec-path`, `validate-deploy-accounts`, `validate-partner-identity`, `pretool-personal-browser`, `typed-entry`, `write-lane-reachability`, and `validate-orchestrator-work`. It omitted four planned files that all still exist on the reviewed head:

- `.claude/hooks/tests/selection-fields.test.ts`
- `.claude/hooks/tests/validation-profile.test.ts`
- `.claude/hooks/tests/batch-assignment-staging.test.ts`
- `.claude/hooks/tests/fork-scratch.test.ts`

Trace: a live `Path.exists()` listing of all nine planned paths returned true for each. `akrogon log implementation/check-c4-decisions-1796342449232-2539154.log` lists the seven executed files and ends with 83 pass / 0 fail. The configured cheap check does not run `hooks:selftest`, so its green receipt does not supply these omitted cases.

Consequence today: the report declares preservation of Write/Edit decisions proven while dropping the planned selection, profile, batch-assignment and fork-scratch regression cases. This is a material verification gap against brief criterion 4 and the check-issue requirement that planned tests keep running. The substitution fails the proof-command correction equivalence guard because the same tests and cases did not run.

Repair: run the existing, unchanged nine-file `c4-decisions` command exactly as recorded in `plan.md`, retain its current-head result through `akrogon run-check`, and correct the report's base-shift and verification claims. No product or test edit is needed for this finding. The report should also remove its nonexistent criteria 5–7 and its claimed `c1-entry` row-field assertions: the brief has four criteria, and the actual entry test asserts `source`, `code` and `diagnostic`, not the `skill`, `rule`, `session` or `attempt` values claimed at report line 50. Its claimed `code: orchestrator-work` contradicts the actual expected `orchestrator-write`.

## Nits

### N1: The typed-entry pass-path ledger assertion observes only the state after the call

At `.claude/hooks/tests/typed-entry.test.ts:133-136`, `expectPassWithoutLedger` captures `before` after its `SpawnSyncReturns` argument has already been produced by `runHook`. Its two ledger reads therefore surround assertions, not the hook invocation. An allowed hook invocation appending an unwanted row would still satisfy this assertion.

Deferred because the product's existing pass branches return before the new append, no reachable product defect that writes a pass row was found, and zero rows on pass is not a separate brief done-criterion. The independent pass/deny protocol checks remain effective. Promote this to a Fix if a real allowed invocation produces a ledger row, or if a done-criterion requires this negative behavior without another effective proof. No extra test or issue is requested for this Nit.

## Verification evidence

Read the retained outputs through `akrogon log` rather than treating report summaries as proof:

- `check c1-entry: 0`, `implementation/check-c1-entry-1796342439111-2537497.log`: 27 pass, 122 assertions. All six spec-path codes are covered at the pure validator surface, with entry cases for the reachable families. State-transition is covered at the validator surface. D8 and D9 accurately describe the entry's missing previous-state input and the earlier orchestrator-output refusal.
- `check c3-typed: 0`, `implementation/check-c3-typed-1796342442814-2538467.log`: 6 pass, 38 assertions. Both refusal paths verify one additional row, the code, resolved skill and session. The pass-row claim is limited by N1.
- `check c3-browser: 0`, `implementation/check-c3-browser-1796342443148-2538617.log`: 9 pass, 86 assertions. Denial row and an independent no-row pass case are green.
- `check c4-decisions: 0`, `implementation/check-c4-decisions-1796342449232-2539154.log`: 83 pass across seven files. Green for that scope only, with F1 recording the omitted planned cases.
- `check cheap: 0`, `implementation/check-cheap-1796342509745-2541350.log`: configured cheap checks green, including `hooks:typecheck`. The log identifies the reviewed base and head. Timings records also confirm setup exit 0 and cheap exit 0 after the final test changes. No full check rerun was needed because the head and inputs were unchanged.
- Red-first evidence: `check-c1-tests-red4-1796340487055-1905833.log` ends 1 pass / 26 fail, `check-c3-typed-red-1796340576708-1909499.log` ends 4 pass / 2 fail with missing refusal rows, and `check-c3-browser-red-1796340617831-1913837.log` ends 8 pass / 1 fail with a missing denial row. Final green proofs above ran after both test corrections.

The product diff changes message prefixes, code extraction and the two refusal append sites. Validator conditions, reply JSON construction and exit codes stay unchanged. `appendLedgerLine` remains the shared writer. Both stdin and manual Write/Edit paths use the same code/message helper. Existing bracket producers use the supported lowercase/hyphen codes. No paid sessions or grants are involved. There are no known-red checks or operator actions.

## Test-Change trailers

Enumerated from `git log a6e1e6048e..HEAD --format='%H%n%B'` and checked against the installed `src/test-files.ts` path rule:

1. `c5d8552538`: `.claude/hooks/tests/typed-entry.test.ts` — adds refusal row assertions and pass assertions, moves subprocesses to a temporary git repo. Brief criterion 3 supplies the source. Existing decision assertions remain.
2. `c5d8552538`: `.claude/hooks/tests/pretool-personal-browser.test.ts` — adds the denial row assertions and no-row pass case, moves subprocesses to a temporary git repo. Brief criterion 3 supplies the source. Existing decision assertions remain.
3. `b4d21c3c01`: `.claude/hooks/tests/typed-entry.test.ts` — fixes the refusal baseline evaluation order. The worker mismatch recorded in the report and the old call's left-to-right argument evaluation support the correction. No accepted assertion value is widened. N1 identifies the separate, uncorrected pass helper.
4. `fe97837f0f`: `.claude/hooks/tests/write-ledger-codes.test.ts` — adds the fixture config sentinel. The existing `ensureSpecExists` behavior explains the worker's observed workspace overwrite and wrong refusal family. No assertion is changed.

The initial addition of `write-ledger-codes.test.ts` is a new file, so it needs no old-file trailer. No test, fixture, runner configuration or existing regression assertion was deleted by this leaf. All later old-file changes carry their path-specific trailers.

## Documentation and scope

Opened `docs/reference-index.md`, the changed `.claude/hooks/AREA.md`, and its hook README and validation documentation. The AREA line now names the exit-0 ledger writers and the Write/Edit code rule. The other pages describe decision behavior, which this diff preserves.

One Python command extracted AREA's backtick paths and listed their existence from the repository root. All full static source and documentation pointers exist, including the entry, enforcement engine/rules, block ledger, hook state, halt signal, context delivery, paths/security, pretool-agent, validation directory, sandbox preload and three See-also pages. Short filenames are contextual references, and `.spec/` entries describe generated runtime state rather than committed source. No missing pointer with a present-day consequence was found. The reference index still points to this AREA. No lesson line was removed in the diff, and `learnings/LESSONS.md` was not review input.

## Disposition

Request `check.repair` with verdict `fix` for F1. N1 remains non-blocking. Slot B can repair F1 with the unchanged planned proof and a report correction.

Phase command: `akrogon phase block-ledger-codes check.repair --slot B --verdict fix` returned `recorded`. This records B's verdict and waits for the other initial review. It does not confirm movement to repair.


## check.repair — 2026-12-04: routing before edits

Incoming base/head remain `a6e1e6048e30561a226eaabed1227ba4f1505b92` / `a20d01143e9cb151590a646ac115573bb8283cce`. Both initial reviews have now been read. All Fixes stay with B:

- A-F1 / B-F1: restore the unchanged planned nine-file decision proof and correct the false missing-files explanation. This needs existing proof and a record correction, with no product change.
- A-F2 / B-N1: correct the typed-entry pass helper's baseline capture using the existing six cases. The source is plan criterion-3 proof's zero-row pass outcome and the observed evaluation order. B will record the old test green with an injected pass-row write, the corrected test red under that same break, and green after restoring product code. This correction supersedes B's initial Nit disposition.
- A-F3 / B-F1's report claims: replace the nonexistent criteria, byte-level assertions, entry case, negative controls and row-field claims with the actual test evidence. This is a separate record correction.

No Fix changes a locked decision, needs new machinery, changes a model choice or widens a live action. There are no operator actions or items handed to A. Product files will be temporarily changed only for deliberate-break evidence and restored before completion. No permanent product change is planned.


### Repair results

All incoming Fixes are repaired. Repaired head: `87591dd71310911267dfd847daef0a34e339ca2a`. Base remains `a6e1e6048e30561a226eaabed1227ba4f1505b92`.

**F1 (both reviews):** ran the unchanged nine-file command from plan.md exactly as written. `check c4-decisions: 0 implementation/check-c4-decisions-1796343392158-2672568.log` records 107 pass / 0 fail / 707 assertions across nine files on the committed repaired head. The old command ran five of these nine plus the two separately planned exit-0 suites, with 83 passing tests and four planned files omitted. The replacement restores all planned cases; the separate typed-entry and browser commands remain part of the proof set, so none of the old seven files loses proof. The old seven-file run was green, not a failed command. Its actual scope contradicts the report's claim that only deleted files were omitted. As an equivalence check, temporarily disabling the existing spec-path traversal refusal made the same nine-file scope red: `check b-f1-decisions-break: 1 implementation/check-b-f1-decisions-break-1796343381155-2670908.log`, 103 pass / 4 fail. Restoring that one condition gives the green result above. The report now describes the actual omission and the corrected result. No branch file changed for this proof/record repair, so no additional commit is needed.

**A-F2 / B-N1:** commit `87591dd713` corrects the existing pass helper and all three call sites. Old value: the expected count was read inside the helper after `runHook` completed. New value: each caller reads `rowsBefore` before `runHook` and passes it into the helper. Assertions still require exactly zero added rows; the same six tests and 38 assertions run, without filtering or widened expectations. Source: plan criterion-3 proof explicitly requires zero rows on pass, and the injected unwanted append demonstrated the old assertion accepting contrary behavior.

- Old assertion on broken behavior: `check b-f2-old-pass-row-break: 0 implementation/check-b-f2-old-pass-row-break-1796343327730-2665213.log`, 6 pass / 0 fail. The temporary product break appended a real ledger row in the existing positional/unknown command allow branch before `exitAllow`.
- Corrected assertion on the identical break: `check b-f2-corrected-pass-row-break: 1 implementation/check-b-f2-corrected-pass-row-break-1796343344876-2667715.log`, 3 pass / 3 fail. The positional, admin-mini-blueprint and unregistered cases all detect one unwanted row, while both refusal cases and the kindless case keep running.
- Restored product: `check c3-typed: 0 implementation/check-c3-typed-1796343357221-2668215.log`, 6 pass / 0 fail / 38 assertions after the final test edit. The following commit changed no content beyond those already tested bytes.

The earlier repair `b4d21c3c01` fixed only the two refusal call sites and missed the pass helper's internal after-call capture. Searched every `expectPassWithoutLedger` call and every ledger-count baseline in the two affected exit-0 test files. All three pass-helper calls are now fixed; the two refusal calls already capture before invocation, and the personal-browser no-row case already captures before `runHandler`. No other instance of the same capture-order defect was found in those affected files. Both deliberate product edits were restored with `finally`; the committed repair contains no product change.

The new commit's final trailer is `Test-Change: .claude/hooks/tests/typed-entry.test.ts correct baseline capture for the existing three pass cases per review-A.md F2 and plan criterion-3 zero-row outcome; old assertions passed an injected unwanted pass row, corrected assertions reject it, no case or expected value widened`. Its source and reason match the evidence above.

**A-F3 / B-F1 report claims:** corrected `implementation/report.md` in the authoritative leaf folder. Before: the report claimed criteria 5–7, byte-level assertions, a `state-transition-invalid` entry case, `.issues/`/`.pi/` controls, and `skill: partner` / `rule: orchestrator` / `code: orchestrator-work` entry assertions. After: the record maps only the brief's four criteria, distinguishes source-diff preservation from actual decision/reply-field assertions, limits state-transition evidence to its spawned validator surface, names the actual spec-path entry families, and states precisely which ledger fields are asserted. The entry case expects `orchestrator-write`; it does not assert rule/skill/session/attempt. The report also identifies the real post-rebase refusal-correction commit `b4d21c3c01`. Before evidence is preserved in both initial reviews; after evidence is the corrected report and the unchanged test assertions. This is a leaf artifact outside the code worktree, so it remains with the leaf artifacts rather than being added to a code commit.

### Final verification and disposition

`akrogon verify` ran on committed head `87591dd71310911267dfd847daef0a34e339ca2a` through owned terminal t4zr, exited 0, and printed:

- `verify setup: 0 implementation/check-setup-1796343416454-2674707.log`
- `verify cheap: 0 implementation/check-cheap-1796343437648-2674707.log`
- `verify leaf 87591dd71310911267dfd847daef0a34e339ca2a: green`

Read the kept correction and proof logs back with `akrogon log`, and read t4zr's completed output before removing that owned terminal. The configured setup ran before dependency-using proof. No merge check was run. Existing `c1-entry` and `c3-browser` green evidence remains valid: the repair changes only typed-entry.test.ts, which neither command imports or executes, with product/helper/fixture/config/lockfile bytes unchanged. The typed-entry proof was rerun after its latest edit; the nine-file proof was restored and run on the committed head. The code worktree is clean and its only permanent repair diff is the typed-entry test correction.

No Fix remains, nothing is handed to A, and no operator action is open. B's only Nit was the pass baseline issue, now repaired as A-F2, so no reusable Nit remains to record as a lesson. A's hypothetical ordering and message-less-fallback Nits do not justify additional work. Request `merge` with all Fixes resolved.

Phase result: `akrogon phase block-ledger-codes merge --slot B` exited 0 and printed `moved merge`. The command now owns the merge run.
