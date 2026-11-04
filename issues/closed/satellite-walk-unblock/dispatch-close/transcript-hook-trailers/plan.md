# Plan: transcript-hook-trailers

Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-walk-unblock/dispatch-close/transcript-hook-trailers`
Repo: framework. Worktree: `/home/ivan/.akrogon/worktrees/framework/transcript-hook-trailers`.
Source of scope: `brief.md` + locked `design.md` (dispatch-close fork #513 part only; #514 supersession is the sibling leaf, out of scope).

## Read first

- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript` (:494), terminal-entry selection (:560-583), `handbackMessage` (:602), `offerSignal` attachment shape (:637-642), `isHandbackResult` (:378).
- `.claude/hooks/scripts/recheck-completion.ts` — `proveAbsentChildTerminal` (:260, refusal at :294), worker-transcript caller `legacyTerminalEvidence` (:368, inspect call :375, refusal :380), `replayKind` (:191), `workerTranscript` (:223), `ledgerEntry` (:235).
- `.claude/hooks/tests/pruned-child-replay.test.ts` — seeded scenario harness (`seedScenario`, `childTranscriptLines`, `runRecheck`), existing refusal table at :589-592.
- `.claude/hooks/tests/phase-advance-replays.test.ts` — `seedLegacyDeferredRecord` (:1889) pre-ledger deferred seed, `writeTranscriptVariant` (:1961), `runRecheck`/`selectorArgs` (:1035/:1039).
- `.claude/hooks/tests/fixtures/context-acceptance/combined-parent.jsonl:20` — real attachment shape: top-level `type: "attachment"`, subtype in `attachment.type` (`hook_success`).
- `.claude/hooks/AREA.md` — one test file per source module; `bun test` from repo root with `./` prefix (lesson 2026-09-13); spec sandbox preload.
- `learnings/LESSONS.md` — read; no lesson changes this plan's mechanism (2026-10-17 ledger-order lesson is the sibling leaf's, not this one's).

## Decisions

