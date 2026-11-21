# Slot B review

Base `3695f13851f835aaa10a2d18cfc95fd98d1cc9b8`  
Reviewed head `8a193295e17073de327687039be66b717ad0d3bf`  
Verdict `fix`

## Fixes

- **F1. C4 never exercises an inline skill.** The case at `.claude/hooks/tests/phase-advance-replays.test.ts:2587` uses `test-pa-worker`, registered with `context: fork` at line 135. The CLI distinguishes inline and fork attempts using `isInlineSkill` in `.claude/hooks/scripts/recheck-completion.ts:812`. A completed-walk guard that excludes inline skills would still pass this case. The actual inline blueprint replay fixtures in `.claude/hooks/tests/lost-receipt-replay.test.ts:1303` start in a current phase and do not cover the completed-walk refusal. Add a completed-walk case using a registry-inline skill. Assert the refusal itself names the left phase, since the CLI independently prints the selected step in parentheses.
- **F2. C4 removes the timestamp the deferred producer writes.** `.claude/hooks/tests/phase-advance-replays.test.ts:2599` strips `completed_at` from the deferred record. The normal producer writes the deferral for an effort-blocked completion at `.claude/hooks/posttool/skill-completion.ts:400` and finalizes that blocked dispatch at line 824. `.claude/hooks/infrastructure/hook-state-tracking.ts:953` stamps `completed_at` even for blocked outcomes. A guard narrowed to unstamped records would pass the current C4 test and send a saved blocked deferral through transcript replay instead of refusing with the completed-walk reason. Keep the timestamp and blocked outcome from the existing deferral helper to prove that case, with its own fail-before/pass-after result.
- **F3. The blueprint selection instructions promise a refusal where C1 now succeeds.** Step 5 of `.claude/skills/admin-select-blueprint/SKILL.md:82` tells the agent running the supported selection flow that any unfinished blueprint-mode record makes entry refuse. The CLI header at `.claude/workflow/scripts/enter-blueprint.ts:4` and the entry function header at `.claude/hooks/infrastructure/hook-state-checkpoint.ts:931` repeat the same claim. An agent following the selection instructions can report entry blocked or pursue cleanup for the exact completed-walk state C1 retires. All three tracked paths exist. The C1 case in `review-b-entry-plan` below confirms entry succeeds and sweeps the orphan. Document the completed walk's own-record exception at those entry surfaces.

## Verification

- `check review-b-entry-plan: 0 implementation/check-review-b-entry-plan-1795207302817-72739.log`. All four planned entry filters passed, including mid-walk refusal, the other-blueprint refusal, and the gained-phase case. The own-record case also checks the saved receipt and selective deferral prune.
- `check c4-green: 0 implementation/check-c4-green-1795207040694-4036968.log`. The existing fixture passes, with the coverage gaps in F1 and F2.
- `check c5-green: 0 implementation/check-c5-green-1795207055046-4036971.log`. All six receipt tests and the hook typecheck passed.
- The decisions regression passed 131 tests. I reran both suites using the plan's original 30s timeout after the implementation report listed 90s. `check review-b-replays-plan: 0 implementation/check-review-b-replays-plan-1795207324615-72736.log` passed 51. `check review-b-lost-receipt-plan: 0 implementation/check-review-b-lost-receipt-plan-1795207313534-72738.log` passed 27. The same files and cases ran and no runner or fixture was disabled.
- The configured `cheap` check has green leaf receipt `3eaaadd9-cf62-4eae-8f1e-b14e01a80af9` at the reviewed head. The kept log is `implementation/check-cheap-1795207151379-4122699.log`.
- The C1/C3 and receipt unit red logs show the intended baseline failures. The C4 baseline log reaches only the first fork case, and the outcome-branch mutation reaches the passed sibling assertion. The other-blueprint, mid-walk and invented-stamp mutations hit their intended assertions. The mutation wrapper exits are 0, so the failing Bun assertions in the kept output are the evidence.
- Reviewed the entry and recheck contracts through the hooks and workflow indexes. The entry documentation discrepancy is F3. The diff contains no AREA files. The worktree is clean. No covered operation was planned or recorded.

## Test-Change trailers

Commit `500560f093db25fd33c0866edd7d1cafd79d6ffe` supplies one trailer per test path changed under `src/test-files.ts`. The product commit changes no test paths.

- `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts adds completed-walk entry cases — orphan enters and is swept, other-blueprint orphan still refuses, gained-phase blueprint still enters, receipt omits completed_at, deferral pruned (brief criteria 1, 2, 3, 5, 6)` — the additions match the named criteria and preserve the existing refusal test.
- `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts adds spawned recheck cases — unfinished inline and deferred records refuse naming the left phase; passed record keeps 'completion already passed' (brief criterion 4)` — C4 is the right source, but the added cases miss the inline route and the deferral's normal stored shape. See F1 and F2.
- `Test-Change: .claude/hooks/tests/walk-receipt.test.ts adds unfinished-record receipt shape — no completed_at key (brief criterion 5)` — the added case checks the C5 receipt boundary and preserves the passed stamp assertion.

