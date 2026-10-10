# Slot B review — 2026-10-08

Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`.
Reviewed head: `90c318f77085836d5f27b8dcdbab1dfdd8c0d462`.
Verdict: **fix**.

## Scope and evidence

Reviewed the complete three-file diff against brief, design, plan and implementation report. Debate is off, so positions/rebuttal artifacts are absent as expected. No peer review was read. No code was edited or committed.

The generator removes only `_generated` and sorts the existing traversal result. `_version`, hashing, file selection and invocation stay intact. Consumer search confirms the live checksum utility uses `.spec/checksums.json`, not this manifest. Opened `docs/reference-index.md`, hooks `AREA.md` and hooks `README.md`; no documented behavior changed. No AREA.md is changed in the diff.

Verified every committed manifest hash against disk: zero mismatches, keys sorted, no removed paths. Added paths are the new test plus the two pre-existing omitted tests identified by the report. The full regeneration is within D5.

Ran the configured locked dependency setup, exit 0, then `bun test --isolate ./.claude/hooks/tests/manifest-deterministic.test.ts`: exit 0, 4 pass, 0 fail, 17 assertions. Real scratch git rebases show the legacy timestamp conflict, clean far-apart merge without the timestamp, and preserved same-entry conflict. Real generator double-run is byte-identical. Scratch fixtures were removed by afterEach. Worktree remains clean and `git diff --check` passes.

Reused implementation evidence for hooks:typecheck and all configured checks: parity 23/0, contracts ok, test and test_changed exit 0, selftest 2500 pass / 2 todo / 0 fail across 176 files. No code change or specific concern requires repeating those gates. Reported fail-first restores the base generator and yields 3 pass / 1 fail, then 4 pass with the change. No merge_checks were run in review.

Re-ran all four AC4 quoted grep searches verbatim against authoritative issues evidence. Re-ran the report's Python measure: 24 merged leaves in 23 sessions. The dist-root-binding/section-content-authority pair shares session `01a116b3-3e31-77e2-848f-4c45d5ca51f7`. Checked the cited merge evidence and the live log producer for the concern below.

## Fixes

### F1 — Count verify executions separately from completed merge sessions

Location: `implementation/report.md` and `implementation/solo-causes.md`, Leaves-per-verify measure.

Actual source: the report's supplied merge-driver command reads real `issues/log.jsonl` records with `to == merged`, groups by agent session, and prints the number of groups as `verifies`. Akrogon's `src/log.ts:32-54` records phase moves and obtains `session` from the pane's agent session. It does not record each verify invocation.

Concrete trace: authoritative `issues/closed/components-shape-batch/shape-batch-retire/review-B.md:862` records a completed full `framework:verify` with exit 1. Lines 868-870 record a second full run with exit 0 on the same head after setup correction. The report's command counts only one group for shape-batch-retire. Independently, `issues/closed/placeholder-scope/placeholder-binding-scope/review-B.md:350` records a failed full verify and line 472 records the later successful full verify, while the command again counts one group.

Consequence today: the command reports 23 verifies even though these two real leaves alone establish additional full verify executions excluded from that denominator. Failed/open runs are also excluded. The stated ratio measures merged leaves per completed agent session, and cannot measure leaves per full verify or the verification work saved by batching. Agent sessions are not guaranteed to identify a single successful merge run either.

Criterion hit: brief criterion 4 / AC4 / D6 require a readable leaves-per-verify measure after landing. This report gap is material to that required measurement.

Repair: correct the report and its embedded source artifact. Distinguish successful batch size from actual verify executions. Give a concrete procedure the merge driver can use after landing to record each full verify execution and the leaves it covers, including failed/repeated runs, using existing merge proof artifacts. Do not change akrogon or add a selector. Label unavailable historical execution totals as unavailable rather than treating merged-session counts as execution counts.

## Test-Change trailers

None in `9a2eaadc195c06c31229ab4c9e572044fb8bf18e..HEAD`. The only changed test path under akrogon's `src/test-files.ts` rule is newly added, so no existing assertion, fixture or recorded output requires a trailer/source justification.

## Nits and operator actions

None.

## 2026-10-08 check.repair

F1 repaired in the authoritative `implementation/solo-causes.md` and the identical embedded evidence in `implementation/report.md`. No plan/design or code change, no handed-to-A Fix and no operator action remain.

Before: the command printed `verifies: 23 leaves: 24` and the report defined leaves per verify using the completed-session group count.

After: the same query prints `completed sessions: 23 merged leaves: 24`, explicitly labels its scope, and makes no historical full-execution ratio claim. The report cites the two real failed-then-successful full verify sequences that the query cannot count. It now gives the merge driver a procedure in existing holder reviews/proof directories: record each invocation's attempt/ordinal, start/end, head, covered leaves, outcome and log, retain failures/repeats, link landings to their successful execution, and divide distinct landed leaves by all full invocations started in the reporting window. Component reruns, pre-verify stops and reused results do not add full executions. Pending landings and unfinished runs stay explicit. The worked two-leaf/two-execution example gives ratio 1 rather than the successful batch size of 2.

Commits: none. The only repaired files are untracked authoritative pass artifacts, as with the plan's artifact-only U4. They were saved under `leaf=` rather than copied into the code worktree or committed in the registered checkout. Reviewed code head remains `90c318f77085836d5f27b8dcdbab1dfdd8c0d462`.

Verification: re-ran every configured checks command, each with its printed locked dependency setup and the configured base. All exited 0. AC1-3 file proof: 4 pass / 0 fail / 17 assertions. hooks:typecheck: exit 0. Parity: 23 pass / 0 fail. Contracts: ok with unchanged backlink warnings. test and test_changed: exit 0. hooks:selftest: 2500 pass / 2 todo / 0 fail across 176 files, 17247 assertions, 103.60s. No merge_checks run.

AC4: the quoted searches and corrected measure command exit 0 against authoritative evidence. The report still embeds solo-causes.md verbatim. Proof logs and exact commands/exit statuses are saved under `implementation/check-repair-B-proofs/`, including `results.json`, `ac4-searches.log` and `ac4-measure.log`. The live manifest remains sorted with every hash matching disk. Worktree clean and `git diff --check` passes. No temporary helper script was created.

All done-criteria proved. F1 closed. No reusable Nit is held by B, so no new learning artifact is required. Ready for merge.

## 2026-10-08 merge solo — attempt 814a3f7e-71f1-4b5a-a10b-576eca8558df

Prior reviewed head: `90c318f77085836d5f27b8dcdbab1dfdd8c0d462`. Old base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`. Fetched origin and rebased onto `af72f4f4e746dfa52c9b81c1da2358737ad86911` without conflicts. Rebased head: `0414a3a5180e43f9f3d1e50197b1dc14a1991d5a`. All three patches equal in range-diff, saved in `implementation/merge-814a3f7e-proofs/range-diff.txt`. No code/assertion changes or new commits. No carried members.