- D1 — Terminal-entry selection walks back over trailing *attributed* hook attachments. In `inspectWorkerTranscript`, replace `const last = attributed[attributed.length - 1]` with a reverse walk that skips entries where `entry.type === 'attachment'`, `entry.attachment` is a non-null non-array object, and `typeof attachment.type === 'string' && attachment.type.startsWith('hook_')`. The first attributed entry failing that predicate is the terminal candidate; `undefined` when every attributed entry is a hook trailer (then `terminal` stays null). Only `type: 'attachment'` entries skip — user and assistant entries can never be skipped.
- D2 — `handbackMessage` needs no separate change. Design's open question answered: it is derived from `terminal.shape === 'handback'` (:602), so it follows the same skipped selection automatically. This is what closes the worker path in `legacyTerminalEvidence` (:375) with zero edits to `recheck-completion.ts` — criterion 4 is satisfied inside `inspectWorkerTranscript`.
- D3 — No change to `launches`, `notices`, `isHandbackResult` correlation, `resolveHandbackOffer`, or `buildForkEvidence`/`lastEntryClosesRun` (the latter filters only user/assistant entries; attachment trailers never reach it). The one edited site is the `last` selection plus a small `isHookTrailer` predicate.
- D4 — Test placement follows the existing criterion files: child-path cases extend `.claude/hooks/tests/pruned-child-replay.test.ts` (it owns `proveAbsentChildTerminal` coverage); worker-path cases extend `.claude/hooks/tests/phase-advance-replays.test.ts` (it owns the pre-ledger `legacyTerminalEvidence` route via `seedLegacyDeferredRecord`). New cases are labelled `trailer-cN` and new variants added to `ChildVariant['kind']`. Synthetic seeded attachments copy the committed `hook_success` layout with `agentId`/`sessionId` attribution, subtypes `hook_cancelled` and `hook_non_blocking_error` (the two #513 names).
- D5 — `recheck-completion.ts` is not edited. Criterion 4's "same skip" is inherited because its caller reads `inspection.terminal`/`inspection.handbackMessage` from the one selection.

## Interfaces needed (all existing)

- `inspectWorkerTranscript(transcriptPath, agentId, sessionId)` → `{ launches, handbackMessage, terminal }` — edited.
- `proveAbsentChildTerminal` and `legacyTerminalEvidence` — consumers, unchanged.
- Test harness: `seedScenario`, `childTranscriptLines`, `runRecheck`, `childTranscriptPath` (pruned-child file); `seedLegacyDeferredRecord`, `writeTranscriptVariant`, `runRecheck`, `selectorArgs`, `HAIKU_PIN` (replays file).

## Unit checklist (waves)

Serial-solo run: tests are written by A this pass; the implement phase holds one product file.

| Wave | Unit | Paths owned | Depends on |
|---|---|---|---|
| 1 | U1: criterion tests, child path | `.claude/hooks/tests/pruned-child-replay.test.ts` | — (A writes this pass) |
| 1 | U2: criterion tests, worker path | `.claude/hooks/tests/phase-advance-replays.test.ts` | — (A writes this pass) |
| 2 | U3: product change | `.claude/hooks/infrastructure/effort-evidence.ts` (terminal selection only) | U1+U2 committed |

Docs: no agent or human doc affected — the only description of the rule is the doc-comment above `inspectWorkerTranscript`/`WorkerTerminal`, updated in place with the code change.

## Criterion proofs

### Criterion 1 — child transcript ending on handback + `hook_cancelled` + `hook_non_blocking_error` completes

- Test: `trailer-c1` in `pruned-child-replay.test.ts`. New variant `ok-hook-trailers`: `childTranscriptLines(childId, 'ok')` (ends on the successful handback result at `CHILD_OK_TS`) plus two attributed attachment entries `attachment.type: 'hook_cancelled'` then `'hook_non_blocking_error'` stamped `2026-10-20T10:00:02/03Z`. Route `suspended` via `seedScenario`/`runRecheck` — the spawned process is the real `bun .claude/hooks/scripts/recheck-completion.ts` boundary.
- Observation proving it: boundary = `recheck-completion.ts` over the seeded hook state + sibling child transcript in `TEMP_ROOT`. Before: exit 1 `unresolved: child aChildPruned01 ... does not end on a successful handback, an end_turn reply or a harness-ended reply`. After: exit 0 `step 'test-pcr-worker' completed`, `completed_at` set, `completion_outcome: 'passed'`, recovered-child proof `{ agent_id: CHILD, terminal: 'handback', handback_timestamp: CHILD_OK_TS }`. Catches the product failure #513 reported (lost SubagentStop → trailers mask the handback → dispatch unclosable).
- Command: `akrogon run-check --name trailer-c1 -- bun test ./.claude/hooks/tests/pruned-child-replay.test.ts -t trailer-c1`
- Size: seconds. Rerun trigger: any change to terminal selection or child-proof code. Model-facing inputs: none (deterministic seeded fixtures, replayed by the test process; no model or outside stage).
- Condition check: the condition requires the walk to skip *only* hook attachments and to reach the handback result. A violation "never skips trailers" is the base bug — shown red below. A violation "skip applies but wrong terminal proof recorded" cannot exist: the proof fields all read `inspection.terminal` of the same selection.

### Criterion 2 — last *message* entry an assistant tool_use + trailers still refuses

- Test: `trailer-c2` in `pruned-child-replay.test.ts`. New variant `last-tool-use-hook-trailers`: `last-tool-use` base (attributed `end_turn` assistant entry carrying a `tool_use` block, `offered: false`) plus the same two hook trailers. Suspended route.
- Observation: same boundary. Expected exit 1, stdout contains `unresolved`, names `aChildPruned01`, contains `does not end on a successful handback, an end_turn reply or a harness-ended reply`, `completed_at` undefined. Before the change it refuses identically (no behavioral delta; it guards the skip never swallowing a tool_use).
- Command: `akrogon run-check --name trailer-c2 -- bun test ./.claude/hooks/tests/pruned-child-replay.test.ts -t trailer-c2`
- Condition check (skip must not treat a tool_use entry as terminal): red demo T0 below.
- Size: seconds. Rerun trigger: any change to the skip predicate or terminal shape rules.

### Criterion 3 — a non-hook trailing entry still decides

- Test: `trailer-c3` in `pruned-child-replay.test.ts`, two rows:
  - `user-after-hook-trailers`: `ok` base + an attributed plain user message (`message.content` text, no `toolUseResult`/`toolEndsTurn`) at `2026-10-20T10:00:01Z` + the two hook trailers → refuses with the same `does not end on...` line (the user entry stops the walk and is no terminal shape).
  - `delta-after-hook-trailers`: `ok` base + attributed attachment `attachment.type: 'deferred_tools_delta'` (`addedNames: ['Bash']`) + the two hook trailers → refuses identically. This row pins the `hook_` prefix boundary: a non-`hook_` attachment still decides (non-terminal).
- Observation: same boundary, exit 1 with the named refusal for both rows.
- Command: `akrogon run-check --name trailer-c3 -- bun test ./.claude/hooks/tests/pruned-child-replay.test.ts -t trailer-c3`
- Condition check (skip predicate must reject non-`hook_` entries): red demo T1 below.
- Size: seconds. Rerun trigger: any change to the skip predicate.

### Criterion 4 — worker-transcript path (`legacyTerminalEvidence`, caller at :375)

- Tests in `phase-advance-replays.test.ts`, synthetic seeded transcripts (labelled), `seedLegacyDeferredRecord` for a pre-ledger deferred record (no `agent_lifecycle` entry — `ledgerEntry` returns null so `legacyTerminalEvidence` runs), `runRecheck(selectorArgs(LEGACY_SKILL, ...))`:
  - `trailer-c4`: worker transcript = attributed assistant `SubagentHandback` tool_use (model/effort/version pinned to `HAIKU_PIN`, version `2.1.302`) + attributed user handback result (`toolUseResult.success`, `toolEndsTurn: true`) + the same two hook trailers. Before: `unresolved: worker transcript does not end on its own successful handback`. After: exit 0 `completed`, `completion_outcome: 'passed'`, deferred progression drained, a `cli-replay` verified evidence record appended.
  - `trailer-c4b`: same transcript but the last message entry is an attributed assistant `end_turn` reply with text (no tool_use) before the trailers. Still exit 1 `unresolved: worker transcript does not end on its own successful handback` — refusals unchanged: a final-reply terminal carries no `handbackMessage`.
- Observation: boundary = the real script over the seeded pre-ledger record + transcript. Catches the same lost-stop failure on the worker lane.
- Commands: `akrogon run-check --name trailer-c4 -- bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t trailer-c4` and `--name trailer-c4b -- bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t trailer-c4b`
- Size: seconds. Rerun trigger: any change to terminal selection or the legacy evidence path.
- Condition check (walk must not accept an earlier terminal when a non-terminal entry intervenes): T1 red demo shifts this refusal to `unresolved: effort still unverified (incomplete-transcript)` — the refusal text changes, which the assertion catches; a full pass-through is impossible because `buildForkEvidence`'s independent `lastEntryClosesRun` still reads the un-skipped last entry.

## Red demonstrations

- Intended red (positive cases, base code): `trailer-c1` and `trailer-c4` fail on the base because the trailers are the last attributed entries — outputs recorded below after the run.
- Violation demos (temporary edits, discarded before the test commit):
  - T0 (criterion 2's condition): in `inspectWorkerTranscript`, drop `&& !hasToolUse` from the `end_turn` branch so a tool_use reply reads terminal → `trailer-c2` goes red.
  - T1 (criteria 3/4-boundary condition): make the walk pick the last attributed entry *of a terminal shape* (skip every non-terminal entry, not just hook trailers) → `trailer-c3` both rows and `trailer-c4b` go red.

## Evidence log

- `check trailer-c1: 1` — intended red on base: `recheck-completion: unresolved: child aChildPruned01 transcript does not end on a successful handback, an end_turn reply or a harness-ended reply`, exit 1 (the brief's exact pre-change refusal). Log: `implementation/check-trailer-c1-1793515904581-663599.log`.
- `check trailer-c4: 1` — intended red on base: `recheck-completion: unresolved: worker transcript does not end on its own successful handback`, exit 1. Log: `implementation/check-trailer-c4-1793515913696-664309.log`.
- `check trailer-c2: 0`, `check trailer-c3: 0`, `check trailer-c4b: 0` — refusal guards green on base (expected; they pin unchanged behavior). Logs: `implementation/check-trailer-c2-1793515909413-663877.log`, `check-trailer-c3-1793515909661-663975.log`, `check-trailer-c4b-1793515919740-664672.log`.
- `check trailer-t0-violation: 1` — temporary edit (skip + `!hasToolUse` dropped from the end_turn branch) turned `trailer-c2` red: recheck printed `step 'test-pcr-worker' completed` instead of refusing the tool_use ending. Edit discarded. Log: `implementation/check-trailer-t0-violation-1793515974840-673944.log`.
- `check trailer-t1-violation2: 1` — temporary edit (walk to the last terminal-shaped entry, preferring handback over final-reply) turned `trailer-c3` red (`completed` past the trailing user message and delta attachment). Log: `implementation/check-trailer-t1-violation2-1793516012369-676314.log`.
- `check trailer-t1b-violation2: 1` — same edit turned `trailer-c4b` red: refusal shifted to `unresolved: effort still unverified (incomplete-transcript)` because the walk accepted the earlier handback while `buildForkEvidence` correctly read the last entry. Log: `implementation/check-trailer-t1b-violation2-1793516012560-676417.log`.
- All violation edits reverted; `git diff .claude/hooks/infrastructure/effort-evidence.ts` is empty.
- `bun run hooks:typecheck` — clean (exit 0, no diagnostics).
- Env: `akrogon status` and the design name no credentials; `env_names: []`. No operator blockers.

## Implement-phase note

The unit table's U3 is the only product change. Proof commands rerun at implement end: the five `check trailer-*` lines above must read 0 (c1/c4 flip to green, the three guards stay green).
