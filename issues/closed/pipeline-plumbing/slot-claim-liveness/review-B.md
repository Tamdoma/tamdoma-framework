# Review B: slot-claim-liveness

Date: 2026-10-28
Phase: check.review
Base: a61f027e07314309da5a2f4254ea571cad140dcc
Reviewed head: 5a42f39eec262b935d8bd30bc4d74dd5ee54afa1
Verdict: fix

## Fixes

### F1 — High: a completed claim still blocks redispatch at the five-claim cap

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:601-615`.

Source: the normal bounded-batch dispatch loop in `.claude/workflow/orchestrator/parallel.md` fills the configured five-slot pool. If one call finishes or is blocked after claiming, and its posttool release does not run, its completed claim must be reclaimed on the next dispatch. This is the stalled full-pool scenario in the brief.

The collision check proves the old claim ended, but leaves it in `state.slot_dispatches` while computing `live`. With five claims, `live >= cap` throws before the replacement at line 615. The completed claim stays held, and the next dispatch exits 2 with `session sess-review-cap reached the slot claim cap of 5`. This violates brief criterion 1 and plan D4's explicit requirement that the reclaimed claim not count toward the cap.

Reproduction: use the existing slot-dispatch fixture, claim slots 1–5 in one session, append a success `tool_result` for slot 1's id, then invoke the existing `spawnSecondDispatch` helper for slot 1. Expected exit 0 and the new claim. Observed exit 2 and all five original claims retained. The diagnostic copied the test into a temporary directory and added this one case. The worktree was unchanged, and temporary files were removed.

Evidence, read back with `akrogon log`:
`check review-B-cap: 1 implementation/check-review-B-cap-1793227988895-1806993.log`.

Repair: exclude the identity-verified claim being replaced from the cap calculation, preserving refusal for an additional live claim. Add a regression at full session capacity and show red before / green after.

### F2 — Medium: criterion 5's test does not exercise stale collision evidence

Location: `.claude/hooks/tests/slot-dispatch.test.ts:944-961`; plan C5 and report criterion 5.

The test installs the newer claim before calling `claimSlotDispatch`. Collision inspection therefore reads the newer id, scans for that newer id, ignores the older result, and leaves `endedToolUseId = null`. No evidence for an older inspected claim reaches the mutation. This proves the unresolved-claim refusal already covered by criterion 2, not criterion 5's inspection-to-mutation replacement scenario.

I verified the gap in an isolated temporary copy: change the locked guard from `held.tool_use_id === undefined || held.tool_use_id !== endedToolUseId` to `held.tool_use_id === undefined || endedToolUseId === null`. This deliberately permits older ended-call evidence to replace a different current claim. The named criterion-5 test still passes (1 pass, 0 fail). The current product guard is correct by inspection, but no criterion test catches losing its identity comparison, and the report incorrectly treats the static case as equivalent proof.

Evidence, read back with `akrogon log`:
`check review-B-c5-guard-break: 0 implementation/check-review-B-c5-guard-break-1793228011491-1846895.log`.
Command in the isolated copy: `bun test ./.claude/hooks/tests/slot-dispatch.test.ts --test-name-pattern 'evidence of an ended older call'`. This diagnostic filter did not change any planned command or committed runner.

Repair: exercise a claim changing after inspection and before the strict mutation using the existing runner/helpers, and prove that removing the locked identity comparison turns that case red. Correct the plan/report's equivalence claim. This is the missing criterion-5 case, not a demonstrated product race on the reviewed head.

## Verification

- V1: Re-read brief, design, plan, implementation report, skill references, docs index, hooks AREA/README, and the live parallel dispatch runbook. No documented behavior changed. No AREA.md or lesson file changed in this diff.
- V2: Read the original red log: `check slot-liveness-tests: 1 implementation/check-slot-liveness-tests-1793227701763-1645539.log`. It shows the planned criterion-1 occupied failures plus the ordering/identity failures. Read the final implementation proof: `check slot-liveness-tests: 0 implementation/check-slot-liveness-tests-1793227855980-1712338.log`, 36 pass. The test file has no changes between b236028cc and the reviewed head.
- V3: Re-ran the exact planned command on the reviewed head: `bun test ./.claude/hooks/tests/slot-dispatch.test.ts`. `check review-B-planned-tests: 0 implementation/check-review-B-planned-tests-1793228030391-1867738.log`: 36 pass, 0 fail, 126 assertions. F1 exposes a missing full-cap case despite this green result.
- V4: Read the implementation's configured-check log, `check cheap: 0 implementation/check-cheap-1793227885328-1717558.log`, from its green `akrogon verify` on the reviewed head. No planned checks, test cases or runner configuration were skipped or disabled by this diff. No proof-command correction was recorded or needed. The configured suite was not repeated because the head is unchanged and its existing result is available.
- V5: Checked all production claim/release callers. Pretool forwards the current transcript and releasing id, posttool releases before registry lookup/receipt binding/deferral/completion, and completion passes the dispatch id. Matching release, unresolved claims and the existing TTL behavior otherwise follow the locked design.
- V6: Diagnostic copies and deliberate edits were confined to temporary directories and cleaned on exit. No source edits or commits. No live grants, credentials or operator actions were needed. An initial stdin-based diagnostic executed no test and is not evidence. The path-discovery command's exit 1 only means no receipt-named file matched, not a test failure.

## Test-Change trailers

The changed-file rule in akrogon's `src/test-files.ts` matches the existing slot-dispatch test. All three trailers in base..HEAD are present:

- T1, 7f876780f: `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts — new toolResultEntry/appendToolResult/runPosttool helpers and eleven liveness cases: transcript-result reclaim success and error shapes (C1), held-claim variants (C2), posttool release ordering on deferral, receipt and failing-deferral paths (C3), identity-scoped release at the API, posttool and completion paths (C4), and stale-evidence refusal (C5)`. Additions match the brief. C5's claimed proof is defective as F2 explains.
- T2, 7f876780f: `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts — 'identity survives claim release and reclaim' and 'release after completion and after failure' pass tool_use_id through claim and release because releases are identity-scoped; both stay green on base`. These retain the existing outcomes while adapting setup/calls to brief criterion 4 and plan D1/D6. Accepted.
- T3, b236028cc: `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts — interrupted/cancelled stamp cases and the unstamped-execution-error case corrected to the leaf's criterion 1: the ended call's claim is reclaimed and its dispatch record replaced by the second attempt instead of refusing occupied; record-keep assertions preserved`. Brief criterion 1 explicitly includes error results, so these old occupied expectations contradicted the requested outcome. The denied-retirement assertions remain. Accepted.

## Nits and operator actions

None.

## check.repair — 2026-10-28

Input head: `5a42f39eec262b935d8bd30bc4d74dd5ee54afa1`.
Repaired head: `81e7a19ea94f73dbfab3bb108ee92cd9d778c384`.

### F1 repaired (review-A F1 and review-B F1)

The identity-verified ended claim is deleted inside the strict mutation before counting session capacity. Its replacement now sees four other claims at the five-claim cap. The identity comparison still precedes deletion, so stale evidence cannot delete a different claim. A thrown mutation is not persisted. The existing sixth-live-claim refusal remains green.

Reproduction commit: `0ba234dd94a7a3217d0fd09b6904fe79684cfec1` adds only `an ended claim is reclaimed when the session is at the claim cap`, using the existing transcript fixture and real pretool subprocess. Its `Test-Change` trailer cites the normal five-slot bounded-batch dispatch loop and brief criterion 1. Fix commit: `81e7a19ea94f73dbfab3bb108ee92cd9d778c384` adds only the deletion before the cap calculation.

Both proof runs use the unchanged planned command, `bun test ./.claude/hooks/tests/slot-dispatch.test.ts`:

- P1: `check repair-B-cap-red: 1 implementation/check-repair-B-cap-red-1793228105798-1959797.log` — before the product edit, 36 pass and the new reproduction fails with `reached the slot claim cap of 5` (expected admission 0, observed refusal 2).
- P2: `check repair-B-cap-green: 0 implementation/check-repair-B-cap-green-1793228116581-1970780.log` — after the edit, 37 pass, 0 fail, 129 assertions. All 36 original planned tests written by A pass, including ended-call admission, unresolved-call refusal, posttool ordering, identity-scoped release and the extra-live-claim cap refusal. This is the planned proof B did not write accepting the repair. The code and tests were unchanged between this run and the fix commit.
- P3: `akrogon verify` on the committed repaired head is green: `verify leaf 81e7a19ea94f73dbfab3bb108ee92cd9d778c384: green`. Configured result: `check cheap: 0 implementation/check-cheap-1793228140261-1975008.log`. No merge check was run separately.

The red, green and configured-check logs were read back with `akrogon log`. The only production claimant and cap calculation are in the shared path repaired here. `git diff --check` passes and the worktree is clean. No existing expectation, plan decision, locked design, doc or runner configuration changed. No operator actions or reusable Nits are held by B.

### Handed to A

- F2: brief criterion 5 lacks the inspection-to-mutation replacement case. Exception: a missing proof case runnable through the existing `bun test ./.claude/hooks/tests/slot-dispatch.test.ts` runner and its subprocess/transcript/state helpers belongs to A. Add a case where the scan proves the older id ended and the live claim changes before the strict mutation, show the locked-identity comparison's removal makes it red, and correct the plan/report's static-case equivalence claim. No product race was demonstrated on this head and no new proof machinery or live grant is required.

Disposition: F1 resolved, F2 remains blocking and is handed to A through `check.fix`.

## Re-check after check.fix — 2026-10-29

Base: `a61f027e07314309da5a2f4254ea571cad140dcc`.
Prior reviewed head: `5a42f39eec262b935d8bd30bc4d74dd5ee54afa1`.
B repair handoff: `81e7a19ea94f73dbfab3bb108ee92cd9d778c384`.
Reviewed head: `e26c8ed766bbade02ea52af195ecf23ae6b7e180`.
Verdict: ready.

Reviewed only the repair diff from the prior reviewed head. Its commits are B's F1 reproduction/fix and A's F2 test addition. The prior head remains an ancestor and no check.fix branch refresh or main commits intervened, so no refresh range-diff was required. No product changes were added after B's repair.

### Earlier findings

- F1 resolved: the ended claim is deleted after the locked identity check and before counting capacity. The full-cap regression passes and the existing extra-live-claim refusal still passes.
- F2 resolved: `a claim replaced between collision inspection and the mutation refuses as occupied` runs two real processes against the isolated fixture state. The swapper holds the strict state lock before committing the newer claim, allowing the claimant's lock-free inspection to see the older ended claim and its locked mutation to read the newer one. It asserts occupied refusal, no admission, and preservation of the newer id. Read the deliberate-break log: removing the locked identity comparison makes this case fail with `CLAIMED`. A's corrected D6/C5 proof mapping and report now identify this interleave case separately from the original unresolved-claim guard. The existing runner and fixture setup are reused.

### Evidence

- E1: `check c5-guard-break: 1 implementation/check-c5-guard-break-1793228404237-2145803.log` — A's deliberate removal of the identity comparison fails the new case with admission instead of occupied refusal. This is intentional red evidence, not a failing configured check.
- E2: `check slot-liveness-tests: 0 implementation/check-slot-liveness-tests-1793228417649-2174452.log` — A's planned command after restoring the guard: 38 pass, 0 fail. The current test matches the case in this log.
- E3: Independently ran the unchanged planned command, `bun test ./.claude/hooks/tests/slot-dispatch.test.ts`, on the reviewed head: `check recheck-B-planned-tests: 0 implementation/check-recheck-B-planned-tests-1793228534819-2296957.log` — 38 pass, 0 fail, 133 assertions. All criteria run without a filter.
- E4: Read the current configured-check result from A's completed verification: `check cheap: 0 implementation/check-cheap-1793228467730-2243870.log`. Its logged head is the reviewed `e26c8ed766bbade02ea52af195ecf23ae6b7e180`. No repeated full verify was needed for this unchanged head.
- E5: `check recheck-B-diff: 0 implementation/check-recheck-B-diff-1793228501685-2284295.log` — repair scope, ancestry, commits and clean diff check. No planned test, helper, runner configuration or existing assertion was deleted, skipped or disabled. No proof-command correction, live operation or operator action was involved.

All cited proof logs were read with `akrogon log`. No documented behavior changed and no AREA.md changed. No additional Fixes or Nits are held. No source edits or commits were made during this re-check.

### Repair Test-Change trailers

Earlier T1–T3 judgments stand. The two added trailers in base..HEAD are:

- T4, `0ba234dd9`: `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts add the full-cap redispatch reproduction for the five-slot bounded-batch loop in .claude/workflow/orchestrator/parallel.md and brief criterion 1; the completed claim currently causes the session cap refusal`. Accepted against both seats' F1 and the recorded red-before/green-after proof.
- T5, `e26c8ed76`: `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts — adds 'a claim replaced between collision inspection and the mutation refuses as occupied', the criterion-5 interleave case handed over in review-B F2; no existing expectation changed`. Accepted against brief criterion 5 and F2. The deliberate break now fails this test. The unchanged test-file path rule in `src/test-files.ts` matches both commits.

Disposition: F1 and F2 resolved. Request merge with verdict ready.

## Merge wake=red — 2026-10-29

Attempt: `3d1f47b4-6c58-4432-a21a-6a702fcc31a9`.
Land verification run: `8e7edcd0-b2e5-4033-83b6-933bebcd88e7`.
Rebase target / merge base: `97157ecc4c3e17a52fdd63bed96601767fa6e06b`.
Prior reviewed head: `e26c8ed766bbade02ea52af195ecf23ae6b7e180`.
Rejected rebased head: `eb12ecba9eaf7b34474c82ea362015a02d23a52e`.

The command already applied the rebase. B did not fetch, rebase, edit source, commit or push. Computed `git range-diff a61f027e07314309da5a2f4254ea571cad140dcc..e26c8ed766bbade02ea52af195ecf23ae6b7e180 97157ecc4c3e17a52fdd63bed96601767fa6e06b..eb12ecba9eaf7b34474c82ea362015a02d23a52e`: all six leaf commits are equivalent, with no changed patch. Evidence: `check merge-B-red-location: 0 implementation/check-merge-B-red-location-1793229700314-3198631.log`.

### F3 — Merge blocks on the id-less effort-release test fixture

The real configured merge command, `bun run framework:verify`, failed under `akrogon verify --attempt 3d1f47b4-6c58-4432-a21a-6a702fcc31a9` on the rejected head. Its complete log was read through `akrogon log`: `check verify: 1 implementation/check-verify-1793229675807-3010203.log`. The record for run `8e7edcd0-b2e5-4033-83b6-933bebcd88e7` confirms that exact command, arguments, head and target.

Source: the existing `hooks:selftest` suite runs `.claude/hooks/tests/effort-failures.test.ts`, whose `completeDispatch effort evidence > slot dispatch releases the slot on a mismatch branch` case seeds a claim without `tool_use_id` at lines 740–751, then expects all slot claims to disappear at line 757. The dispatch itself has `tool_use_id: 'tu-slot'`. This leaf now correctly releases only a matching claim id, so the id-less fixture claim stays held. The prior expectation for that fixture conflicts with the brief/design's explicit id-less-claim retention. The configured full suite, which is broader than the leaf's cheap checks and planned slot-dispatch proof, exposes the mismatch.

Observed failing output (short excerpt):

```text
(fail) completeDispatch effort evidence > slot dispatch releases the slot on a mismatch branch
error: expect(received).toBeUndefined()
Received: { "sess-effort:meta-batch-slot-7": { session_id: "sess-effort", ... } }
```

Independently reproduced on the unchanged rejected head with the narrow command `bun test --isolate --timeout=30000 ./.claude/hooks/tests/effort-failures.test.ts`: `check merge-B-effort-repro: 1 implementation/check-merge-B-effort-repro-1793229745761-3200718.log` — 36 pass, 1 fail, same test and assertion. That log was read back with `akrogon log`.

Handed to A: align the mismatch-release test's fixture/expectation with the locked identity contract while preserving proof that an attributed claim releases on mismatch. For the existing release scenario, the seeded claim should carry the dispatch's tool-use id. The merge skill's test-expectation exception reserves this correction to A. A must record this rejected command/output and base/head, reproduce the narrow red before repair, then record the same narrow command green and fresh verification on its repaired head.

### Other failures in the rejected full run

- M1: `test:cf-workers-deploy` (`bun test --isolate --timeout=30000` over the files in that package script) failed `capture waits for the current document load after a previous document loads during goto` at `deploy-core.test.ts:10259`: expected the `/loaded.txt` response SHA-256, received undefined.
- M2: `hooks:selftest` also failed `capture-verify.ts --case record keeps failure evidence at caller and default holders`: fixture dependency installation failed in `ffmpeg-static` with `Z_DATA_ERROR: too many length or distance symbols`, before the expected `claude exited 1` observation. The fixture's absence check also reported its missing `.claude.json`.

Both remain recorded red results, without a known-red or inconsistent waiver. The same required command has a directly leaf-caused test failure (F3), so this pass takes the check.fix ending rather than retrying the full suite or comparing it to base. No unrelated repairs were attempted. The complete original log and the narrowed extraction (`check merge-B-red-errors: 0 implementation/check-merge-B-red-errors-1793229718108-3199583.log`) retain their details without copying transient signed download URLs here.

Disposition: merge remains blocked. Request `check.fix` for F3 under the current attempt. No merge gate or push was attempted.

## Re-check after post-merge check.fix — 2026-10-29

Base: `97157ecc4c3e17a52fdd63bed96601767fa6e06b`.
Prior rebased head recorded at merge: `eb12ecba9eaf7b34474c82ea362015a02d23a52e`.
Reviewed head: `5be8265ab779743ac0df18c32f186a55a498a9fc`.
Verdict: ready.

Reviewed only `eb12ecba9eaf7b34474c82ea362015a02d23a52e..5be8265ab779743ac0df18c32f186a55a498a9fc`: one line adds `tool_use_id: 'tu-slot'` to the mismatch-release fixture. The dispatch built by `seedDispatch('slot', ...)` has that same id. The release-on-mismatch assertion, failure recording and no-step-commit assertions remain unchanged. This restores the test's original attributed-call scenario while respecting the required retention of id-less claims. No production code or proof command changed, and no additional branch refresh occurred after the rejected merge top.

F3 is resolved. F1 and F2 remain resolved and their product code and tests are unchanged by this repair. The report records the rejected merge command/log, target and head, the narrow red reproduction on that rejected head, and the same command's green rerun and repaired head. No proof-command correction was needed.

### Verification

- E6: Read `check effort-repro: 1 implementation/check-effort-repro-1793229809157-3219591.log` — `bun test --isolate --timeout=30000 ./.claude/hooks/tests/effort-failures.test.ts` on the rejected head, 36 pass and the identified mismatch-release test fails at the missing-release assertion.
- E7: Read `check effort-repro: 0 implementation/check-effort-repro-1793229816737-3232579.log` — the identical narrow command after the fixture edit, 37 pass, 0 fail, 124 assertions. The current file has the recorded fixture repair and no later changes. This is the current proof of F3's repair.
- E8: Read `check cheap: 0 implementation/check-cheap-1793229847561-3243353.log` from A's green `akrogon verify`. Its logged base is `97157ecc4c3e17a52fdd63bed96601767fa6e06b` and head is the reviewed `5be8265ab779743ac0df18c32f186a55a498a9fc`. The configured leaf checks pass.

All three logs were read with `akrogon log`. The repair diff passes `git diff --check`. Existing assertions, test selection, helpers and runner configuration were preserved. No redundant test run or full merge suite was launched during this review. The earlier M1/M2 full-suite results are not waived by the leaf receipt and remain for the next merge verification to judge. No documented behavior changed, no AREA.md changed, and no additional Fixes, Nits or operator actions are held. The worktree is clean and B made no source changes or commits.

### Repair Test-Change trailer

T6, `5be8265ab`: `Test-Change: .claude/hooks/tests/effort-failures.test.ts — the 'slot dispatch releases the slot on a mismatch branch' seeded claim gains tool_use_id: 'tu-slot' to match the releasing call's dispatch id; the release-on-mismatch expectation is unchanged`. Accepted against F3 and the brief/design identity contract. The existing test-file path rule matches this file. Earlier T1–T5 judgments stand for the equivalent rebased commits.

