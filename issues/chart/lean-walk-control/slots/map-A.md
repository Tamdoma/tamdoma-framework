# Map A: lean-walk-control (blind, 2026-12-05)

Sources: own reads of `.claude/settings.json` hooks, `posttool-read.ts`, `session-lease.ts`, `advance-phase.ts` `decide`, `skill-completion.ts` outline; two Haiku fact reads (advance and validators; tests, replays, ledger), spot-checked at `advance-phase.ts` 1190-1300.

## 1. Inventory against S1a

| Job | Where | Size | S1a class |
|---|---|---|---|
| Position tuple (blueprint, phase, index, entered_at, bindings) | `.spec/orchestrator/state.md` front matter, written by `withProgression` (`hook-state-checkpoint.ts`) and the 4 walk commands | small | phase order (keep) |
| Tuple write guard | `validate-progression-tuple.ts` via `index.ts` | 140 | P6 approval/order (keep) |
| `workflow_state` posture check | `validate-state-transition.ts` + `state-machine.json`, wired at `index.ts` for `state.md` writes, fails open on every odd input | 140 + 52 | record only: goes |
| Phase/skill match at dispatch | `validate-phase-sequence.ts` (rule `phase-sequence`) | 736 test + ~650 | phase order (keep, objective) |
| Advance decision | `advance-phase.ts` `decide`: order, checkpoint, manifest, gate, cohort, pending, triage, failed-record supersede/accept, unfinished records | 1418 | mixed: order + approval keep; triage/supersede/accept are judgment |
| Dispatch tracking (open/complete/fail records, deferrals, cohort, running workers) | `hook-state-tracking.ts` 2942, `hook-state-core.ts` 1217, `running-dispatches.ts` | ~4.5k | record only |
| Completion judging (log parse, verification, triage problems, effort evidence, batch scratch cleanup, step commit) | `posttool/skill-completion.ts` 1250, `posttool-skill.ts` 385, `subagentstop-skill.ts` 250, `posttool-core.ts` 622 | ~2.5k | mostly record only; step commit and declared-output check are objective |
| Log form | `validate-log-route.ts` (ledger: 2,062 `log-route` rows, second-largest code), log-facts | ~200 + lib | record only (form check) |
| Checkpoints and approval | `hook-state-checkpoint.ts` 1834 (arm, stamp, resolve), `approve-checkpoint.ts`, UserPromptSubmit stamp | ~2k | approval (keep) |
| Session lease | `session-lease.ts` 359, `pretool-read.ts`, `posttool-read.ts`, `pretool-bash-lease.ts`, `release-session-lease.ts` | ~900 | N3: goes, replaced |
| Effort guard and evidence | `effort-guard.ts`, `effort-evidence.ts`, `effort-settings.ts`, `scripts/effort-preflight.ts` (no live caller per framework-lean map) | ~1.5k+ | record only |
| Walk receipt, phase-close commit | `walk-receipt.ts`, `step-commit.ts` `commitPhaseClose` | — | record (keep a writer) |

Two state files: the tuple in `state.md`, everything else in `.spec/orchestrator/.hook-state.json`. Checkpoint is duplicated: `checkpoint_gate` in hook state and `pending_checkpoint` synced into `state.md` (`hook-state-checkpoint.ts` sync, warning-only on failure).

Tests: 109 test files, 76k lines import walk-control modules (107 in `.claude/hooks/tests`). `phase-advance-decisions.test.ts` 4,216, `phase-advance-replays.test.ts` 2,977, `session-lease-replay.test.ts` 1,051. No whole-walk end-to-end test exists. `check-unit-outcome-proof.test.ts` (replays `unit-outcome` 77 MB fixtures) is wired to no package script.

## 2. Forks

W1 · What may the advance refuse on? (X2)
- (a, pick) Only objective facts read from current saved state: `--from` is the saved current phase; the phase is not an unapproved checkpoint; each declared output of the phase exists and parses; a `repairs_with` gate's last verdict file says pass; no worker of this phase is still running. Failed-record supersede/accept, triage leftovers and manifest coverage are written to the phase-end record, not refused. Breaks: walks that relied on triage to force a repair now advance; the reviewer reads the record. Invites: one place to add a stop later, which must name its one-right-answer source.
- (b) Today's rules rebuilt cleanly. Keeps 1,418 lines' worth of judgment; fails 6a "smallest design".
- (c) Hook auto-advances on completion. Two triggers, double advance races; S1a names the advance command.

