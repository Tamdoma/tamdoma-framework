# Report: slot-claim-liveness

Serial-solo run (every plan wave holds one unit). Base `a61f027e07314309da5a2f4254ea571cad140dcc`, head `5a42f39ee`.

## Branch refreshes

- Start: prior base `4ebf0a257`, prior head `473a7cc82` → new base `a61f027e0`, new head `7f876780f` (rebase onto origin/main, no conflicts).
- End: no-op (`Current branch slot-claim-liveness is up to date`).

## Changed files

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `claimSlotDispatch` gains `transcript_path`; on collision it scans the current hook input's transcript for a `tool_result` on the held claim's `tool_use_id` (reusing `denialKindsForTranscript`, presence = ended), outside the strict lock; the mutation re-verifies the held claim's `tool_use_id` inside the lock and refuses `occupied` otherwise. `releaseSlotDispatch` takes `toolUseId?` and deletes only a claim whose `tool_use_id` equals it.
- `.claude/hooks/posttool/posttool-skill.ts` — releases the attributed slot call's claim right after `skillName`/`toolUseId` are read, before `getSkillByName`, receipt binding, deferral and completion; `toolUseId` hoisted beside `argsPath`.
- `.claude/hooks/posttool/skill-completion.ts` — `finalizeDispatchRecord` passes `dispatch.tool_use_id` to `releaseSlotDispatch`.
- `.claude/hooks/pretool/pretool-skill.ts` — `toolUseId` hoisted above the claim block; `claimSlotDispatch` receives `transcript_path`; both release sites pass `toolUseId`.
- `.claude/hooks/tests/slot-dispatch.test.ts` — planned criterion tests (`7f876780f`), expectation corrections (`b236028cc`).

## Commands run

- `check slot-liveness-tests: 1 implementation/check-slot-liveness-tests-1793227701763-1645539.log` — planned red on pre-change head: 7 new cases fail (ended-claim `occupied`, claim-only orphan, three posttool orderings, mismatched/id-less release, older completion's release).
- `check slot-liveness-tests: 1 implementation/check-slot-liveness-tests-1793227806814-1687247.log` — after product code: 13 new cases pass; 3 existing denied-dispatch cases red on corrected claim behavior (interrupted/cancelled/unstamped-error `tool_result`s now free the claim per criterion 1).
- `check slot-liveness-tests: 0 implementation/check-slot-liveness-tests-1793227855980-1712338.log` — 36 pass, 0 fail on `b236028cc`.
- `akrogon verify` on `5a42f39ee`: **green** (leaf receipt `verify leaf 5a42f39eec262b935d8bd30bc4d74dd5ee54afa1: green`).

## Criterion → proof

1. Ended call's claim does not block re-dispatch — `a claim whose call already has a tool_result is replaced by the next admission` + `a pretool-blocked call whose error tool_result is stamped frees its claim-only orphan` (claim with no dispatch record). PASS.
2. Call with no `tool_result` still blocks — `a claim whose call has no tool_result yet still blocks the next admission` + `claims without tool_use_id or transcript stay held until the TTL`. PASS.
3. Posttool releases before binding/deferral/unknown-skill/completion, incl. failures — deferral-path, forked-receipt-path and corrupt-deferral-failure cases; unknown-skill exit shares the same early placement (traced). PASS.
4. Older call's release never removes a newer claim — API, posttool-late-release, older-completion and refused-redispatch cases. PASS.
5. Stale collision evidence cannot remove a different claim — `a claim replaced between collision inspection and the mutation refuses as occupied` reproduces the interleave across processes (swapper holds the state lock through its claim swap; the claimant's mutation waits and reads the swapped claim); shown red under a deliberate break removing the locked identity comparison (`implementation/check-c5-guard-break-1793228404237-2145803.log`). `evidence of an ended older call cannot replace a newer claim on the slot` stays as the unresolved-claim guard. PASS.

## Test corrections

- `b236028cc` — three existing denied-dispatch cases (interrupted/cancelled stamps, unstamped execution error) pinned pre-leaf `occupied` behavior; corrected to criterion 1 (ended call's claim is reclaimed, record replaced by the second attempt, nothing retires as denied). `Test-Change` trailer cites the brief line.

## check.fix — 2026-10-28 (B's repair + A's handed item)

- Review F1 (both seats): reclaimed claim counted toward the cap. B repaired in `81e7a19ea` + reproduction `0ba234dd9` before this pass; verified green in `check slot-liveness-tests: 0 implementation/check-slot-liveness-tests-1793228417649-2174452.log` (38 pass, 0 fail).
- Review F2 (B → A): criterion 5 lacked the interleave case. Added `a claim replaced between collision inspection and the mutation refuses as occupied` in `e26c8ed76`, shown red under a deliberate break of the locked identity comparison (`check c5-guard-break: 1 implementation/check-c5-guard-break-1793228404237-2145803.log`, `CLAIMED` where `occupied` was expected), green after revert in the run above. Plan D6/C5 and the criterion-5 line corrected; no product change in this pass.

## check.fix — 2026-10-29 (post-merge F3)

- Rejected merge run `8e7edcd0-b2e5-4033-83b6-933bebcd88e7` on rebased head `eb12ecba9eaf7b34474c82ea362015a02d23a52e` (merge base `97157ecc4c3e17a52fdd63bed96601767fa6e06b`): `bun run framework:verify` red — `check verify: 1 implementation/check-verify-1793229675807-3010203.log`.
- F3 finding: `effort-failures.test.ts` seeded a slot claim with no `tool_use_id` and expected it released; the identity contract keeps id-less claims.
- Reproduced red on the rejected head with the narrow command `bun test --isolate --timeout=30000 ./.claude/hooks/tests/effort-failures.test.ts`: `check effort-repro: 1 implementation/check-effort-repro-1793229809157-3219591.log` (36 pass, 1 fail, same assertion).
- Repair `5be8265ab`: seeded claim gains `tool_use_id: 'tu-slot'` matching the dispatch's attributed call; expectation unchanged. Rerun green: `check effort-repro: 0 implementation/check-effort-repro-1793229816737-3232579.log` (37 pass, 0 fail). `akrogon verify` green on `5be8265ab779743ac0df18c32f186a55a498a9fc`.
- Unrelated reds in the rejected run (recorded in review-B.md): `test:cf-workers-deploy` capture-load SHA expectation; `capture-verify.ts` ffmpeg-static fixture install `Z_DATA_ERROR`. No leaf cause; untouched.

## Limitations

- Claim liveness is judged against the current admission's `transcript_path` only; a call that ended in another transcript stays held until the TTL (same-session scope, per design).
- The interleave case reproduces the swap deterministically via the held lock, not a spontaneous scheduler race; the guard it exercises is the same one the race would hit.

## Unverified criteria

None.
