# Plan: pruned-child-terminal

`proveAbsentChildTerminal` proves a pruned fork child terminal from its own transcript under the live stop obligations: the last attributed entry is the correlated successful SubagentHandback result or an `end_turn` assistant reply with non-empty text and no `tool_use`; offered children need a successful handback anywhere before the terminal entry; no open launch; terminal stamp strictly before the worker stop. `RecoveredChildProof` gains `terminal: 'handback' | 'final-reply'`.

## Decisions

- D1 — `inspectWorkerTranscript` (`.claude/hooks/infrastructure/effort-evidence.ts`) gains a parallel return `terminal: { shape: 'handback' | 'final-reply'; index: number; timestamp: unknown } | null`. It classifies the last attributed entry: a user entry correlated via `isHandbackResult` is `handback`; an assistant entry with `message.stop_reason === 'end_turn'`, non-empty joined text blocks and no `tool_use` block is `final-reply`; anything else is `null`. Background-Bash launch closing uses the terminal entry's index instead of `finalCallIndex` (when `terminal` is null nothing closes). `launches` is unchanged in shape; `handbackMessage` is kept, still set only from the last entry's successful handback result, because `legacyTerminalEvidence` consumes it unchanged.
- D2 — `proveAbsentChildTerminal` (`.claude/hooks/scripts/recheck-completion.ts`) keeps its parse/offer gates, then in order: `inspection.launches.length > 0` → `child ${id} transcript has open launches: ...`; `inspection.terminal === null` → `child ${id} transcript does not end on a successful handback or an end_turn reply`; `offer.state === 'offered'` and no `isHandbackResult` entry at index `< terminal.index` → `child ${id} was offered and has no successful handback` (the handback terminal shape covers the result-is-terminal case; the earlier-index check runs only for `final-reply`); unparseable `terminal.timestamp` → `... terminal entry has no parseable timestamp`; `at >= workerStopAt` → `... terminal stamped at or after the worker stop`. The proof maps `terminal: shape`, `handback_timestamp: stamp` (the accepted terminal entry's stamp per locked Q1).
- D3 — `RecoveredChildProof` (`.claude/hooks/infrastructure/hook-state-core.ts`) gains `terminal: 'handback' | 'final-reply'`; doc comment updated: `handback_timestamp` means the accepted terminal entry's stamp. `EffortEvidenceRecord.recovered_children` comment in `effort-evidence.ts` updated likewise.
- D4 — Live `lastEntryClosesRun`, `evaluateAgentStopBefore`, retained-ledger path and `legacyTerminalEvidence` unchanged; the replay still writes no `agent_lifecycle`. No schema file for `effort-evidence.jsonl` exists; its readers (`skill-completion.ts` `recordEffortEvidence` copies the field verbatim; `effort-evidence-reconcile.ts` `rebuildRecord` reads `expected`/`observed` only) tolerate the extra key.
- D5 (design open question) — No reader of `recovered_children` interprets `handback_timestamp` as a handback call: repo-wide grep shows only `skill-completion.ts` copying the array onto the evidence record and the leaf's own test asserting it; keeping the key per locked design.
- D6 — Tests extend `.claude/hooks/tests/pruned-child-replay.test.ts` only: two new acceptance variants (`final-reply`, `early-handback`), six new refusal variants, `entry-after` gets `stop_reason: 'end_turn'` and moves from the refusal matrix into a new acceptance test, test5 gains `terminal`/`handback_timestamp` assertions. No fixture `.jsonl` files added; synthetic transcripts stay generated inline.

Open limitation preserved: pruned children with open background Agent launches are still not recovered (no notice closes an Agent launch).

## Read-first

- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript`, `isHandbackResult`, `isSuccessfulHandbackResult`, `resolveHandbackOffer`, `assistantText`, `toolResultToolUseId`, `TranscriptEntry`, `EffortEvidenceRecord.recovered_children` comment.
- `.claude/hooks/scripts/recheck-completion.ts` — `proveAbsentChildTerminal`, `rejudgeLatestWorkerStop`, `legacyTerminalEvidence`, `conditionReason`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `RecoveredChildProof` (~line 461).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStopBefore` absent-child judge contract, `AbsentChildJudgment`.
- `.claude/hooks/tests/pruned-child-replay.test.ts` — scenario harness, `childTranscriptLines`, criterion tests.
- `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p6-child.jsonl` — real child shape: handback call carries `stop_reason: null`.
- `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p11-child.jsonl`, `transcript-p12-child.jsonl` — real `end_turn` last entries.
- `issues/chart/progression-evidence/forks/progression.md` `## Taken` Q1 (authoritative repo copy).
- `learnings/LESSONS.md` — read; no active lesson matches this mechanism.

## Interfaces

```ts
// effort-evidence.ts — extended return of inspectWorkerTranscript
{ launches: string[]; handbackMessage: string | null;
  terminal: { shape: 'handback' | 'final-reply'; index: number; timestamp: unknown } | null }

// hook-state-core.ts — RecoveredChildProof
{ agent_id: string; transcript_path: string; transcript_sha256: string;
  handback_timestamp: string; terminal: 'handback' | 'final-reply' }
```

Reused, not rebuilt: `isSuccessfulHandbackResult`, `isHandbackResult`, `toolResultToolUseId`, `contentBlocks`, `assistantText`, `resolveHandbackOffer`, `deriveSiblingAgentTranscriptPath`, `evaluateAgentStopBefore`, the test's `seedScenario`/`runRecheck` harness.

## Waves

Every wave holds one unit → serial-solo: A implements the plan itself, no workers.

- W1 U1 — "pruned-child-terminal". Owns `.claude/hooks/infrastructure/effort-evidence.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/scripts/recheck-completion.ts`, `.claude/hooks/tests/pruned-child-replay.test.ts`. Shared test resource: none beyond the file's own `TEMP_ROOT`. Depends on: nothing.

## Criterion proof map

Proof command for every criterion: `akrogon run-check --name '<label>' -- bun test --timeout=120000 ./.claude/hooks/tests/pruned-child-replay.test.ts` (runner exists at AKROGON_BASE; bun:test is the repo's configured typescript toolkit; the `.` prefix avoids the name-filter trap). The test spawns the real `recheck-completion.ts` via `bun` — the real boundary, the real consumer result. No live run, no model call, no paid action; no `merge_checks` or whole-suite additions the brief does not name.

### Criterion 1 — not-offered child ending on `end_turn` recovers with `terminal: 'final-reply'`

- Test: new `test('criterion 6: ...')` in `pruned-child-replay.test.ts`; variant `final-reply` = base without the offer attachment (resolves `not-offered`), trailing assistant `{ stop_reason: 'end_turn' }` text reply stamped `CHILD_OK_TS`. Route: `deferred` (proves the deferred progression closes). Asserts exit 0, `completed`, dispatch `completion_outcome === 'passed'`, evidence record `recovered_children[0]` has `agent_id: CHILD`, `terminal: 'final-reply'`, `handback_timestamp: CHILD_OK_TS`, sha256 of file.
- Observation: the replay's exit 0/`completed` plus the written evidence record — real boundary is the `bun recheck-completion.ts` spawn against seeded state. Product failure caught: #424 handback-only rejection. Size: seconds. Rerun trigger: changes to the three owned product files or the test file.
- Condition checks: `end_turn` required (red case `no-end-turn` in criterion-3 set); strict `at < workerStopAt` (`at-stop`/`late-stop` red at planning); unparseable stamp (`unparseable-ts`); untimed metadata never refuses (api-request-blob sits mid-file in `final-reply` like `ok`).
- Red at planning (`check plan-red: 1 implementation/check-plan-red-1793133939711-1408224.log`): exit 1, `unresolved: child aChildPruned01 transcript does not end on a successful handback` — the #424 handback-only rejection.

### Criterion 2 — offered child with an earlier successful handback then `end_turn` recovers

- Test: new `test('criterion 7: ...')`; variant `early-handback` = base with offer attachment, successful SubagentHandback call+result mid-transcript, then more work and trailing `end_turn` reply; the old `entry-after` variant gains `stop_reason: 'end_turn'` and is a second child in the same test. Route: `suspended`. Asserts exit 0, `completed`, two proofs each `terminal: 'final-reply'` with the reply stamp.
- Observation: same spawn boundary. Product failure caught: the reported child that handed back early and kept working still refuses at base. Size: seconds. Rerun trigger: same files.
- Condition checks: handback must sit before the terminal entry (the trailing entry must not be another `tool_use` — covered by `last-tool-use` refusal); an earlier handback alone does not close (`no successful handback` refusal stands when the result failed).
- Red at planning (same check log): exit 1, `unresolved: child aChildPruned01 transcript does not end on a successful handback; child aChildPruned02 transcript does not end on a successful handback`.

### Criterion 3 — refusal names child and reason for every non-terminal shape

- Test: extended criterion-2 matrix (`variant` + `expect` rows). New variants and expected substrings:
  - `last-tool-use` — final attributed assistant entry carries `tool_use` (Bash call, `stop_reason: 'tool_use'`) → `does not end on a successful handback or an end_turn reply`.
  - `pending-result` — final attributed entry is a user `tool_result` for a Bash call with `success: false` (pending/failed, not a successful handback result) → same shape refusal.
  - `no-end-turn` — final attributed entry is an assistant reply whose `stop_reason` is absent (not `'end_turn'`) → same shape refusal.
  - `offered-no-handback` — offer attachment retained, `end_turn` reply, no SubagentHandback anywhere → `offered and has no successful handback`.
  - `launch-bash-final` — `end_turn` reply after an unclosed background Bash launch → `open launches`.
  - `bash-notice-noncomplete` — Bash launch plus a `status: running` notice before the reply → `open launches` (notice exists but does not close).
  - Kept rows unchanged: `missing`, `doubled-only`, `unparseable` (line does not parse), `offer-unknown`, `launch-agent`, `launch-bash`, `unparseable-ts`, `at-stop`, `late-stop`, `no worker transcript on record`.
  - `entry-after` removed from the matrix (its new ending is acceptance, asserted in criterion 7); `no-handback` row expectation retargeted to `offered and has no successful handback` (its last entry is the refused result → reaches the offer obligation first in D2's order? No: the refused result is the last attributed entry → `terminal === null` fires first; row expectation set to the shape refusal `does not end on a successful handback or an end_turn reply`).
- Observation: exit 1 `unresolved` naming `CHILD` and the reason, no `completed_at`, no `recovered_children` record — the real consumer-visible refusal. Size: minutes (matrix reruns the spawn per row). Rerun trigger: same files.
- Condition checks: `at or after`/`unparseable timestamp`/`unparseable line`/`missing or unreadable`/`cannot be derived`/`unknown`/`launch`/`offered and has no successful handback` rows each fail on exactly their decision's violation. Deliberate break (locked by standing design): accept a last assistant entry that carries `tool_use` → `last-tool-use`, `no-end-turn` (`stop_reason` ignored under the break is still null-shaped; the `tool_use` break alone makes `last-tool-use` green) — recorded: the break flips `last-tool-use` red→green, i.e., the refusal is the thing tested; at planning the row is red at base only where the assertion names the new reason text (`pending-result`, `no-end-turn`, `launch-bash-final`, `bash-notice-noncomplete` all fail at base with `unresolved` but wrong reason; `last-tool-use` and `offered-no-handback` fail at base on the old reason text too — every new row is red on `expect` mismatch, none silently green).
- Red at planning (same check log): the matrix's first retargeted row `no successful handback` fails `expect ... toContain('does not end on a successful handback or an end_turn reply')` against `unresolved: child achildpruned01 transcript does not end on a successful handback`; the test aborts there, and every later new row fails the same way at base (each expected reason text does not exist yet — verified `last-tool-use`/`pending-result`/`no-end-turn`/`offered-no-handback`/`launch-bash-final`/`bash-notice-noncomplete` variants all end in refusal under the base rule before their new reason could appear).

### Criterion 4 — child ending on its successful handback result still recovers with `terminal: 'handback'`

- Test: existing criterion-1 and criterion-5 tests (already green at base for the result) plus added assertions in test5: `proof[0].terminal === 'handback'` and `handback_timestamp` unchanged at `CHILD_OK_TS`.
- Observation: the new-key assertion is red at base (key absent); the result stays locked. Size: seconds. Rerun trigger: same files.
- Red at planning (same check log): `expect(proof[0].terminal).toBe('handback')` fails — `terminal` is `undefined` (`the handback shape is recorded / Expected: "handback" / Received: undefined`).

## Commit sequence

1. `test(pruned-child-terminal): ...` — all test-file changes above, committed before product code, with `Test-Change: .claude/hooks/tests/pruned-child-replay.test.ts <source and reason>` trailer (changes existing expectations: `entry-after` moved, `no-handback` retargeted, test5 assertions added — cite locked Q1 + brief criteria 1-4).
2. Implementation commits in `effort-evidence.ts` → `hook-state-core.ts` → `recheck-completion.ts` order (or one feature commit); no test file touched there.

## Verification steps for the unit

1. Red run of the new/changed tests at base (done at planning, outputs recorded above).
2. After implementation: `akrogon run-check --name 'criterion-tests' -- bun test --timeout=120000 ./.claude/hooks/tests/pruned-child-replay.test.ts` → exit 0, all tests pass.
3. Deliberate break: edit `proveAbsentChildTerminal`'s terminal gate to accept a last assistant entry carrying `tool_use`; rerun the criterion-3 matrix → `last-tool-use` row must go red (refusal expected but completion recovered). Revert.
4. Typecheck: `bun run hooks:typecheck` green on the touched files (repo `checks.cheap` runs `framework:verify:cheap` at implement end).
5. `akrogon verify` on the committed head.

## Docs

- `.claude/hooks/AREA.md` — checked: it describes `resolveHandbackOffer` and `evaluateAgentStop` only, never the handback-only rule; no update needed.
- `.claude/hooks/scripts/recheck-completion.ts` header comment — updated in 6fb456885 to name both terminal shapes.
- No agent skill, guide or operator doc names the pruned-child rule; `docs/reference-index.md` unchanged.

## Implemented at synthesis (serial-solo, this pass)

- `2f44e7907` test commit (before product code, `Test-Change` trailer).
- `6fb456885` product commit: `effort-evidence.ts` (`inspectWorkerTranscript` returns `terminal`, notices close before it, `isHandbackResult` exported), `hook-state-core.ts` (`RecoveredChildProof.terminal`), `recheck-completion.ts` (`proveAbsentChildTerminal` obligation chain + header).
- Green run: `check criterion-tests: 0 implementation/check-criterion-tests-1793134042851-1509332.log` — 7 pass / 0 fail.
- Deliberate break evidence: accepting any last assistant entry as `final-reply` turned `check break: 1 implementation/check-break-1793134034490-1507937.log` red — the `tool_use` last-entry case no longer refuses (offered-obligation message surfaced instead); reverted and re-verified.
- `bun run hooks:typecheck` clean; `akrogon verify` green on `6fb456885`.
