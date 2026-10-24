# Plan: legacy-shell-notice

Debate off (`debate: no`); planned directly from the brief and locked design against the live checkout at `AKROGON_BASE` c71f316ec.

## Decisions

- D1: `inspectWorkerTranscript` (`.claude/hooks/infrastructure/effort-evidence.ts`) keeps its signature `{ launches: string[]; handbackMessage: string | null }` and its one caller (`legacyTerminalEvidence` in `.claude/hooks/scripts/recheck-completion.ts`, verified by repo search; no other consumer exists). Internally it restructures to a single indexed scan of attributed entries (`entry.agentId === agentId && entry.sessionId === sessionId`) that records, per background launch, `{ label, toolUseId, taskId, index }` where `toolUseId` is the `tool_use` block id and `taskId` is read per D3.
- D2: A background Bash launch is omitted from `launches` only when a closing host notice exists: an attributed `type: 'user'` entry with `isMeta === true`, `entry.origin` equal to `{ kind: 'task-notification', producer: 'session-task' }`, string `message.content` containing `<task-notification>`, whose `<tool-use-id>` equals the launch's tool_use id, whose `<task-id>` equals the launch's recorded task id when the launch result recorded one (D3), whose `<status>` is exactly `completed`, and whose transcript position is after the launch entry and before the worker's final `SubagentHandback` call (per B X3, locked in design Q1: the call, not the result). Notices matching an Agent launch's id never close it; the R1 Agent refusal stands. `failed`, `killed` and `blocked` statuses never close.
- D3 (resolves the design's "Open for the plan"): the launch's task id is read from its `tool_result` entry — the attributed `user` entry carrying a `tool_result` block with `tool_use_id` equal to the launch's tool_use id — by `/Command running in background with ID:\s*(\S+)/` against the block's string content (p10 line 17 shape). A launch whose result carries no matchable id falls back to tool_use-id-only notice matching (Q1's "when the launch result records one"); a notice `<task-id>` mismatch then keeps the launch open only when the result did record a different id.
- D4: `handbackMessage` tightens to the locked tail: it is set only when the last attributed entry is the successful result (`toolUseResult.success === true`, `toolEndsTurn === true`) correlated to a prior `SubagentHandback` `tool_use` (reuse `isHandbackResult`), and the message comes from that final call's `input.message`. Any attributed worker activity after that result, or a final call whose result is not successful, leaves `handbackMessage` null, so the record reports `unresolved: worker transcript does not end on its own successful handback`. This adds no new proof surface: the same tighten already governs `lastEntryClosesRun`; the plan keeps the second (non-tail) unresolved reason distinct so the missing-notice and broken-tail cases report different causes.
- D5: `legacyTerminalEvidence` body unchanged. `recorded launches still open: <names>` remains the open-launch report, and its names remain the `input.taskId ?? tool_use.id` label (p10 yields `Bash background task toolu_016YNXBXBy5wAKSSvyeTXic6`, matching the #303 report's shape). Criterion 2's "naming the open launch" is satisfied by that label on launch-open unresolveds; broken-tail variants resolve to the D4 tail reason instead.
- D6: The criterion-1 replay record is seeded as a pre-ledger direct-mode deferred record, not a blueprint/handoff record. Reason found at plan time: the completer's `checkContextDelivery` gate (`.claude/hooks/posttool/skill-completion.ts:231`) fires only when `getSkillByName(skillName).argumentKind === 'handoff'` and `effortEvidence.kind === 'fork'`; the committed p10 transcript's first prompt predates paged-context fingerprints and fails `classifyDelivery` (`context-delivery incomplete (expected 10, found 0)`, verified live). The real #303 record was made before that gate, so its honest replay seed has `handoff_path: ''` and a `skill` name no SKILL.md defines (`legacy-shell-notice-worker`), which makes the gate inapplicable without touching it. Seed shape: `claimed_at`/`completed_at` set, `completion_outcome: 'blocked'`, `expected_pin: {model: 'claude-haiku-5-5', effort: 'medium'}` (matches the p10 recording), `deferred_progressions[<session>:<tool_use_id>]` present (kind `deferred`), one seeded effort-evidence line carrying `transcript_path`, `agent_id: a9d813455d4e72a30`, `agent_lifecycle` absent, and the worker log written under the record's `log_path` with `Coverage: complete`. `--step` is the skill name (no handoff phase); the transcript path comes from the seeded evidence line via `workerTranscript`.
- D7: Synthetic variants are built in-test by parsing the committed fixture lines into objects, mutating named fields, and writing a copy under `TEMP_ROOT`; the committed fixture files are never modified. Each synthetic file's construction is labelled in the test name/comment per the standing design's synthetic-labelling rule.
- D8: Tests land in two existing files. The replay-matrix cases (criteria 1–3) extend `.claude/hooks/tests/phase-advance-replays.test.ts` (it already seeds records, spawns the real `recheck-completion.ts`, and owns `fixtureTranscript`, `seedDeferredRecord`, `writeLogFor`). The launch-inspection negatives that need no replay join them in the same suite through the same seeded records, since every criterion names the replay's report, not the inspector's return. The existing `replay: deferred record whose transcript records a launch reports unresolved naming it` test's p10 leg changes from "stays unresolved" to the new completed outcome; its p6 (Agent launch) leg is unchanged.
- D9: Serial-solo. Two units, both touching `effort-evidence.ts` consumers and the same test file; the test commit must land before the product change (locked rule), so every wave holds one unit and A implements the plan itself.
- D10: No credential, env var or grant is needed; `akrogon status legacy-shell-notice` shows `env_names: []` and no `Missing:` lines. No doc files change: this leaf alters hook internals only; `.claude/hooks/AREA.md` already describes the shared terminal rule at the right altitude.

## Read first

- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript`, `isHandbackResult`, `lastEntryClosesRun`, `readTranscriptEntries`, `contentBlocks`, `toolResultToolUseId`.
- `.claude/hooks/scripts/recheck-completion.ts` — `legacyTerminalEvidence` (:237), `workerTranscript`, `replayDeferred`, `replayForkCompletion`, `replayKind`, `main` selector path.
- `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p10-fork.jsonl` — lines 16-17 (Bash launch + task id `b8d6j46tp`), 26 (host notice), 33-34 (handback call + successful result); `transcript-p12-fork.jsonl` (async Agent launch); `transcript-p6-fork.jsonl` (Agent launch, no notice).
- `.claude/hooks/tests/fixtures/fork-terminal-stop/events-*.jsonl` — recorded stop sequences the suite replays.
- `.claude/hooks/tests/phase-advance-replays.test.ts` — `seedDeferredRecord`, `fixtureTranscript`, `synthPinnedTranscript`, `runRecheck`, `selectorArgs`, `resetAll`, `writeLogFor`, and the p10 launch-refusal test at ~:1119.
- `.claude/hooks/tests/fork-terminal-stop.test.ts` — live stop handler and drain proofs for p6/p10/p11/p12 (criterion 4 surface).
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatchResult` gates (:200-260, :280-420): context-delivery check, `recordEffortEvidence`, `processDirectSkillCompletion`.
- `issues/chart/completion-evidence-gate/forks/terminal-signals.md` — locked Q1 wording and B's X2/X3 ordering bounds.

## Interfaces

- `inspectWorkerTranscript(transcriptPath, agentId, sessionId): { launches: string[]; handbackMessage: string | null }` — signature unchanged; `launches` now omits notice-closed Bash launches.
- Internal helpers in `effort-evidence.ts` (new, unexported or file-local): notice tag extraction from `message.content` (`<task-notification>`, `<task-id>`, `<tool-use-id>`, `<status>`), launch task-id extraction per D3, and the closing predicate per D2/D4.
- No changes to `recheck-completion.ts`, `subagentstop-skill.ts`, `hook-state-tracking.ts`, `skill-completion.ts` or `context-delivery.ts`.
- Test helpers added inside `phase-advance-replays.test.ts`: a `seedLegacyDirectRecord(worker, transcriptPath)` seeder (D6) and a `p10Variant(mutator)` builder (D7).

## Units and waves

### Wave 1 — U1: red tests (committed first, before product code)

Owns: `.claude/hooks/tests/phase-advance-replays.test.ts` only.
Shared test resource: none; the suite's own `TEMP_ROOT`/`TEST_SPEC_ROOT` sandbox.
Depends on: nothing.

1. New seeded-record test `replay: pre-ledger deferred record with a completed Bash notice completes` (criterion 1): `fixtureTranscript('transcript-p10-fork')`, `seedLegacyDirectRecord` per D6, write the worker log, `runRecheck(selectorArgs(skill, record))` → expect `completed`, `completion_outcome === 'passed'`, deferral drained. Shown red at synthesis: base commit reports `unresolved: recorded launches still open: Bash background task toolu_016YNXBXBy5wAKSSvyeTXic6`.
2. Extend the launch-refusal test's p10 leg (existing test at ~:1119) so the p6 Agent leg stays unchanged; the p10 leg moves under the new completed expectation above. Do not delete the p6 leg — it guards the R1 Agent refusal.
3. New synthetic-variant test `replay: a completed Bash notice that fails correlation keeps the record unresolved` (criterion 2), looping over `p10Variant` cases, each seeded and replayed as in (1), expecting exit 1 `unresolved`:
   - notice removed (launch stays open, names `toolu_016YNXBXBy5wAKSSvyeTXic6`);
   - notice moved after the handback call (between call line 33 and result line 34 is also out of order per B X3 — cover by placing it after the result, the unambiguous after-call position);
   - notice `<tool-use-id>` naming a different id;
   - notice `<task-id>` ≠ `b8d6j46tp` while worker, session and tool-use id match;
   - final handback result `success: false`/`toolEndsTurn` dropped (unresolved; the tail reason, not a launch name);
   - one attributed assistant entry appended after the handback result (unresolved; tail broken);
   - notice `agentId`/`sessionId` rewritten to another identity;
   - notice text kept but entry rewritten as an assistant entry, and a second variant as a `user` entry with `isMeta`/`origin` removed;
   - notice `<status>` set to `failed`, `killed`, `blocked` (three cases);
   - a second background Bash `tool_use` appended before the notice (the second launch stays open, named in the report).
4. New test `replay: an async Agent launch stays unresolved even with a completed notice` (criterion 3): `fixtureTranscript('transcript-p12-fork')` plus a synthetic inserted completed notice naming that launch's tool_use id, seeded and replayed as in (1); expect `unresolved` naming the Agent launch. Recorded-note: the p12 worker's effort pin is `claude-haiku-5-5`/`medium` like p10.
5. `Test-Change:` trailer rule applies to the commit: it adds cases to an existing test file, so the trailer names the added cases and that no existing expectation changed except the moved p10 leg of (2), cited to brief criterion 1.

### Wave 2 — U2: product change

Owns: `.claude/hooks/infrastructure/effort-evidence.ts` (`inspectWorkerTranscript` and file-local helpers only).
Shared test resource: none.
Depends on: U1 (tests committed first).

1. Restructure `inspectWorkerTranscript` per D1–D4: indexed attributed-entry scan collecting launches, the launch-result task id (D3), host notices, the final `SubagentHandback` call index and its correlated successful-result tail check; then filter `launches` by the D2 closing predicate and set `handbackMessage` per D4.
2. Update the function's doc comment to state the notice rule (completed-status host notice before the final handback call closes a background Bash launch; every other launch stays open).
3. Run the planned criterion commands (below); record the rerun command in `implementation/report.md` if any proof command needs correction under the equivalence guard.

## Criterion verification

| Criterion | Proof (command run via `akrogon run-check --name <label> -- <cmd>`) | Observation |
|---|---|---|
| 1 | `bun test .claude/hooks/tests/phase-advance-replays.test.ts` (new C1 test + updated p10 leg) | Exit 0: replay of the unchanged p10 fixture through real `recheck-completion.ts` completes the seeded record (`completed`, `completion_outcome === 'passed`). Product failure it catches: `legacyTerminalEvidence` still listing the noticed launch. Size: minutes (spawned CLI per case). Rerun trigger: any edit to `effort-evidence.ts`, `recheck-completion.ts`, or the fixture. Red-on-base evidence: the same run on this commit reports `unresolved: recorded launches still open` (recorded below). |
| 2 | same file, new variant test | Exit 0: each synthetic variant exits 1 `unresolved`; launch-open variants name `Bash background task toolu_016YNXBXBy5wAKSSvyeTXic6` (or the appended second launch's id). Catches: over-accepting spoofed/uncorrelated/out-of-order notices and wrong statuses. Size: minutes. Rerun trigger: same surfaces. |
| 3 | same file, Agent-notice test | Exit 0: replay stays `unresolved` naming the Agent launch despite the inserted completed notice. Catches: notice logic accidentally clearing Agent launches. Size: seconds. Rerun trigger: same surfaces. |
| 4 | `bun test .claude/hooks/tests/fork-terminal-stop.test.ts .claude/hooks/tests/phase-advance-replays.test.ts` | Exit 0: existing p6/p10/p11/p12 stop-handler, drain, ledger-replay (`suspended`/`killed`) and effort cases all green — live handler and ledger replay behave as on base. Catches: the tightened `handbackMessage` tail or notice filter leaking into unrelated paths. Size: minutes. Rerun trigger: same surfaces plus `subagentstop-skill.ts`, `hook-state-tracking.ts`. |

No `merge_checks` or whole-suite requirement beyond the brief's named proofs; `checks.cheap` covers typecheck (`hooks:typecheck` inside `framework:verify:cheap`).

## Red evidence recorded at synthesis

- `bun -e` probe: `checkContextDelivery({transcriptPath: p10 fixture, agentId: a9d813455d4e72a30})` → `{"status":"fail","evidence":"context-delivery incomplete (expected 10, found 0)"}` — basis for D6's direct-mode seed.
- Criterion 1 red run: `akrogon run-check --name legacy-shell-notice-tests` run af60082d, log `implementation/check-legacy-shell-notice-tests-1792446128548-744055.log` — the new p10 replay test fails on the base commit with `recheck-completion: unresolved: recorded launches still open: Bash background task toolu_016YNXBXBy5wAKSSvyeTXic6`, the brief's named failure.
- Criteria 2/3 runs pass on base (`aa830b74`, `e7729f9e`): they are refusal guards whose verdicts the fix must keep, not red reproductions — the intended-red comparison does not apply at synthesis.
- Tests committed on the leaf branch (`1ed35d6d9`) before any product code.

## Notes for review

- Brief vs design: none conflicting; the design's notice shape matches p10 line 26 verbatim.
- Real open limitation preserved: the R1 Agent-launch refusal stands, and a notice for a Bash launch whose result recorded no task id is matched on tool-use id alone (D3 fallback).
- The sibling leaf `handback-offer-evidence` owns the offer-evidence rule and touches `recheck-completion.ts`/`effort-evidence.ts` in different functions; landing order is handled by the merge rebase, not this plan (Q3 3a).
