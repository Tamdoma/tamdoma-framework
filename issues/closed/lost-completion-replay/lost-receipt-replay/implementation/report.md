# Implementation report: lost-receipt-replay

Serial-solo run (single-unit wave per plan.md). Base `77d0836490` → head `7d6493b9b`.

## Changed files

- `.claude/hooks/scripts/recheck-completion.ts` — `candidatesForStep` returns unfinished records ahead of passed siblings (D6); `recoverForkedReceipt` reads the caller transcript's `tool_result`/`toolUseResult` from `admission_position` (full file on dead/absent stamp) matching `sessionId`, `tool_use_id`, `status: 'forked'` + non-empty `agentId` (D5); `rejudgeLatestWorkerStop` takes an explicit agent and reads the task snapshot from `suspended_stop` then the held `pending_skill_stops` entry, refusing a suspended latest stop with launched shells and neither snapshot (D3); `workerTranscript` chain = suspended stop → held stop → evidence record → derived from caller (sibling under `subagents/`) (D4); `replaySuspended` replaced by `replayForkAttempt` — eligibility first, receipt recovery (required when unbound, cross-check when bound), terminal proof, `bindAndClaimDispatchAttempt`, completer (D1/D2); `eligibility` no longer NaN-compares `claimed_at` on unclaimed records (implementation note); the `has no claim and no blocking verdict` refusal removed; header updated.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `parseTranscriptLine`/`hasToolResultFor` exported (D5); `bindAndClaimDispatchAttempt` added beside `claimDispatch`: one strict mutation rechecking session/opened_at/tool_use_id, claim and completion state since the judged read, bound-agent identity and worker-start-after-judged-stop, then binds via `bindDispatchAgentInState`, stamps `forked: true`, claims, and prunes after the bind.
- `.claude/hooks/infrastructure/hook-state.ts` — re-exports (`bindAndClaimDispatchAttempt`, `BindClaimResult`, `recordTranscriptPath`, `parseTranscriptLine`, `hasToolResultFor`).
- `.claude/hooks/tests/lost-receipt-replay.test.ts` — new criterion tests, committed red-first in `28037dc09`.

No doc surfaces changed (plan: none affected). Deviations from plan: none beyond the recorded implementation notes (findLastIndex → backward scan for `skills:typecheck` ES2022 target; fix commit `7d6493b9b`).

## Commands and results

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts` | `c3ceaab0f` | 12 pass / 0 fail, 2.58s | `check-lrr-tests-1793651643132-212967.log` |
| `bun test --isolate` on phase-advance-replays + pruned-child-replay + promotion-recheck + fork-terminal-stop (criterion 3) | `c3ceaab0f` | 104 pass / 0 fail, 37.5s | `check-lrr-replays-1793651683419-213851.log` |
| `bun run hooks:typecheck` | `c3ceaab0f` | clean | — |
| `akrogon verify` | `c3ceaab0f` | **red** — `skills:typecheck` `findLastIndex` ES2022 error | (verify receipt) |
| `bun test --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts` | `7d6493b9b` | 12 pass / 0 fail, 2.64s | `check-lrr-tests-1793651808250-249304.log` |
| `bun test --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts` | `87e119f8df` | 13 pass / 0 fail (B's green proof, `check-repair-b-f1-green-1793652219908-270729.log`) | — |
| `bun test --isolate -t "competing claim or completion"` with the claimed/completed guard deliberately broken | `87e119f8df` + break | **red** — never-bound case refused via the bind helper's backstop (`bind rejected (claimed)`), not the guard's reason | `check-c2k-red-1793652445040-285467.log` |
| `bun test --isolate -t "competing claim or completion"` | `87e119f8df` | 1 pass, 21 assertions | `check-c2k-green-1793652451772-285697.log` |
| `bun test --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts` | `0b6eeb616` | 14 pass / 0 fail, 3.21s | `check-lrr-tests-1793652469870-286215.log` |
| `akrogon verify` | `7d6493b9b` | **green** | `verify leaf 7d6493b9b: green` |

Wall time: criterion test runs each under 40s; `akrogon verify` runs are the full suite (several minutes each).

## Done-criteria mapping

1. Selector and `--step` legs complete the never-bound batch: `agent_id`, `task_id`, `forked: true`, `claimed_at`, `completion_outcome: passed` on the record, `unit-outcomes.json` row `complete`, `advance-phase --from units --manifest` prints `units -> done` — criterion test 1 both legs green.
2. All eight refusal classes print their reason, add no claim/completion, and never touch `pending_skill_stops`; second completer (sequential + concurrent pair) leaves the winner's `passed` standing — criterion 2 tests green (10 cases).
3. Existing replay outcomes held by the unchanged replay suites: 104/104 pass across the four named files.

## Known limitations

- A bound-unclaimed record without `tool_use_id` or a resolvable caller transcript skips the receipt cross-check (implementation note): its judged agent stands, matching suspended-replay precedent.
- The recovered identity is bound before the completer runs; a completer block leaves the record bound and claimed with a blocked outcome, the same shape the live path produces — retry through recheck stands.

Refresh: branch already at `origin/main` tip (`77d0836490`); no rebase moves (checked at check.fix start, head then `87e119f8df`).

## check.fix (round 1): B-F2 missing criterion case

B repaired B-F1 (`244ca727ad` test red-first, `87e119f8df` expiry refusal). The one `Handed to A` item — B-F2, criterion 2's "another completer claims or completes the record after the read" — is repaired by the new test `criterion 2: a competing claim or completion after the judged read stands and recheck adds nothing` (commit `0b6eeb616`, `Test-Change:` trailer citing the criterion line). It snapshots the judged read, lands a competing `claimDispatch` (never-bound record) and a competing `claimDispatch` + `finalizeDispatch` (bound record — no bind backstop, so the mutation's own equality check is the only guard), and asserts rejection, the winner's untouched claim/completion/agent, the still-held pending stop, a refusing CLI rerun and no unit-outcomes row. Deliberate-break red shown on the guard: `check-c2k-red-1793652445040-285467.log`. No product code changed in this pass. Plan's criterion-2 table gained the C2k row.

Repair commits: `244ca727ad`, `87e119f8df` (slot B, B-F1), `0b6eeb616` (slot A, B-F2). Committed head: `0b6eeb616`.