W2 · What tracks dispatches? (record vs judge)
- (a, pick) One append-only walk event log (`dispatch opened/closed`, `block`, `halt`), written by hooks, never read to gate; the advance folds it into the phase-end record. Deletes `hook-state-tracking.ts` records, deferral and supersede logic. Pattern: Temporal/Durable Task event history (record, replay, the workflow code decides).
- (b) Keep minimal dispatch records in `.hook-state.json` for counts. Keeps a second mutable state file.
- (c) No tracking; phase-end record has only times. Loses scoreboard fields (dispatch and repeat counts, blocks by code).

W3 · Lease replacement (N3 row: refuse a real second writer, admit a resumed session)
- (a, pick) Owner is the live Claude process, not the session id: the lock file holds the owner's pid and start time; a write or dispatch from a different live process is refused; a dead owner or the same process after `/clear` or compaction is admitted at once. No idle timer, no refresh on Read (L4's hook and `pretool-read` refresh go). Breaks: PID reuse (removed by start-time match); macOS start-time read differs (Open for the plan: `ps -o lstart`).
- (b) No lease; compare-and-swap on a state revision at each state write. Second writer is caught only at the advance, after it wrote deliverables.
- (c) Keep the session-id lease, shorten the timer. Still refuses every `/clear`.

W4 · Effort evidence (X3)
- (a, pick) Delete the scraper and guard; record the session's effort setting in the phase-end record. S1a: effort is not a protection, approval or order.
- (b) C's ~50-line pre-dispatch check for an objective misconfiguration. A stop on something the operator never asked to stop.

W5 · Log form and completion codes
- (a, pick) `validate-log-route` and the completion-code vocabulary stop nothing; logs are records. A log fact a later script reads as input (verify-rendered-review stamp, LESSONS 2026-10-21) is validated by that consumer at read time. Open: list of machine-read log facts.
- (b) Keep existence and route checks, drop facts checks.

W6 · Phase-end record
- (a, pick) The advance writes one JSON file per closed phase under `.spec/orchestrator/phases/` with scoreboard R2 fields (blueprint, phase, entered and closed times, dispatch and repeat counts, blocks by code, gate verdicts, halts, session ids) plus declared outputs and the advance's own unrefused findings (failed records, triage leftovers). lean-deliverable-record adds the client body. Written, never a gate.
- (b) One appended `walk-log.jsonl`. Harder for the deliverable chart to address one phase.

W7 · Old walks mid-way
- (a, pick) No migration: the new code reads the same `state.md` tuple and current files; `.hook-state.json` is ignored except the open checkpoint, read once and moved. Done-criterion: a recorded mid-walk `.spec` from the old release continues with one advance.
- (b) One-time converter. 8a forbids a migration layer.

W8 · Which existing replays are the bar (6a "passes existing replays")?
- (a, pick) The new whole-walk headless test (first leaf) plus the replay cases that state an outcome (phase-advance-replays, lease replays reduced to the N3 row), not decision-table unit tests; `check-unit-outcome-proof` either wired or deleted with its fixtures (lean-tests holds them until here).
- (b) All 109 files must pass. Pins the old design.

W9 · Leaf order
- (a, pick) L1 whole-walk headless test (enter, 3 phases incl. a checkpoint and a parallel phase, advance, end) driven by real hook binaries and walk commands on a temp `.spec`, no model, run green on the old code; plus the lean-scoreboard walk slice 5 runs on old code (paid, standing grant). L2 new advance + event log + phase record + lease. L3 deletions (tracking, completion judging, effort, log-route, state-transition, lease hooks) with their tests. L4 orchestrator and skill text that names removed commands or codes. L2 and L3 may merge if L3 cannot be proven alone.

W10 · Features that must survive: cohort slots (parallel phases), `repairs_with` gate phases, `blueprint_call` frames, deferrals, residue triage, mini-blueprint walks, rewind, reconcile. Which are used by live blueprints decides W1's scope. (Fog until counted.)

W11 · Selection and checkpoint caller check (from lean-check-classes): approval writes accept only the operator-stamped path and the named approval skill; a fork session with otherwise valid evidence is refused. Belongs in the approval module kept under P6.

