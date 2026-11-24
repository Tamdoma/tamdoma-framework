# Merged notes, hook-guards map and forks, 2026-11-22

Sources: map-A.md, map-B.md, map-C.md. Tags name the seats that wrote the line. A's checks after the merge are marked (A check).

## Baseline (A,B,C)

- #830 fixed on main by 053cbb7f3a (`step-commit.ts` `renderHeldPrint`); #831 fixed on main by bfa99cc5bd (`verification-gates.ts` `gateInputs` drops directory inputs). Neither commit is an ancestor of Buffalo's 1533d719d7; both seeds are release lag (A,B,C).
- #830 replay on Buffalo's saved UserPromptSubmit output: 191 held lines in 4 (reason, step, skill) groups render as 4 group lines plus the reader line (A counted groups, B ran it: 5 lines, 534 bytes, C same file family).
- #831 replay named, not yet run: bind the 19 `dev-build-astro/verification-gates.json` gates, record passed runs, write under `website/src/data`, all stay current; a `dist/` change stales them (B,C). Uncovered and outside #831: directory-only gates (`motion-coverage`, `composition-coverage`) now bind only script and config (B,C), owned by truthful-gates or `one-gate-path` (B).
- #796 unchanged (A,B,C). #822 unchanged in the TaskStop path (A,B,C).

## Facts that decide picks

- Host contract (B,C, `code.claude.com/docs/en/hooks.md`, read 2026-11-22): `effort.level` is the effort when the hook runs; PostToolUse runs in the caller, so on TaskStop it is the caller's. The TaskStop payload names the target only by `task_id`. Buffalo: 542 SubagentStop records carry the fork's own level (C); 172/172 fork entries at `medium` with `hook_effort_level: high` on record 8e7cf6e0 (A,B,C).
- Buffalo `effort-evidence.jsonl`, 565 records: zero true mismatches (A). The one `model-mismatch` (B, C call it real) is a `<synthetic>` entry on 2026-11-19, the #688 class fixed by 38d6fe1131 (A check: `observed.models` = `["<synthetic>","claude-sonnet-5-5"]`).
- `skill-completion.ts` `effortEligible` is false for a `mismatch`, so a mismatched dispatch's own completion is never evaluated and its phase cannot close (A check). The cross-spawn block is a separate branch in `verification-gate-failure.ts` (`effort-failure`). `setEffortFailure` also writes an `effort-veto` hard-break triage problem (A check, `hook-state-tracking.ts`); whether that problem blocks other spawns is not traced.
- The effort-failure block has refused valid work four times: #104, #324, #688, #822 (B; A check: closed leaves `inline-effort-block`, `effort-failure-reruns`, `synthetic-turn-evidence` exist).
- `reviewing` and `changes_requested` have no reader that differs from `awaiting_user` (A low, B, C). `stopped` has live readers and a satellite writer (`admin-satellite-reject/scripts/resolve-gate.ts`) (B,C).
- `approval_skill` refusal lives only in the hook; `resolveCheckpointGate` has none, so any importer resolves any gate (B). `admin-satellite-approve` already resolves its gate by script (A,B,C).
- No last-prompt stamp exists (A,B,C). `UserPromptSubmit` also fires for task notifications, scheduled tasks and other-session messages; only task notifications are distinguishable (B,C).

## Forks

### K1 · #796 approval record and its guards

- (A,B,C) The orchestrator agent, having recognized the operator approved, runs one script naming the gate (`approve-checkpoint.ts --phase <id>`), calling the existing `resolveCheckpointGate`. Removes the word match and menu.
- (C) A skill wrapping the script. Cost: a dispatch per checkpoint. Not picked by anyone.
- Guards, one right answer each: phase equals the open gate (A,B,C); deliverable check moves out of the hook (A,B,C), into the resolver so every caller gets it (B); `approval_skill` refusal moves into the resolver, the owning skill passing its own name (B), or into the script (A,C); an operator prompt (not a task notification) arrived after the gate opened (A,B,C), single use (B,C); caller is the main session via `pretool-bash-lease.ts` (B,C); the record keeps the operator's words (A, C as non-blank `--reason`) and the consumed prompt id with a truthful `origin` (B).
- Pitfall (B P9): moving the `approval_skill` check into the resolver refuses `admin-satellite-reject`'s 0.3.0 approve path unless it passes the owner name.

### K2 · #796 what else leaves the hook

- (A,C) Approve only. `CHECKPOINT OVERRIDE: SKIP` and `RESUME` stay literal hook commands: outside the lock, deliberate own-line commands, and `blueprint-call.md` plus `manual-phase-close.test.ts` depend on them.
- (B) All resolution moves to the script (`--outcome approved|skipped|resumed`); the hook only stamps prompts. Removes `handleCheckpointOverride` and `handleResume`. Cost: rewrite of `blueprint-call.md` and its literal-text test.
- B/C/D words: delete the `review` and `changes` actions with their two states (A,B,C); keep `stopped` and its satellite writer, delete only the `D` match (B,C); A proposed a `--stop` script action, which nobody else needs.

### K3 · #822 the TaskStop input

- (A,B,C) TaskStop passes no hook effort level; the fork transcript is the only evidence.
- (B) Also delete it from SubagentStop and every other caller, with `hookOk` and the `hook-effort-mismatch` reason. Against: SubagentStop's field is the fork's own (C's 542 records), so it is valid evidence.

### K4 · #822 what a mismatch stops

- (A map, C) Keep the block on every later pinned spawn: the post-dispatch check catches a host that ignores pins.
- (B) A mismatch holds only its own dispatch, as `unverified` already does; the phase still cannot close (A check confirms `effortEligible`). Removes the class behind four misfires. Cost: a real host downgrade keeps spending on later dispatches until each fails its own phase; the launch guard `pretool-skill.ts` `evaluateDispatch` stays the stop before spend.

### K5 · #822 clearing a false record

- (B,C) Reconcile also targets open `effort_failures` and rebuilds from the transcript without the hook level; a verified rebuild clears the failure.
- (A) No extension: with the false input gone the source of false records is removed; Buffalo's existing record is out of scope (6a).

### K6 · other hooks under 4a

- (A,B,C) Record only. The caller-unbound write window would not have stopped #808 (Bash) and collides with open `record-amend-skill`. Also recorded only: `pretool-grep.ts` unregistered (B,C), `handleCompactBoundary` keyword (C).

### K7 · closing #830 and #831

- (A) The door runs both replays during charting, records them, and closes both naming 053cbb7f3a and bfa99cc5bd. No leaf.
- (B,C) A small leaf commits both replays as real-size fixtures; P8 says fixes repeated their fault when proof was hand-made.

## Open questions

- B Q1: "across the framework" covers only menus the word match serves; `parallel.md` and compliance menus and the `CONFIRM` prose stay (B's reading).
- B Q2: the #822 fixture is a script projection of the fork transcript holding only classifier fields, with its capture command, so no client page text is committed (B).
- B: a real `UserPromptSubmit` payload fixture is needed for the stamp; none is committed.

## Leaf split

- L1 checkpoint approval by script (#796) (A,B,C). L2 effort evidence from the transcript (#822) (A,B,C). L3 replay fixtures for #830/#831 (B,C) or none (A). No dependencies; no wait on other charts (A,B,C).
