# Plan: ended-child-shell-evidence

Completion replay accepts a harness-ended (`ended` terminal) child's open background Bash launch when the recorded worker-stop `background_tasks` snapshot is present and lists no task with the launch's recorded host task id; the child records `failed-terminal`. Every other shape of the scenario keeps refusing and names the child plus its open launch: snapshot absent (named as missing), snapshot lists the task id under any status, launch recorded no host task id, launch is an Agent, or the child ended on `end_turn`/handback. Live SubagentStop, the worker's own shell rule and `legacyTerminalEvidence` are unchanged.

## Decisions

- D1 (design open — snapshot shape): `dispatch.suspended_stop?.background_tasks` and `source.held?.background_tasks` are the same shape, `Array<{ id?: string; type?: string; status?: string }>` (`SuspendedStop` hook-state-core.ts:542-550, `PendingSkillStop` :556-571), and one value feeds both producers: `subagentstop-skill.ts` `backgroundTasksOf(raw)` writes the identical array into `recordSuspendedStop` (:119-124) and `holdPendingStop` (:96-110), the `posttool-skill.ts` bind copy at :216 passes `held.background_tasks` through verbatim. `rejudgeLatestWorkerStop`'s `tasks` (`dispatch.suspended_stop?.background_tasks ?? source.held?.background_tasks`, recheck-completion.ts) is the single snapshot passed to the child judge at every call site (replayDeferred :548, replayForkAttempt :654, replayForkCompletion :720). One parameter serves all callers.
- D2: `inspectWorkerTranscript` returns `openLaunches: Array<{ kind: 'bash' | 'agent'; label: string; taskId: string | null }>` — the same post-notice-closure launch set `launches` already reports, carried as records. `taskId` is the host task id `launchResultTaskId` already extracts from the launch's tool result (`null` when no result or no `ID:` marker; always `null` for Agent launches). `launches: string[]` stays byte-identical, derived from `openLaunches`; terminal selection, notice closure and every existing caller are unchanged.
- D3: `proveAbsentChildTerminal` gains `tasks: Array<{ id?: string; type?: string; status?: string }> | undefined`; `rejudgeLatestWorkerStop` passes its existing `tasks` through the judge closure unchanged. Only when `inspection.terminal?.shape === 'ended'`: a `tasks === undefined` snapshot refuses early naming the missing snapshot; otherwise each open launch with `kind === 'bash'` and `taskId !== null` is dropped when `tasks` lists no entry with `id === taskId`. Matching is on `id` alone — any `type`, any `status`. Agent launches, bash launches with `taskId === null` and every dropped-launch survivor keep the existing open-launch refusal, naming the child and the labels.
- D4: refusal order is unchanged — path, line parse, offer-unknown, launch refusal (now the ended-filtered set), terminal-null, offered-handback, stamp, start-reconcile. The absent-snapshot refusal fires inside the ended branch before the generic launch check: `child <id> transcript has open launches: <labels>; worker stop recorded no background_tasks snapshot`. Non-ended children reach the refusal set identical to base, so every existing refusal is byte-stable.
- D5: `RecoveredChildProof.terminal` needs no change — `shape 'ended' → 'failed-terminal'` already maps in `proveAbsentChildTerminal`; the snapshot-accepted child records `failed-terminal` with the ended entry's stamp and the transcript sha.
- D6 (test surface): three `ChildVariant` kinds and three tests join `pruned-child-replay.test.ts` beside `ended-c*`/`criterion-2` rows: `ended-launch-bash` (launch tool_use + tool_result recording `Command running in background with ID: btask1` + ended reply), `ended-launch-bash-noid` (tool_result without the id marker → `taskId` null), `ended-launch-agent` (open Agent launch + ended reply). Snapshots seed through `suspendedFields.background_tasks`, which spreads into `dispatch.suspended_stop` verbatim. The fixture snapshot follows the observed host payload `{"id":"…","type":"shell","status":"…"}`; fixtures stay labelled hand-written/synthetic. No new helpers, no model or outside call.
- D7 (exclusions carried): no change to `evaluateAgentStopBefore`'s own shell rule (worker `launched_shells` vs `stop.background_tasks`), the live SubagentStop path (no judge supplied), `legacyTerminalEvidence` (the `:482` caller keeps reading `inspection.launches`), advance-phase, hook-state writers or the #466 ended-shape accept set. No operator command, no `issues/` edits, no transcript edit or manufactured notice.

