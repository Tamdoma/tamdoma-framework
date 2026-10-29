# Plan: ended-child-terminal

Replay judges every launched child the ledger cannot prove terminal — retained or pruned — from the child's own transcript, and accepts a third ending: a final attributed assistant entry with no `tool_use`, stamped before the worker stop, carrying a non-null `stop_reason` outside {`end_turn`, `tool_use`, `pause_turn`}. That ended ending is failed-terminal and owes no handback; `RecoveredChildProof.terminal` names it `'failed-terminal'` so the evidence record reads a failed child, not a success. Live SubagentStop never supplies the judge and is unchanged.

## Decisions

- D1 (locked Q5 5a): `evaluateAgentStopBefore`'s child loop consults the judge whenever the ledger lacks a proof — a missing entry or retained events whose latest-before-`beforeAt` event is not `stop`+`terminal`. When `latest` is a terminal stop the ledger short-circuits as today and no transcript is read. Without a judge the retained branch is byte-identical to today.
- D2 (design open — ended-shape placement): the ended shape lives in `inspectWorkerTranscript` as `WorkerTerminal.shape: 'ended'` — last attributed entry is an assistant entry with `message.stop_reason` non-null and not `end_turn`/`tool_use`/`pause_turn`, and no `tool_use` block (the same no-tool_use guard `final-reply` uses; text is not required). Worker terminal evidence stays unchanged: `handbackMessage` is still set only by the `handback` shape, so `legacyTerminalEvidence` keeps refusing (`worker transcript does not end on its own successful handback`) and `lastEntryClosesRun`/`waitForForkComplete` are untouched. Bash-launch closing still uses `terminal.index`, so a completed notice before an `ended` entry still closes its Bash launch — the existing open-descendant check.
- D3 (Q5 reason set — B's narrow-set dissent recorded): `ended` accepts every non-null `stop_reason` outside the three exclusions. No reason-name allowlist (a structural exclusion covers any harness kill), no text matching (the ended entry's text is unconstrained; the non-empty-text requirement stays specific to `final-reply`).
- D4: `proveAbsentChildTerminal` (name kept) gains `childEvents: AgentLifecycleEvent[]` — the child's ledger events before the worker stop, empty for a pruned child. Gate order stays: path, line parse, offer-unknown, open launches, terminal null (refusal text extended to name the ended reply), offered-obligation (`final-reply` only, unchanged), stamp parse, stamp < `workerStopAt`, then the new order reconcile: any `childEvents` `kind: 'start'` with `at > terminalAt` refuses `child <id> transcript ending predates a recorded start before the worker stop`. The check runs for every shape and only after the stamp parses.
- D5: `RecoveredChildProof.terminal` gains `'failed-terminal'`; `proveAbsentChildTerminal` maps `shape 'ended'` → `'failed-terminal'`, `handback`/`final-reply` pass through. `hook-state-core.ts` and `effort-evidence.ts` comments updated.
- D6 (renames/comments): the judge signature becomes `(childAgentId, childEventsBefore: AgentLifecycleEvent[]) => AbsentChildJudgment`; the parameter is renamed `absentChildJudge` → `childJudge` and `judgedAbsent` → `judgedChildren` (retained children are judged too). `AbsentChildJudgment`, `verdict.recovered_children` and the judge's own name are unchanged. Header comments updated: `recheck-completion.ts` replay paragraph, `evaluateAgentStopBefore` doc block, `WorkerTerminal`.
- D7 (state relied on): live paths unchanged — `evaluateAgentStop`/`recordAgentStop`, the SubagentStop handler, the held-stop drain and TaskStop pass no judge; `rejudgeLatestWorkerStop` is the only judge supplier. No TaskStop integration, no slot-claim changes.

Open limitation preserved: the exact host entry the harness writes for a killed child is unproven beyond the report (hand-written `stop_sequence` fixture, intake-tier); the ended rule deliberately covers every non-excluded reason, not the reported one alone.

## Read-first

- `.claude/hooks/scripts/recheck-completion.ts` — `proveAbsentChildTerminal`, `rejudgeLatestWorkerStop` (the judge closure), `legacyTerminalEvidence`, header replay paragraph.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStopBefore` child loop (~line 1345), `AbsentChildJudgment`, `deriveSiblingAgentTranscriptPath`, `noStartAfterStop`.
- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript` terminal classification (~line 460), `WorkerTerminal`, `isHandbackResult`, `resolveHandbackOffer`, `contentBlocks`, `assistantText`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `RecoveredChildProof` (~line 464), `AgentLifecycleEvent`, `SuspendedStop`.
- `.claude/hooks/posttool/skill-completion.ts` — `recordEffortEvidence` copies `recovered_children` verbatim (no reader change).
- `.claude/hooks/tests/pruned-child-replay.test.ts` — `seedScenario`, `childTranscriptLines`, `runRecheck`, retained-child seeding pattern in the criterion-3 test.
- `learnings/LESSONS.md` — read; relevant: `bun test` needs the `./` prefix (2026-09-13), leaf artifacts belong in the authoritative checkout's issues/ tree (2026-09-13), ledger order judges supersession (2026-10-17 held-stop-event-order — the same order discipline the D4 reconcile applies).