Disposition: F3 resolved. Request merge with verdict ready.

## Merge attempt 60b908f2 — 2026-10-29

Attempt: `60b908f2-bfcc-4d9f-809a-ac682a4f3ce6`.
Applied top: `e20032c89cd560fa385b9705522d9bb982375619`.
Rebase target: `23b07e52c4b941c41d7d2b60daaef98ebdbf305d`.
Prior reviewed base/head: `97157ecc4c3e17a52fdd63bed96601767fa6e06b` / `5be8265ab779743ac0df18c32f186a55a498a9fc`.

Read the command-applied top and computed `git range-diff 97157ecc4c3e17a52fdd63bed96601767fa6e06b..5be8265ab779743ac0df18c32f186a55a498a9fc 23b07e52c4b941c41d7d2b60daaef98ebdbf305d..e20032c89cd560fa385b9705522d9bb982375619`: all seven leaf commits have equivalent patches. No source changes, commits, fetch or rebase by B.

The command's land run `fc9c3358-6af6-4b19-9c7d-c4e5a593d291` ran `bun run framework:verify` through `akrogon verify --attempt 60b908f2-bfcc-4d9f-809a-ac682a4f3ce6`. Result: `check verify: 1 implementation/check-verify-1793232089371-524823.log`, read through `akrogon log`. Only `test:cf-workers-deploy` failed: `capture waits for a fetch chained off a delayed response at both widths`, at `deploy-core.test.ts:10093`, expected a response SHA-256 and received undefined. The hook suite, including the corrected F3 case, passed.