### Full verify execution 1

Attempt: `814a3f7e-71f1-4b5a-a10b-576eca8558df`. Invocation: 1. Start UTC: 2026-10-08T15:19:05.572679+00:00. Tested HEAD: `0414a3a5180e43f9f3d1e50197b1dc14a1991d5a`. Covered leaves: manifest-deterministic only. Outcome: running. Log: `implementation/merge-814a3f7e-proofs/verify.log`.

Full verify execution 1 finished UTC: 2026-10-08T15:20:28.046885+00:00. Actual exit: -15.

Execution 1 was deliberately interrupted by SIGTERM before completion to refresh the manifest after rebase. It is not a red check or a certification. Root-state guard was allowed to exit. The generator test incorporated three current-main hashes and three new current-main test entries. Committed only that generated manifest refresh as `40637f8cc24b6c5008ba6cbd490f5551100d36fc`; no existing test was edited. Worktree clean. Restarting every configured check and full verify on this final head.

### Full verify execution 2

Attempt: `814a3f7e-71f1-4b5a-a10b-576eca8558df`. Invocation: 2. Start UTC: 2026-10-08T15:22:53.657215+00:00. Tested HEAD: `40637f8cc24b6c5008ba6cbd490f5551100d36fc`. Covered leaves: manifest-deterministic only. Outcome: running. Log: `implementation/merge-814a3f7e-final-proofs/verify.log`.

Full verify execution 2 finished UTC: 2026-10-08T15:57:08.252352+00:00. Actual exit: 0.

### Final merge checks green

Tested head: `40637f8cc24b6c5008ba6cbd490f5551100d36fc`. Base: `af72f4f4e746dfa52c9b81c1da2358737ad86911`. All configured checks and merge_checks exit 0, with exact commands, timestamps and statuses in `implementation/merge-814a3f7e-final-proofs/results.json`. Parity 23 pass / 0 fail; contracts ok; test and test_changed green; selftest 2539 pass / 6 todo / 0 fail across 179 files, 17405 assertions, 112.87s. Full verify execution 2 passed. Core completed in 1933.90s. Full invocation start: 2026-10-08T15:22:53.657215+00:00; end: 2026-10-08T15:57:08.252352+00:00. No advisory commands configured.

Removed only the untracked Python cache created by the check. Worktree clean, diff-check green, manifest sorted and every hash matches disk. No source changed after testing. Completion context read: verify-speed/ISSUE.md and all four leaf briefs. Three sibling leaves remain open, so this leaf alone does not complete verify-speed. No new Test-Change trailer is needed: only the generated manifest changed after rebase.

### Landing

`akrogon phase manifest-deterministic merged --slot B --check --attempt 814a3f7e-71f1-4b5a-a10b-576eca8558df` returned `ok`. The corresponding merged call returned `moved merged`, publishing tested commit `40637f8cc`. Full verify execution 2 certified this one landed leaf. For this attempt: two full invocations started (execution 1 interrupted, execution 2 passed), one unique leaf landed, leaves per verify = 1 / 2 = 0.5. Successful batch size = 1. No issue/epic completion line was printed, so no broadcast is due.
