# Implementation report: crashed-child-stop

Base: `bba2d70e530493012504b32ba094eb2a33ba05f1` (`AKROGON_BASE`, unchanged at both refreshes — `git rebase origin/main` reported "up to date" both times, no refresh moved the branch).
Committed head: `5943cd8ee7`.

## Passes

- Attempt 1 (this session's resumption): wave 1 (U1, U2) had already landed (`112e6941c9`, `f343e6bba5`) and the wave-2 worker worktrees existed at creation HEAD with no commits — the prior pass died after creating them. This pass respawned U3/U4/U5 on the retained worktrees, cherry-picked each returned commit, removed all three worktrees, ran implement-end refresh, proofs and `akrogon verify`.

## Worker launches (count lines)

No `grants[]` entries; launches were delegated workers under `implement: subagents` in the session harness — recorded for completeness.

- U3 worker (pi, devin/swe-2-max): launch 1 — completed, commit `88556c0db5` (cherry-picked as `55361b17a5`). Transcript `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-crashed-child-stop-u3--/2026-11-18T18-56-48-676Z_01a1f004-cc24-760b-98a4-2cb08a7afb9f.jsonl`.
- U4 worker (pi, devin/swe-2-max): launch 1 — completed, commit `00d85477a5` (cherry-picked as `aa6e4b894b`). Transcript `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-crashed-child-stop-u4--/2026-11-18T18-56-48-690Z_01a1f004-cc32-760b-98a4-2cb3b75c639c.jsonl`.
- U5 worker (pi, devin/swe-2-max): launch 1 — completed, commit `9a2b3a0b3f` (cherry-picked as `5943cd8ee7`). Transcript `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-crashed-child-stop-u5--/2026-11-18T18-56-48-699Z_01a1f004-cc3b-760b-98a4-2cb509652e48.jsonl`.

## Changed files and reasons

- `.claude/hooks/infrastructure/absent-child-proof.ts` (new): `proveAbsentChildTerminal` moved verbatim from recheck plus the `rejudgeSuspendedWorkerStop` consumer helper (D1, D2).
- `.claude/hooks/scripts/recheck-completion.ts`: own proof copy deleted, imports the shared module (D1, D8).
- `.claude/hooks/infrastructure/hook-state-core.ts`: `SkillDispatch.suspension_notice_key` dedup field (D5).
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: `queueSuspensionNotice` — non-finishing notice writer, no-ops on same key or completed dispatch (D5).
- `.claude/hooks/infrastructure/hook-state.ts`: re-export.
- `.claude/hooks/posttool/subagentstop-skill.ts`: suspended branch re-judges child-only conditions, completes with `recovered_children` or records re-judged conditions and queues the notice (D3, D5).
- `.claude/hooks/posttool/posttool-skill.ts`: held-stop drain re-judges from the frozen ledger event, completes `early-stop` with `recovered_children` or records and notices (D4, D5).
- `.claude/hooks/userprompt/userprompt-controls.ts`: `handleTaskNotification` drains session notices before reporting the batch (D6).
- `.claude/hooks/AREA.md`, `.claude/workflow/orchestrator/invoke-contract.md`: one clause each (D9).
- `.claude/hooks/tests/crashed-child-stop.test.ts`: planned tests (committed first in `8665d45e24`).

## Commands run and proof results

All run in the leaf worktree on the committed head `5943cd8ee7` unless noted.

| Command | Result | Evidence |
|---|---|---|
| `akrogon run-check --name wave2-pick1 -- bun test --isolate ./.claude/hooks/tests/crashed-child-stop.test.ts` on `55361b17a5` | 6 pass, 3 fail (U4-only cases red before its pick, as briefed) | `check wave2-pick1: 1 .../check-wave2-pick1-1795028462988-3924527.log` |
| same on `aa6e4b894b` | 9 pass, 0 fail | `check wave2-pick2: 0 .../check-wave2-pick2-1795028466011-3925199.log` |
| same on `5943cd8ee7` | 9 pass, 0 fail | `check wave2-pick3: 0 .../check-wave2-pick3-1795028468792-3925852.log` |
| `akrogon run-check --name lifecycle-regressions -- bun test --isolate lifecycle-prune lost-receipt-replay subagent-stop-handler subagent-stop-completion userprompt-controls` | 85 pass, 0 fail, 27.15s | `check lifecycle-regressions: 0 .../check-lifecycle-regressions-1795028510988-3928956.log` |
| `akrogon run-check --name pruned-child-replay -- bun test --isolate ./.claude/hooks/tests/pruned-child-replay.test.ts` | 18 pass, 0 fail, 5.74s | `check pruned-child-replay: 0 .../check-pruned-child-replay-1795028518177-3937698.log` |
| `akrogon run-check --name hooks-typecheck -- bun run hooks:typecheck` | exit 0 | `check hooks-typecheck: 0 .../check-hooks-typecheck-1795028527080-3940134.log` |
| `akrogon verify` | green on `5943cd8ee7` | receipt: `verify leaf 5943cd8ee7c735d2d7938bf1174e57159e8ecdf3: green` |

Worker-side targeted runs (in worker worktrees): U3 — `check u3-ccs: 1` (6/9, expected), `check u3-handler: 0` 27/27, `check u3-typecheck: 0`. U4 — `check u4-ccs: 1` (expected), `check u4-stop-completion: 0` 11/11, `check u4-lost-receipt: 0` 27/27, `check u4-typecheck: 0`. U5 — no tests (doc unit).

## Done-criterion mapping

- C1 (both orders, `recovered_children` on record): `c1-receipt-first`, `c1-stop-first` — red at plan (1/8 recorded above), green at head.
- C2 (suspended + one deduped notice, open dispatch, later completion): `c2-notice`, `c2-dedup`, `c2-notification`, `c2-receipt-order` — red at plan, green at head.
- C3 (suppressors): `c3-protections` — green at plan and head (kept protection).
- C4 (post-stop launch voids proof): `c4-voided-proof` — red at plan, green at head.
- C5 (single proof, recheck unchanged): `c5-single-proof` structural + `pruned-child-replay` 18/18 — green at head.

## Known limitations / unverified criteria

None. Every planned proof ran green on the committed head.