Open limitation preserved: the snapshot payload shape in fixtures is hand-written against the observed host record (one `{"id","type":"shell","status"}` sample); the `ended` shape itself remains the hand-written `stop_sequence` fixture #466 documented.

## Read-first

- `.claude/hooks/scripts/recheck-completion.ts` — `proveAbsentChildTerminal` (:301-357), `rejudgeLatestWorkerStop` (`tasks` read and judge closure), header replay paragraph.
- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript` (:460-555): `LegacyLaunch`, notice closure, `launchResultTaskId`, `WorkerTerminal`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStopBefore` (:1817+): the judge signature, the worker's own `launched_shells` vs `stop.background_tasks` rule, `AbsentChildJudgment`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SuspendedStop`/`PendingSkillStop` `background_tasks` (~:542-571), `RecoveredChildProof`.
- `.claude/hooks/posttool/subagentstop-skill.ts` — `backgroundTasksOf` and the one source value feeding `recordSuspendedStop`/`holdPendingStop` (:46-123).
- `.claude/hooks/posttool/posttool-skill.ts` — the `held.background_tasks` copy (:212-216).
- `.claude/hooks/tests/pruned-child-replay.test.ts` — `seedScenario` (`suspendedFields` spread), `childTranscriptLines` (`ended`, `launch-bash`, `launch-agent` variants), `runRecheck`, the `ended-c*` and `criterion-2` rows.
- `.claude/hooks/tests/fork-terminal-stop.test.ts` — live SubagentStop proof for criterion 4.
- `learnings/LESSONS.md` — `bun test` needs the `./` prefix (2026-09-13); leaf artifacts live in the authoritative checkout's issues tree (2026-09-13); leaf worktree needs `bun install` before compiled checks (2026-10-05, done).

## Interfaces

```ts
// effort-evidence.ts
export interface OpenLaunch { kind: 'bash' | 'agent'; label: string; taskId: string | null }
// inspectWorkerTranscript returns { launches: string[]; openLaunches: OpenLaunch[]; handbackMessage; terminal }

// recheck-completion.ts
proveAbsentChildTerminal(childAgentId, sessionId, workerTranscriptPath, workerStopAt,
  childEvents: AgentLifecycleEvent[],
  tasks: Array<{ id?: string; type?: string; status?: string }> | undefined): AbsentChildJudgment
```

Reused, not rebuilt: `inspectWorkerTranscript`'s launch collection and `launchResultTaskId`, `evaluateAgentStopBefore`'s judge closure, `seedScenario`/`childTranscriptLines`/`runRecheck`.

## Waves

Every wave holds one unit → serial-solo: A implements the plan itself, no workers.

- W1 U1 — `.claude/hooks/infrastructure/effort-evidence.ts`. `OpenLaunch`, `openLaunches` on the return, `launches` derived from it. Lands first: U2's filter consumes the records.
- W2 U2 — `.claude/hooks/scripts/recheck-completion.ts`. `proveAbsentChildTerminal`'s `tasks` param, the ended branch (absent-snapshot refusal + bash-drop + surviving-launch refusal), the `tasks` pass-through in `rejudgeLatestWorkerStop`, header comment.

Shared test resource: none beyond the file's own `TEMP_ROOT`. Criterion tests land in `.claude/hooks/tests/pruned-child-replay.test.ts` at plan time (this commit: new variant kinds + `shell-c*` tests; `Test-Change:` trailer).

## Criterion proof map

Every criterion's proof runs the real `recheck-completion.ts` CLI as a subprocess against seeded `.spec` state — the real boundary, the state before and after, the consumer-visible result. Commands (runner `bun:test` and `bun` exist at `AKROGON_BASE`):