## 3. Pitfalls and what removes each

- Fail-closed crash in a kept hook stops a walk (ledger `enforcement-error` 7,641 rows, most test runs): kept hooks are small; each kept block code has one refused and one allowed case at the real entry (N3 rule).
- Claude Code treats exit 1 as non-blocking; only exit 2 blocks (hooks docs): kept protections exit 2; test asserts the exit code, not the text.
- Hooks are a guardrail, not a security boundary (anthropics/claude-code#45427): protections that matter also live in `permissions.deny` (P1, P2).
- Mid-walk consumers (face-med-store at phase 23 of 51): W7 criterion.
- Release ships deletions to consumers on push (lean-tests N5 finding): Q7a one clear message for removed commands (`release-session-lease.ts`, `reconcile-phase.ts` if dropped).
- Parallel batch phases double-advance: cohort membership stays an objective check.
- Deleting dispatch records loses the repair hint the operator uses today ("recheck" commands): phase record lists open dispatches.

## 4. Evidence

- better-than-training · `advance-phase.ts` `decide` (read 2026-12-05) · refusal list above · W1.
- better-than-training · `session-lease.ts` `withLeaseAdmission` (31 min idle, keyed on `session_id`) · W3.
- better-than-training · `.git/tamdoma-blocks.jsonl` (9,852 rows, 2026-10-16..12-05): `enforcement-error` 7,641, `log-route` 2,062 · W5, pitfalls.
- better-than-training · `.claude/scoreboard/census.md`: fleet stops `handoff-schema-invalid`, `log-route` (30 in one consumer, 83 per 100 dispatches), `phase-sequence`, `progression-tuple`, `checkpoint-ambiguous`, `effort-failure` · W1, W4, W5.
- practitioner · Microsoft Durable Task "durable agents patterns" (learn.microsoft.com/azure/durable-task/sdks/durable-agents-patterns, read 2026-12-05): in a deterministic workflow code controls the path and the model is a step · W1, W2.
- practitioner · Temporal-for-agents guides (dev.to, 2026) and LogAct (arXiv 2604.07988, 2026): append-only event history, decisions replay from the log · W2.
- practitioner-ish (small project) · Correctless `workflow-advance.sh`: one writer for the state file, transitions only through the advance script · W1, W3.
- better-than-training · anthropics/claude-code#45427 and hooks exit-code write-ups: exit 1 does not block; hooks can be bypassed by subagents · pitfalls.

## 5. Fog

- Which of W10's features live blueprints use (count per blueprint YAML).
- Which log facts later scripts read as input (W5 list).
- Whether `handoff-schema-invalid` (the top fleet stop, 21 of 29 right) is walk control or admission; lean-check-classes admission fork kept missing-input checks.
- macOS process start-time read for W3.

## Addendum (A's third fact read, before reading any peer map)

- Only PreToolUse exit 2 stops a tool (`hook-logger.ts` `exitBlock`). Completion judging (`skill-completion.ts`, 15 `CompletionFailureCode` values) runs PostToolUse and stops nothing directly: a `blocked` result records failure evidence, files triage problems and skips `processProgression`, so the walk silently does not move. W1/W5: today's "false stops" from completion are skipped progressions, not refusals.
- Today the posttool path auto-advances or arms the checkpoint on a passed completion (`posttool-core.ts` checked progression), besides the `advance-phase.ts` command. Two triggers exist now; W1c is today's design.
- `.hook-state.json` holds about 30 keys (`hook-state-core.ts` `HookStateData`), several with no reader (`checkpoint_outcomes`, `retired_signals`, `last_fulfilled_*`). Corrupt state silently resets to `{}`.
- Effort guard already blocks at PreToolUse Skill (`pretool-skill.ts` rules `effort-guard`, `host-version`: pin mismatch, cap below pin, model unavailable, host version below 2.1.280); transcript evidence (`effort-evidence.ts` 1,053) only defers progression. W4 covers both: the pre-dispatch block is X3's "light pre-check" in place today.
- Lease is taken only by lease-scoped Skill calls (slot skills, handoff skills, `admin-activate-workspace`) and refreshed from 9 hook entry points; Read/Grep/Glob hooks have timeout 3 s while the lease lock waits up to 5 s.