## 2026-11-20 check.repair

Reviewed head `8a193295e17073de327687039be66b717ad0d3bf`. Repair head `9e63aba99c9cab3926dbe5f1e4af9d20f54b0c7e`.

- **F3 (A F1)** resolved by `9e63aba99`. The selection instructions and both entry headers previously said that any unfinished blueprint-mode record blocks entry. They now explain that a record whose handoff names the leaving blueprint can be included in the receipt and removed when the saved phase is `completed`. All three surfaces also describe the removal of its deferral. The commit changes only documentation.
- `check repair-b-entry: 0 implementation/check-repair-b-entry-1795207497709-230205.log` passed the four planned entry cases on the repair head, including the saved receipt and deferral checks for C5 and C6.
- `check repair-b-typecheck: 0 implementation/check-repair-b-typecheck-1795207507064-230206.log` passed the hook typecheck.
- `check repair-b-recheck: 0 implementation/check-repair-b-recheck-1795207497684-230204.log` passed the existing C4 filter on the repair head. F1 and F2 still need their own coverage.

### Handed to A

- **F1 (C4)**. The existing Bun CLI proof in `.claude/hooks/tests/phase-advance-replays.test.ts` lacks a completed-walk case with a registry-inline skill. Use the existing fixture and `runRecheck` harness, with an inline skill registered in frontmatter. Check that the refusal itself identifies the left phase.
- **F2 (C4)**. The same CLI proof lacks a completed-walk case with the normal persisted blocked deferral. Use the existing `seedDeferredRecord` helper with its `completed_at` stamp and blocked outcome intact. Show the deferred case failing before the product fix and passing on the repaired head.

## 2026-11-20 check.review after check.fix

Base `3695f13851f835aaa10a2d18cfc95fd98d1cc9b8`. Prior reviewed head `8a193295e17073de327687039be66b717ad0d3bf`. Reviewed head `6626c8fbc77af3b648405043cc4d497ee900ee94`. The repair diff contains `9e63aba99` and `6626c8fbc7` on the same base.

- **F1**. The new case uses a registry-inline skill and catches the guard excluding that route. Its check of the actual phase named by the refusal is incomplete. See F4.
- **F2**. The new case keeps the blocked outcome and completion stamp from `seedDeferredRecord`. Narrowing the guard to unstamped records reaches transcript replay and fails the test. The persisted shape is now covered.
- **F3**. The selection instructions and both entry headers describe the completed-walk exception and what entry does with the records and deferrals.

### Fix

- **F4 (C4)**. The new phase assertions at `.claude/hooks/tests/phase-advance-replays.test.ts:2622` and `:2638` check the whole CLI output. The real CLI at `.claude/hooks/scripts/recheck-completion.ts:805` prints the reason's phase and separately echoes the requested step. For a request for `a4`, the new inline test would accept `refused: phase 'a3' cannot be replayed: the walk completed and left it (step 'a4')`. The deferred test has the same gap. Both could pass while the reason names the wrong phase for the selected attempt, which C4 requires the reason to identify. With the existing CLI harness, assert the phase within the refusal reason, independently of the echoed step.

### Nit

- **N2**. The new fixture comment at `.claude/hooks/tests/phase-advance-replays.test.ts:2629` reverses the producer order. `skill-completion.ts:401` stores the deferral before finalization at line 455. The test seeds the final persisted state correctly. The order would become blocking if the test relied on the intermediate state the comment describes.

### Evidence

- Re-read the F1 and F2 deliberate-break logs. `implementation/check-f1-inline-break-1795207572232-275847.log` shows the inline case failing on `completion already passed`. `implementation/check-f2-deferral-break-1795207576792-276471.log` shows the persisted deferral case failing on the transcript-replay refusal. Both wrappers recorded exit 0, so the Bun failure lines are the evidence. Both breaks were discarded.
- `check recheck-b-c4: 0 implementation/check-recheck-b-c4-1795207719753-352333.log` passes all three C4 cases on the reviewed head using the plan's original command. The whole replay suite passed 53 tests in `implementation/check-reg-replays-2-1795207606883-286308.log`.
- The configured `cheap` check passed at the reviewed head in leaf receipt `00a29c7a-9282-4a05-bdab-b3d0fd985bc9` with `implementation/check-cheap-1795207633652-294064.log`. The repair adds no AREA files, and the worktree is clean.
- `6626c8fbc7` trailer: `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts adds two completed-walk recheck cases — a registry-inline skill's unfinished record and a deferred record keeping its producer's blocked outcome and completed_at stamp both refuse naming the left phase; no existing expectation changed (brief criterion 4)`. C4 is the right source, and the commit preserves all earlier expectations. The completed-walk refusal is exercised for both inputs. F4 identifies the part of the diagnostic the new cases still do not isolate.