- `akrogon run-check --name 'ended-shell' -- bun test --timeout=240000 ./.claude/hooks/tests/pruned-child-replay.test.ts`
- `akrogon run-check --name 'fts' -- bun test --timeout=120000 ./.claude/hooks/tests/fork-terminal-stop.test.ts`

No `merge_checks` or whole-suite requirement beyond what `checks.cheap` already names at implement end. No restart boundaries — each case is a one-shot subprocess.

### Criterion 1 — ended child, snapshot present without the task id → completes, `failed-terminal`

- Test: `test('shell-c1: an ended child whose open Bash launch is absent from the snapshot completes failed-terminal')`; `children: [{ kind: 'ended-launch-bash' }]` (absent child, pruned), `suspendedFields: { background_tasks: [{ id: 'bshell-other', type: 'shell', status: 'running' }] }`, route `suspended`. Asserts exit 0 `completed`, `completion_outcome 'passed'`, one `recovered_children` proof `terminal === 'failed-terminal'`, `handback_timestamp === CHILD_OK_TS`, `transcript_sha256` matches the fixture file.
- Observation: replay exit/stdout plus the written evidence record. Catches: the #567 `transcript has open launches` block on an ended child's outliving shell. Size: seconds. Rerun: any change to the two product files or the test.
- Red at planning (`check ended-shell: 1 .../check-ended-shell-1794164326188-598617.log`, re-confirmed at `check ended-shell-base: 1 .../check-ended-shell-base-1794164426147-750964.log`): `recheck-completion: unresolved: child aChildPruned01 transcript has open launches: Bash background task toolu_launch_bash`, exit 1 vs expected 0.
- Condition checks (D3): the notice-completed clause — the same variant has no `task-notification`, so acceptance proves the absent-notice case; snapshot-membership exclusion proven by shell-c2 rows; `failed-terminal` mapping asserted on the record.

### Criterion 2 — snapshot lists the id (any status), snapshot absent, or no host task id → unresolved

- Test: `test('shell-c2: the launch stays blocking when the snapshot lists its id, is absent, or recorded no id')`; rows on `ended-launch-bash` with snapshots `[{id:'btask1',type:'shell',status:'running'}]`, `[{id:'btask1',type:'shell',status:'completed'}]` and `[{id:'btask1',type:'agent',status:'running'}]` (any-status, any-type presence — matching is on `id` alone), `ended-launch-bash` with `background_tasks` omitted (absent — refusal names the missing snapshot), `ended-launch-bash-noid` with a snapshot present (launch recorded no id). Each asserts exit 1 `unresolved`, `CHILD` and the open-launch naming, `completed_at` absent, no `recovered_children` written.
- Observation: exit 1 + refusal text; record stays open. Catches: absent-snapshot counting as empty, a listed id being ignored for status/type, an unrecorded id slipping through as droppable. Size: seconds. Rerun: same files.
- Red at planning (same base log): `shell-c2` fails at `snapshot absent: names the reason` — the base refusal `child aChildPruned01 transcript has open launches: Bash background task toolu_launch_bash` carries no `background_tasks` naming. The listed-id and `noid` rows refuse identically at base; their discriminating proof is breaks B1/B2 below.
- Condition checks (D3/D4) and their planning breaks — recorded in `Deliberate-break evidence`:
  - `id`-membership keeps refusing under any status and any `type` → break B1.
  - absent snapshot refuses naming it → red at base (assertion on the snapshot wording).
  - `taskId === null` keeps the launch → break B2.

### Criterion 3 — every other refusal shape holds

- Test: `test('shell-c3: an ended child with an open Agent launch stays blocking')`; `children: [{ kind: 'ended-launch-agent' }]`, snapshot present. Exit 1 `unresolved`, names `CHILD` and `open launches`/`Agent child`.
- Remaining clauses are covered by existing rows that run under the same proof command: `end_turn` child + open Bash → `launch-bash-final` (criterion-2 row); handback-terminal child + open Bash → `launch-bash`; offer-unknown → `offer-unknown`; unparseable terminal timestamp → `unparseable-ts`; ended ending predating a recorded start → `ended-c5`; ended stamped at/after the worker stop → `ended-late`/`at-stop` rows; foreign attribution → `offer-unknown` (foreign offer-signal line resolves unknown).
- Observation: exit 1 + reason per row. Catches: the ended widening swallowing Agent launches or success-shaped children. Size: seconds.
- Red at planning (same base log): `shell-c3` passes at base — the base already refuses `open launches`/`Agent child`, so its discriminating proof is break B3 below.
- Condition checks: agent-kind guard → break B3.

