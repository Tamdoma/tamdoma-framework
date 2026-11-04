# Review A — lost-receipt-replay

Base reviewed: `77d0836490f841a920ef43354aa61ca44815a096` (AKROGON_BASE)
Head reviewed: `7d6493b9b681305d950595ec5d7c1e5241ce8891`
Diff: 4 files, +1019/−69 (test file 724 lines new; recheck-completion.ts, hook-state-tracking.ts, hook-state.ts).

## Verification evidence

- `check lrr-tests: 0 implementation/check-lrr-tests-1793651808250-249304.log` — 12/12 pass on reviewed head.
- `check lrr-replays: 0 implementation/check-lrr-replays-1793651683419-213851.log` — 104/104 pass across the four named replay suites.
- `akrogon verify` on `7d6493b9b`: **green** (configured cheap check ran inside it).
- AREA.md check: `.claude/hooks/AREA.md` covers the touched area; all 13 paths it names exist (live listing run from repo root). No doc page describes the removed refusal; invoke-contract.md:127 and verification.md:21 describe recheck as "replays the completion record, never re-runs the worker" — still true. No documented-behavior claim broken.

## Findings

No Fixes. Points checked and cleared:

1. **Exact-attempt write** — `bindAndClaimDispatchAttempt` rechecks session/opened_at/tool_use_id, claim and completion state (`?? null` pairs), bound-agent identity, and re-derives the fresh latest ledger stop inside the mutation; `-1` (legacy) rejects any recorded `start`. Prune runs after the bind; `bindDispatchAgentInState` never touches `pending_skill_stops` (read the function body — no pending-stop reads or deletes; the only deleters are lines 1761/1802, posttool drain sites). D12 holds.
2. **Route split** — deferred keeps precedence regardless of claim; unclaimed records all take `replayForkAttempt` after `eligibility`; claimed records keep `replayForkCompletion`/inline routes. `claimed+suspended` now gates on claim age then `replayForkCompletion` — same re-judge, extra 5-minute live-claim guard; consistent with D1 "eligibility before claim" for claimed records.
3. **Unclaimed+completed edge** — `eligibility` returns eligible for `completed_at !== undefined`, `claimed_at === undefined`; unreachable by construction (`finalizeDispatch` is the only completed_at writer and only runs after a claim — grep of all `completed_at` writes confirms).
4. **Receipt reader** — session match on top-level `sessionId` (host shape per combined-parent.jsonl:21, tests confirm), same-session match wins over a wrong-session one by iteration, wrong-session fallback string preserved, `toolUseResult` non-object and non-fork both refuse identically. `taskId`/`task_id` casings accepted.
5. **Held-stop chain** — `pendingSkillStopKey(session, resolvedAgent)`; snapshot order `suspended_stop` → held stop; launched-shells-without-snapshot refusal only for suspended-stored stops (terminal-stored stays trusted outright per the header rule).
6. **Eligibility NaN** — `claimed_at === undefined` short-circuits before the arithmetic; claimed+unfinished keeps the live window.
7. **Shadowing** — `recovered` block-scope rename inside `replayForkAttempt` is legal TS (typecheck green); cosmetic.
8. **Legacy `-1` branch accepts a ledger stop-only entry appearing between read and write** (no `start`) — conservative-direction acceptance; judged transcript proof already showed the worker finished. No reachable harm today; not a Fix.
9. Report ran all three planned proof commands on the reviewed head after the last product change (`lrr-tests` at 7d6493b9b). No skipped or filtered planned test. Trailer rule: only the test commit carries `Test-Change:` (new test file — correct per `src/test-files.ts` path rule; product commits touch no existing test file).

## Verdict

`ready` — no defects found against plan decisions, criteria, design exclusions, or live contracts.
