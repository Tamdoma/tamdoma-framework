# Review B: bash-guard-removal

Date: 2026-10-07
Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
Reviewed head: `1500ae723ba2cc996681e4eeed0738decaa0fb99`
Verdict: **fix**

## Fixes

### F1: Prove the observer allows a real lease refresh failure

Location: `.claude/hooks/tests/pretool-bash-lease.test.ts:98-110` and the DC2 evidence in `implementation/report.md`.

Criterion: brief done-criterion 2 explicitly requires malformed stdin **and a refresh failure** to exit 0 with no block, proven by the hook's own tests in `hooks:selftest`. Plan D9 and the acceptance map likewise include failure cases.

Trace: the five new observer tests cover owner refresh, foreign owner, malformed stdin, absent lease/.spec, and command forms. With an absent lease, `refreshLease` at `session-lease.ts:330-337` returns before acquiring a lock or writing. That is a successful no-op, not a refresh failure. The existing session-lease replay/held suites cover ownership, throttling, admission and lock races, but do not spawn this Bash observer through a refresh failure. The live DC6 proof likewise records successful operations, not a failing refresh.

Consequence today: the required failure outcome has no test that catches its failure. The report claims DC2 fully proved even though a regression in failure handling could escape all five observer tests. This is a criterion-based missing-test Fix, not a claim that the current observer blocks.

Repair: add one spawned-observer test with an owned stale lease and a deterministic filesystem failure during refresh, for example a directory at the lease's `.tmp` write path. Prove the refresh attempt failed, the lease remained unchanged, the hook exited 0, and it emitted no block decision. Assert no block decision in malformed-input coverage too. Verify that deliberately breaking the tested failure outcome makes the test red, restore the implementation, then show the passing result. No production refactor is requested.

## Verification and scope

- Read brief, plan, design, implementation report, ponytail guidance, hook area/index pointers and the changed-behavior docs before judging the diff. Debate is off, so positions-B/rebuttal-B are absent as expected. No peer review was read.
- Reviewed all 31 changed files and the removal batch against D1-D17. The old Bash adapter/classifier/two rules are deleted, the priority IDs are removed, settings registers only the lease observer for Bash with timeout 8, permission lists are unchanged, and shared Write/Edit logic plus Skill/MCP/static browser logic remain.
- Inspected every mixed-test trim. Retained coverage includes namespace Write rejection and advisory/protocol/readers in write-lane-reachability, business Write/Edit AC2/AC4, Skill browser halt/pending-halt precedence, Skill/Agent browser rule cases, and Lens runner/closure assertions. No timeout was raised. No changed AREA.md exists, so the per-changed-AREA path listing does not apply.
- Removed-name sweep: `git grep -nE 'pretool-bash-astro-init|classify-spec-bash-mutation|variant-builder-no-browser|integration-write-non-canonical' -- .claude/ package.json integrations/` returned no matches. The Lens connector's publish/pull/resolve pages contain no removed-guard workaround. The remaining resolve 'guarded' wording describes its retained single-id operation.
- Changed documentation removes Bash enforcement claims consistently with the design. The README Bash matcher example remains valid with the new observer. No new dead pointer found in the reviewed docs.
- Accepted recorded checks for this exact head: `hooks:typecheck` exit 0, `hooks:parity` 17/0, `contracts:verify` exit 0, and `hooks:selftest` 2136 pass / 0 fail across 144 files. No code changed during review, so these checks were not redundantly rerun.
- Reran the observer file for the specific DC2 evidence concern: `bun test ./.claude/hooks/tests/pretool-bash-lease.test.ts` exited 0, 5 pass / 0 fail, 13 assertions. An initial invocation without `./` was rejected by Bun as an unmatched filter before executing tests, then corrected. This is not a red test or configured check.
- Inspected DC6 proof report, session record and cleanup evidence. The recorded head matches review HEAD, launch uses skipPermissions=false and the required Skill-only parent argv, and accepted consumer fidelity is asserted at launch/exit. Captured Lens cleanup records two exact-path deletes, authenticated empty remote list and two served 404s. Isolated blepsis runtime and Lens HTML injection handling are disclosed and do not change the required Bash-removal outcome. No external mutation or credentials access was needed for this review.
- Working tree was clean at review start. No code edits, commits, or new live resources were made.

## Test-Change trailers

All 14 trailers are from commit `553e06db780fef97c3645a4e15f916e69cffe248`. Their cited source is the leaf's explicit removal outcome in brief/design and plan D6-D10. The deleted classifier/rule tests and Bash-only fixture fields have obsolete expectations under that outcome. Mixed files retain the surviving boundaries noted above. Hook-syntax replaces the removed entrypoint, pipeline order removes the retired IDs, and the Lens closure test retains its runner proof. The changed paths match the rule in akrogon's `src/test-files.ts`. No unexplained existing-test change found.