Verdict `fix` for F4.

## 2026-11-20 check.repair round 2

Reviewed head `6626c8fbc77af3b648405043cc4d497ee900ee94`.

The earlier repair proved the new inline and persisted-deferral inputs reach the completed-walk refusal. Its deliberate breaks tested the guard, leaving the phase printed inside the diagnostic untested. I checked all three cases selected by the planned C4 filter. Both new cases and the original fork case search the full output for the phase, where the step suffix can supply it. The original unstamped deferral case checks the cause alone. The passed-record assertion covers a separate refusal and still applies.

### Handed to A

- **F4 (C4)** changes test expectations, so slot A owns it. The existing Bun CLI harness in `.claude/hooks/tests/phase-advance-replays.test.ts` can verify the phase named within the refusal reason for both the registry-inline record and the persisted blocked deferral. Prove the assertions reject a wrong phase by changing only the reason's phase in the existing diagnostic for a deliberate break, keeping the echoed step intact. Restore the diagnostic and rerun the planned `recheck completed-walk` filter.

## 2026-11-20 check.review after check.fix round 2

Base `3695f13851f835aaa10a2d18cfc95fd98d1cc9b8`. Prior reviewed head `6626c8fbc77af3b648405043cc4d497ee900ee94`. Reviewed head `371902836650103f2e235eb5fcdb48741a6b1adc`. The repair is one test commit on the prior head.

- **F4 resolved.** C4 now checks the phase within the refusal reason for the registry-inline, persisted deferred, and original fork inputs. The selected step cannot satisfy the new assertions. The original case also checks its unstamped deferral and the passed record's separate refusal.
- **N2 resolved.** The revised fixture comment matches the stored deferral and blocked dispatch producer.
- The deliberate break in `implementation/check-f4-wrong-phase-break-1795207840386-500257.log` printed `completed` as the reason's phase and preserved the correct step suffix. Bun reported all three tests failing. The capture wrapper reported exit 0. The committed product code prints the matched attempt's phase.
- `check recheck-b-f4: 0 implementation/check-recheck-b-f4-1795207997218-683989.log` passed the three C4 tests on the committed head through the plan's original command. The full replay file passed 53 tests in `implementation/check-reg-replays-3-1795207885892-525409.log`.
- The configured `cheap` check passed on the reviewed head in leaf receipt `7b9af731-43a9-47c3-ad37-69e912c6f5f6` with `implementation/check-cheap-1795207938482-565259.log`.
- `3719028366` trailer: `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts pins the phase inside the refusal reason (phase '<name>' cannot be replayed: the walk completed and left it) on all three completed-walk cases, independent of the echoed step, and corrects the deferral producer-order comment; no existing expectation changed (brief criterion 4)`. C4 supports tightening the existing assertions to check the reason. The test inputs, refusal status and passed-record expectation are preserved.
- The repair kept its prior base. The report says `origin/main` was unchanged, but the tracking ref advanced to `5364afd815` before the repair commit. The review and receipt cover `3719028366`. Merge will use the current target.

Verdict `ready`.

## 2026-11-20 merge attempt

Attempt `4b2916f4-6f88-4afd-aad9-e0ae0f9e07a2`. Rebase target `011c893c2459c60b58dc1ee35b58e57c9b608a53`. Tested top `ba779b22280a8f2ddee21e125ed0e0ebac45d049`. The range-diff against the reviewed base and head shows all five patches replayed identically.

- Initial merge receipt `6724397c-1627-4847-9a3d-f8db0a2ae8dd`. `bun run framework:verify` exited 1. The runner finished with 5832 passing, 8 skipped and one failing hook test. `satellite record keeps the prior fixture when the verifier exits nonzero` reported `Expected: 1 / Received: null` and took 149466 ms with a 120000 ms limit. The verifier emitted the expected `VERIFY_PHASE_ENTRY` refusal before that result. See `implementation/check-verify-1795209666026-1039597.log`.
- The test preloads recorded output, writes its fixture state directly and invokes `verify-network.ts`. The failing path does not run blueprint entry or completion recheck. The rebase target's green receipt `99f09e83-08a5-41c8-97a5-fe6f2feabfd1` shows the same test passed in 112240 ms, close to the limit. No plausible cause in the leaf diff. Retrying the full check once on the unchanged top with `akrogon verify --attempt 4b2916f4-6f88-4afd-aad9-e0ae0f9e07a2`, run `0becda00-4f99-40f9-abfa-2fcf1a242531`.

- Retry receipt `0becda00-4f99-40f9-abfa-2fcf1a242531`. `bun run framework:verify` exited 0 on the same tested top. The satellite test passed in 99137 ms and the hook suite finished with 5833 passing, 8 skipped and zero failures. The full merge check finished green. Classified the initial failure as inconsistent on the unchanged head. See `implementation/check-verify-1795210600136-1733358.log`.