## Interfaces

```ts
// effort-evidence.ts
interface WorkerTerminal { shape: 'handback' | 'final-reply' | 'ended'; index: number; timestamp: unknown }

// hook-state-core.ts
interface RecoveredChildProof { /* ... */ terminal: 'handback' | 'final-reply' | 'failed-terminal' }

// hook-state-tracking.ts
evaluateAgentStopBefore(state, sessionId, agentId, stop, beforeAt,
  childJudge?: (childAgentId: string, childEventsBefore: AgentLifecycleEvent[]) => AbsentChildJudgment)

// recheck-completion.ts
proveAbsentChildTerminal(childAgentId, sessionId, workerTranscriptPath, workerStopAt,
  childEvents: AgentLifecycleEvent[]): AbsentChildJudgment
```

Reused, not rebuilt: `inspectWorkerTranscript`, `resolveHandbackOffer`, `deriveSiblingAgentTranscriptPath`, `isHandbackResult`, `evaluateAgentStopBefore`, the test's `seedScenario`/`runRecheck`/`childTranscriptLines` harness.

## Waves

Every wave holds one unit → serial-solo: A implements the plan itself, no workers.

- W1 U1 — `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`. `RecoveredChildProof.terminal` union, the judge signature (new `childEventsBefore` arg), the retained-child consult, renames, comments. Lands first: U2's judge and proof mapping consume the types.
- W2 U2 — `.claude/hooks/infrastructure/effort-evidence.ts`, `.claude/hooks/scripts/recheck-completion.ts`. `WorkerTerminal 'ended'` classification, `proveAbsentChildTerminal`'s `childEvents` param + obligation order + reconcile + `'failed-terminal'` mapping, refusal wording, header comment.

Shared test resource: none beyond the file's own `TEMP_ROOT`. The criterion tests land in `.claude/hooks/tests/pruned-child-replay.test.ts` at plan time, owned by no unit.

## Criterion proof map

Proof command for every criterion: `akrogon run-check --name 'ended-child' -- bun test --timeout=120000 ./.claude/hooks/tests/pruned-child-replay.test.ts` (runner and `bun:test` toolkit exist at base; `./` prefix avoids the name-filter trap). The test spawns the real `bun recheck-completion.ts` against seeded temp state — the real boundary, the consumer-visible result. No live run, no model call; no `merge_checks` or whole-suite additions the brief does not name.

### Criterion 1 — retained child, `stop_sequence` ending, completes

- Test: `test('c1: ...')` in `pruned-child-replay.test.ts`; variant `ended` (final attributed assistant entry `stop_reason: 'stop_sequence'`, thrash text, stamped `CHILD_OK_TS`, offer attachment retained — an offered ended child owes no handback), `retained: true` seeds the child ledger with `[{start at 09:58}]` and no stop. Route `suspended`. Asserts exit 0 `completed`, `completion_outcome 'passed'`, stdout names no `not yet terminal`, evidence `recovered_children[0].terminal === 'failed-terminal'`.
- Observation: replay exit/stdout plus the written evidence record. Failure caught: the #466 retained-child `not yet terminal` block. Size: minutes (spawn). Rerun trigger: changes to the four owned product files or the test file.
- Condition checks: retained children are judged (base refuses `not yet terminal`); `stop_reason` guard (`ended-tool-use`/`ended-pause`/`no-end-turn` rows, D3 exclusions); no `tool_use` (`ended-tool-mix`); stamp bound (`ended-late`); ended owes no handback (the `ended` variant carries the offer and completes); proof names `failed-terminal` (asserted on the record).
- Red at planning: seeded `retained` + `ended` fixtures refuse `unresolved: ... aChildPruned01 not yet terminal`; the test's exit-0/assert expectations are red.

### Criterion 2 — no ledger entry, same ending, completes

- Test: `test('c2: ...')`; variant `ended` with `retained` unset — `agent_lifecycle` holds no child entry. Route `suspended`. Asserts exit 0 `completed`, proof `agent_id` + `terminal: 'failed-terminal'`.
- Observation: same spawn boundary. Failure caught: the judge serves absent children the new shape too, not only `handback`/`final-reply`. Size: seconds. Rerun trigger: same files.
- Condition checks: judge-shared refusals for absent children proven by the absent matrix rows in the c3 test (`ended-late`, `ended-tool-use` absent rows stay blocking).
- Red at planning: absent `ended` child refuses `does not end on a successful handback or an end_turn reply` (the pre-shape refusal text); the completion assert is red.