- `Test-Change: .claude/hooks/tests/classify-spec-bash-mutation.test.ts deleted — tested removed classifier, leaf removed all Bash PreToolUse enforcement`
- `Test-Change: .claude/hooks/tests/variant-builder-no-browser.test.ts deleted — tested removed rule, leaf removed all Bash PreToolUse enforcement`
- `Test-Change: .claude/hooks/tests/integration-write-non-canonical.test.ts deleted — tested removed rule, leaf removed all Bash PreToolUse enforcement`
- `Test-Change: .claude/hooks/tests/write-lane-reachability.test.ts trimmed — dropped classifier require, classifier-only fixtures, all Bash classifier and spawned astro-init tests; kept Write/Skill/decideSpecPath coverage per leaf removal`
- `Test-Change: .claude/hooks/tests/browser-policy-hooks.test.ts trimmed — dropped Bash spawns against the deleted hook; kept Skill tests; timeout test reads settings.json Bash matcher only per leaf removal`
- `Test-Change: .claude/hooks/tests/browser-policy.test.ts trimmed — dropped classifyBrowserCommand tests; kept skill/MCP classifiers per leaf removal`
- `Test-Change: .claude/hooks/tests/browser-path-policy.test.ts trimmed — dropped Bash invocation cases; kept Skill/Agent loop and WebFetch per leaf removal`
- `Test-Change: .claude/hooks/tests/fixtures/browser-policy/hook-cases.json trimmed — removed blockedBash/allowedBash/scaffoldingCommand, kept Skill cases per leaf removal`
- `Test-Change: .claude/hooks/tests/fixtures/browser-policy/classifier-cases.json trimmed — removed command case arrays, kept skillCases/mcpCases per leaf removal`
- `Test-Change: .claude/hooks/tests/business-write-process.test.ts trimmed — dropped runBash helper and the three Bash-entry tests plus dead dev-lens-connector copy per leaf removal`
- `Test-Change: .claude/hooks/tests/batch-assignment-staging.test.ts trimmed — dropped classifySpecBashMutation require and calls, kept validateSpecPath/decideSpecPath per leaf removal`
- `Test-Change: .claude/hooks/tests/rule-pipeline-order.test.ts trimmed — removed the two deleted rule IDs from the expected rule order per leaf removal`
- `Test-Change: .claude/hooks/tests/hook-syntax.test.ts trimmed — swapped deleted astro-init entry for pretool-bash-lease.ts in HOOK_FILES and ENTRYPOINT_HOOKS per leaf removal`
- `Test-Change: integrations/tests/lens-closure-proof.test.ts trimmed — dropped the spawned deleted-hook stage; kept handoff arg and runner/closure assertions per leaf removal`

## Nits and operator actions

None.


## 2026-10-07 check.repair B

Reviewed both initial reviews at `1500ae723`. A was ready with no Fixes. B F1 was the only repairable finding.

### F1 repaired

Commit: `c1ce433ade8d9aefba6c6ce21b670749a8864c34`.

Added a spawned-hook test with an owned, stale lease and a directory at `session-lease.json.tmp`. The real write fails with `EISDIR`, the hook emits the fixed `session-lease-refresh` warning code, exits 0, emits no permission decision or stderr, and leaves lease bytes unchanged. Malformed stdin now also asserts empty stdout/stderr. Regenerated checksums and preserved the existing entry ordering. No production source changes.

Because F1 was missing proof of already-correct behavior, this is a test-only repair. Deliberately inserted `process.exit(2)` in refreshLease's write-error path: the new test failed with `Expected: 0 / Received: 2`, suite 5 pass / 1 fail, exit 1. Restored the exact original source: 6 pass / 0 fail, 21 assertions, exit 0. Both outputs are saved under `proofs/check-repair-B/{deliberate-break,observer-pass}.log`. The temporary mutation was not committed.

The repair commit has the required Test-Change trailer citing brief DC2 and review F1. Existing assertions were strengthened, not weakened or deleted.

### Verification

- DC1: prescribed command forms pass in the full hook suite. The shipped Bash matcher/observer are unchanged from the accepted live proof.
- DC2: six spawned-observer tests pass, including actual write failure and malformed-input no-decision assertions. The deliberate break proves the new test detects a blocking failure outcome.
- DC3: removed-name grep over `.claude/`, `package.json`, `integrations/` returns no matches. All 267 checksum entries match disk. Parity and contracts pass.
- DC4: full hook suite retains namespace Write, business real-path, Skill/Agent browser and Read/protocol/advisory proofs.
- DC5: no removed-adapter references remain and the repair raises no timeout.
- DC6: existing live proof remains at `1500ae723`; the plan's acceptance map explicitly requires a whole-session rerun when the commit changes. Required new-head live run is handed to A below.
- Every configured checks command completed: parity 17/0; contracts exit 0 with existing backlink warnings; test and test_changed both exit 0; selftest 2137 pass / 0 fail, 144 files, 15734 assertions (101.29s). Additional hooks:typecheck exits 0. Logs saved under `proofs/check-repair-B/`. Merge checks were not run.
- Saved commit and clean working tree verified at `c1ce433ad`. No external calls, credentials access, live mutation or resources created during this repair. Fixture roots and temporary source mutation are cleaned up. No Nits or operator actions remain.

### Handed to A