This failure has no plausible cause in the leaf diff: its six changed files are hook claim/release code and their tests. The failing test serves delayed local fetch responses to the deploy capture library, whose code, fixtures and helpers this leaf does not change. The record and failure extraction are kept in `implementation/check-merge2-B-artifacts-1793232119769-753828.log` and `implementation/check-merge2-B-red-errors-1793232119602-753721.log`.

Started the required one unchanged-head retry, `akrogon verify --attempt 60b908f2-bfcc-4d9f-809a-ac682a4f3ce6`, run `5598bd68-2a67-45d6-9c48-a886dd4c303c`. Its result will determine the merge or known-red ending. Gathered all six completion-owner briefs under pipeline-plumbing in this session.

The retry completed green on the unchanged applied top: `verify merge e20032c89cd560fa385b9705522d9bb982375619: green`. Configured command: `bun run framework:verify`; receipt line: `verify verify: 0 implementation/check-verify-1793232361720-754408.log`. Read the completed log with `akrogon log`: the delayed-fetch case passes, `test:cf-workers-deploy` has 575 pass / 0 fail, and `hooks:selftest` has 4671 pass / 0 fail. No code, configuration or integration changed between the red and green runs.

Disposition of the initial red: inconsistent. Both the red `implementation/check-verify-1793232089371-524823.log` and green `implementation/check-verify-1793232361720-754408.log` are retained. No known-red waiver or base-red filing applies to a green retry. No advisory commands are configured. Proceed to the merge gates with this green receipt.

`akrogon phase slot-claim-liveness merged --slot B --check --attempt 60b908f2-bfcc-4d9f-809a-ac682a4f3ce6` returned `ok`, accepting the green receipt and trailers for the tested top. Completion-owner briefs were gathered before the final merge call.