### Criterion 3 — excluded endings and stale stamps still block

- Test: `test('c3: ...')` matrix; retained rows `ended-tool-use` (`stop_reason: 'tool_use'`), `ended-pause` (`'pause_turn'`), `no-end-turn` (`stop_reason` absent), `ended-tool-mix` (`stop_sequence` + a `tool_use` block), `ended-late` (stamped `CHILD_LATE_TS`), each asserting exit 1 `unresolved`, the child named, the case reason, and no `not yet terminal` generic; absent rows `ended-tool-use`, `ended-late` prove the judge applies identically to pruned children.
- Observation: exit 1 + reason text. Failure caught: an over-permissive ended guard or a lost stamp bound silently recovering a live child. Size: minutes. Rerun trigger: same files.
- Condition checks: the `ended-late` retained row fails specifically on the stamp bound; `ended-tool-mix` on the tool_use guard; `ended-pause`/`ended-tool-use`/`no-end-turn` on the reason set.
- Red at planning: each row fails its asserted reason at base (`unresolved` arrives as `not yet terminal` for retained rows, `does not end on a successful handback...` for absent rows — never the asserted reason).

### Criterion 5 — a recorded start after the offered ending keeps blocking (brief order 5)

- Test: `test('c5: ...')`; retained `ended` child with a second ledger `start` at `CHILD_OK_TS + 1s` (after the transcript ending, before the worker stop) refuses `child <id> transcript ending predates a recorded start before the worker stop`; a retained `ok` child (successful-handback ending) with the same late start refuses identically — the reconcile is shape-agnostic. Counterpoint: c1's pass proves an ending after the last start still recovers.
- Observation: exit 1 + reason; `completed_at` stays absent. Failure caught: recovery crediting an ending from the child's earlier execution after a resume. Size: seconds. Rerun trigger: same files.
- Condition checks: the start must be after the ending and before the worker stop — events at/after `beforeAt` are already filtered by the existing `before` slice (D1); only `kind: 'start'` invalidates (a later suspended stop does not, per design).
- Red at planning: both rows exit 1 but with `not yet terminal`, never the reconcile reason.

### Criterion 4 — retained offered child, `end_turn` ending, no handback, blocks (brief order 4)

- Test: `test('c4: ...')`; retained `offered-no-handback` child refuses `was offered and has no successful handback` — the existing missing-handback reason through the judge, unchanged for retained children.
- Observation: exit 1 + reason. Failure caught: the ended widening silently exempting offered children of the `final-reply` obligation. Size: seconds. Rerun trigger: same files.
- Red at planning: base refusal is `not yet terminal`, not the handback reason.

## Deliberate-break evidence at planning

Breaks run against absent rows only — the retained consult (U1) does not exist at planning, so retained-condition breaks are implementation-phase steps below.

- B1 (D2/D3 guards): temporary `ended` branch in `inspectWorkerTranscript` without the reason exclusion and no-tool_use guard → absent `ended-tool-use`/`ended-pause`/`ended-tool-mix`/`no-end-turn` rows must flip green; any row staying green under the hole proves the case cannot fail on the violation.
- B2 (stamp bound): same temporary branch plus the `terminalAt >= workerStopAt` guard dropped in `proveAbsentChildTerminal` → absent `ended-late` flips green.
- Discarded before the test commit; red/green output recorded under `implementation/`.

## Implementation-phase verification

1. `akrogon run-check --name 'ended-child' -- bun test --timeout=120000 ./.claude/hooks/tests/pruned-child-replay.test.ts` → green.
2. Deliberate break: flip the retained-consult condition (judge consulted only when the entry is absent) → all `retained` rows must go red. Revert.
3. Deliberate break: drop the `start.at > terminalAt` reconcile → `c5` rows go red. Revert.
4. `akrogon run-check --name 'fts' -- bun test --timeout=120000 ./.claude/hooks/tests/fork-terminal-stop.test.ts` → green (live SubagentStop unchanged, no judge — the design's relied-on state).
5. `bun run hooks:typecheck` on touched files; repo `checks.cheap` at implement end.

## Docs

- `.claude/hooks/AREA.md` — checked: it describes `evaluateAgentStop` and `resolveHandbackOffer` at the live-path level only; the child judge is a replay detail it does not name. No change.
- Code-adjacent comments updated: `recheck-completion.ts` header replay paragraph, `evaluateAgentStopBefore` doc block, `RecoveredChildProof`, `WorkerTerminal`, the `ended` refusal wording.
- No skill, agent, guide or operator doc names the child-terminal rule (grep over `docs/`, `.claude/**/*.md` for `not yet terminal`/`pruned`/`recheck` returned no doc hits).

## Environment

No credentials named by the design; `env: []`, `env_names: []`; `akrogon status ended-child-terminal` prints no `Missing:` lines.