### Criterion 4 — live stop handling and worker's own launches unchanged

- Proof: `ended-shell` (existing `criterion 4`, `ended-c*`, `trailer-c*` rows unchanged and passing — the ended filter only widens `ended`+Bash, and every non-ended refusal path is byte-identical) plus `fts` — 25 live `handleSubagentStop` cases including a forked worker reaching the same outcomes on recorded probe sequences. `legacyTerminalEvidence` (`launches` unchanged) is exercised by pre-ledger rows in the same suites.
- Observation: suite exit codes. Catches: a shared-inspector change leaking into live paths. Size: seconds. Rerun: same files.
- Red at planning: not applicable — existing green tests; plan asserts they stay green.

## Deliberate-break evidence at planning

Procedure: implement D2+D3 in memory (uncommitted, discarded before the test commit — tests commit before product code), run `ended-shell` green, then apply each break and re-run.

- B1 — drop the snapshot-membership exclusion (bash launches always dropped for `ended`): the `shell-c2` listed-id rows (`running`, `completed`, `type:'agent'`) must flip green.
- B2 — drop the `taskId !== null` guard (id-less bash launches drop): the `ended-launch-bash-noid` row must flip green.
- B3 — drop the `kind === 'bash'` guard (agent launches drop too): `shell-c3` flips green.
- B4 — the base itself, where the ended acceptance does not exist (the design's named break: positive case fails when the snapshot lookup is removed): `shell-c1` is red at base, recorded above.

Results (each break applied to the in-memory implementation, verified green first at `check ended-shell: 0 .../check-ended-shell-1794164359726-629961.log`, then reverted — product files never committed):

- B1 (`check ended-shell-b1: 1 .../check-ended-shell-b1-1794164387364-664946.log`, with the collector rewrite): `snapshot lists the id running`, `snapshot lists the id completed`, `snapshot lists the id under another type` and `launch recorded no host task id` all complete (`status=0 completed=true`); `snapshot absent` still refuses. B1's filter drops every bash launch, so it exercises B2's clause as a superset — the noid row's own discriminating proof is B2.
- B2 (`check ended-shell-b2: 1 .../check-ended-shell-b2-1794164401285-693947.log`): only `launch recorded no host task id` flips green (`status=0 completed=true`); every listed-id row still refuses.
- B3 (`check ended-shell-b3: 1 .../check-ended-shell-b3-1794164414046-724284.log`): `shell-c3` flips green — the ended child with an open Agent launch completes.
- B4: `shell-c1` red at base (both base logs above).

## Implementation-phase verification

1. `ended-shell` run-check → green on the committed head.
2. Re-apply B1 on the real implementation → listed-id rows flip green; revert.
3. `fts` run-check → green (live path untouched).
4. `bun run hooks:typecheck`; repo `checks.cheap` at implement end.

## Docs

- `.claude/hooks/AREA.md` — checked: it documents the hooks at area level only; the child judge and open-launch detail are not named. No change.
- `docs/` — no doc names `recheck-completion`'s child-launch rule (grep `open launches`/`inspectWorkerTranscript`/`recheck` hits only AREA.md's gate-execution line). No change.
- Updated in place (code-adjacent comments, owned files): `recheck-completion.ts` header replay paragraph + `proveAbsentChildTerminal` doc comment; `inspectWorkerTranscript`'s return-shape doc; the test file's leaf preamble.
- No skill, agent, guide or operator doc is affected.

## Environment

No credentials named by the design (`env: []`); `akrogon status ended-child-shell-evidence` prints `env_names: []` and no `Missing:` lines.