- DC6 new-head live proof: rebuild the consumer from `c1ce433ad` and rerun the whole headless session, lookup/upload/read-back/cleanup and post-probes under existing readiness grants, then update proof/report evidence. Reason: plan acceptance map requires rerun when the commit changes, and check-issue check.repair explicitly reserves “required live runs” for A. This is the remaining verification gap after the test-only repair, not a new behavior defect. No further commit should be added after the new-head proof without accounting for the same rerun trigger.


## 2026-10-07 check.review B after check.fix

Prior reviewed head: `1500ae723ba2cc996681e4eeed0738decaa0fb99`.
Reviewed repair head: `c1ce433ade8d9aefba6c6ce21b670749a8864c34`.
Verdict: **ready**.

Scope: inspected only the repair diff and the evidence completing the prior handoff. The diff adds the real lease write-failure test, strengthens malformed-stdin output assertions, and updates the test checksum/generated timestamp. No runtime/settings or AREA.md changes. No documented behavior changed in the repair.

F1 is resolved: the test exercises EISDIR during an owned stale lease refresh, asserts warning/error evidence, exit 0, no permission decision or stderr, and byte-identical lease. Saved deliberate-break output proves an exit-2 regression turns this test red. Saved restored output is 6 pass / 0 fail. The repair's Test-Change trailer cites brief DC2 and review F1, matching the actual change. No existing expectation was weakened or deleted.

The DC6 handoff is resolved: `proofs/dc6-headless-session-rerun.md` and `dc6-session-record-rerun.json` name the exact reviewed head, accepted session `f33393c1-2c71-4fb0-8268-c0f03693853c`, leaf fidelity at launch and exit, the required launchSkillSession argv without skip-permissions, and Sonnet 5.5 child. Independently inspected the accepted child transcript: 15 assistant entries on claude-sonnet-5-5, 12 Bash tool calls, zero error tool results. The report records screenshot/html, deliverable sed edit, reuse-only lookup, staged upload and staged-set-only removal.

Checked captured Lens artifacts directly: pre-upload list empty; upload written paths index.html/shot.png; read-back set equal and served status 200 with byte equality (documented HTML injection normalization); two exact-path deletes returned 200; authenticated post-delete list empty and both served paths 404. Discarded attempts are disclosed separately and do not substitute for the accepted full session. No new live mutation was needed for this re-check.

Accepted repair-head checks already recorded in this review and saved under `proofs/check-repair-B/`: selftest 2137/0 across 144 files, parity 17/0, contracts/test/test_changed/typecheck exit 0. A added no commit after B's verified repair, so no redundant rerun was required. Independently verified all 267 checksum entries against disk and a clean working tree at the reviewed head.

No introduced defects, remaining Fixes, reusable Nits or operator actions. All prior findings and the required live-proof handoff are closed. Ready for merge.


## 2026-10-07 solo merge attempt 8bece08d-eeb9-4316-928e-d19c8763ed19

Rebase target: `ba896a2fe4cbb4f0ad3350ff1eecd994881f5882` (origin/main). Prior reviewed head: `c1ce433ade8d9aefba6c6ce21b670749a8864c34`. Old base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`. Resolved head: `e61c6aba8b4d1efa4a088f55d1d6db87349b2b89`. Refreshed AKROGON_BASE is the target.

Conflicts were limited to checksums.json in the checksum and observer-test commits. Regenerated the manifest at each conflict from the combined worktree, retaining current-main modules/tests and leaf removal/observer changes. First three commits have unchanged patches. Range comparison saved in `proofs/merge-range-diff.txt` using `git range-diff 09f8b8047..c1ce433ad ba896a2fe..e61c6aba8`.

Initial rebased selftest at e61c6aba8: exit 1, 2152 pass / 4 fail. New content-batch cases from origin/main commit 1fd31c445 retained two classifySpecBashMutation assertions after this leaf removed its import/module. Each category failed ReferenceError at batch-assignment-staging.test.ts:32. This expectation contradicts the brief removal outcome and plan D6-D10, so repaired forward under the solo merge wrong-test rule: commit `8f3ec3d53` removes only those two obsolete calls, retains every new Write-lane/path check, and regenerates checksums. Targeted file now 11 pass / 0 fail, 31 assertions. Failure log remains saved for comparison; no production change was needed.

Final tested merge head: `8f3ec3d53ab524c3430375eff6b5cc972f269eda`. Every configured check passed after the scoped obsolete-assertion repair: parity 17/0, contracts/test/test_changed exit 0, selftest 2156 pass / 0 fail across 146 files (97.66s). Required merge check `bun run framework:verify` exited 0; core completed in 1756.40s. All 269 manifest entries match disk; removed-symbol sweep empty. Initial red evidence saved under `proofs/merge-initial/` and green final logs under `proofs/merge-final/`. Final range diff saved in `proofs/merge-range-diff-final.txt`. Runtime observer/settings/session-lease are unchanged from the reviewed live proof; merge changes are generated hashes and obsolete rebased test assertions. Initial --check refused because verification created an untracked Python __pycache__ directory. Removed that test-created cache and confirmed clean status without changing tracked files. No operator blockers or Nits.
