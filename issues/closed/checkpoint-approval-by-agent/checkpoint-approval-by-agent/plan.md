# Plan: checkpoint-approval-by-agent

Synthesis from `brief.md` + `design.md` (locked). Design wins over brief where they differ (none found — brief's done-criteria are the door's reading of the lock).

## Decisions

- **D1 — Stamp shape.** `CheckpointGateState` gains `prompt_stamp?: { key: string; at: number; text: string }`. `key` = `prompt:<session_id|"none">:<stamp epoch_ms>` (a stamp-scoped key, not a host prompt_id — no HookStateData field, per the leaf-review correction). `text` is the verbatim operator prompt.
- **D2 — Stamp write.** New non-exiting step in `dispatchPrompt`, placed immediately after `handleTaskNotification` and before `handleCompactBoundary`: one `mutateHookStateStrict` that writes `prompt_stamp` only when the live gate re-checks `status === 'awaiting_user'` inside the lock, and the prompt does not contain `<task-notification` (the fixture signal; `batchCompletionLine` already classifies notification bodies, the tag is the unconditional marker). No gate awaiting / a notification → no state write at all.
- **D3 — Resolver call contract.** `resolveCheckpointGate({ action, phase?, owner? })`: `approve` requires `phase` + `owner` (missing → `invalid-gate`); `skip` keeps its own target derivation, names neither; `stop` accepts optional `owner` (satellite reject) and stays on the mutate path. `actionMap` shrinks to `{ 'stop': 'stopped' }`; `review`/`changes` and the statuses `reviewing`/`changes_requested` are deleted (C7).
- **D4 — Guards in `resolveGateTransition` (state-only reads, before the advance):** (a) approve-with-phase ≠ `liveGate.phase` → `invalid-gate`; (b) `liveGate.approval_skill` set and `owner !== approval_skill` → `invalid-gate` naming the owning skill; (c) the gate's `prompt_stamp` is copied into the outcome record only inside the one mutation that resolves — a refusal leaves it unused (dies with the gate, per design).
- **D5 — Deliverable check placement.** `deliverableRefusal` + `formatDeliverableRefusal` move from `userprompt-controls.ts` into `hook-state-checkpoint.ts`; `approveCheckpoint` calls it on the persisted gate, `skipCheckpoint` on `gate ?? unrunCheckpointSkipTarget()`, both BEFORE `resolveGateTransition` and outside the state lock (`recordDeliverableOutcome` is non-reentrant — the final-shape correction). `deliverable-verification` is lazy-`require`d inside the function: it imports `log-facts` → `hook-state` → `hook-state-checkpoint`, so a top-level import is a cycle (the "open for the plan" question, resolved). `handleCheckpointOverride` drops its own `approval_skill`/deliverable copies; SKIP refusal lines now surface from the resolver.
- **D6 — Outcome record.** `CheckpointOutcome` gains `prompt_stamp` (same triple, copied from the gate) and `origin: string` — `approve-checkpoint` for the script, `user-command` for SKIP, the owner skill name for the satellites (existing `'user-command'` literal widened to string).
- **D7 — Approve script.** `.claude/workflow/scripts/approve-checkpoint.ts --phase <phase>`: usage exit 2 on other args. Prechecks the live gate (exists, `--phase` == gate.phase, `prompt_stamp` present, no `approval_skill`), then calls `resolveCheckpointGate({ action: 'approve', phase, owner: 'approve-checkpoint' })`. Every refusal prints one stderr line naming the reason, exit 1, gate untouched. On `resolved` it prints the approval line plus the grouped held list via `renderHeldPrint(readLiveHeldFiles().entries)` — same as the hook printed.
- **D8 — Forked-caller refusal.** `pretool-bash-lease.ts` refuses `agentId` calls whose command matches `approve-checkpoint\.ts` (same mechanism as `select-mockup.ts`); the refusal names the reason. The criterion-3 "forked caller" case is enforced here — a forked model can never reach the script.
- **D9 — Satellites.** `admin-satellite-approve/scripts/resolve-gate.ts`: `resolveCheckpointGate({ action: 'approve', phase: 'network-human-gate', owner: 'admin-satellite-approve' })`, result checked `=== 'resolved'` before `writeNetworkState`. `admin-satellite-reject`: approve branch passes `phase: 'network-human-gate', owner: 'admin-satellite-reject'`; both stop branches pass `owner: 'admin-satellite-reject'`; any non-`resolved` result throws before network state is written.
- **D10 — Deletions.** `checkpointDecision`, `handleCheckpoint`, the A/B/C/D regexes and their messages, `review`/`changes` in `actionMap`, `['awaiting_user','reviewing','changes_requested']` actionable list — all removed from `userprompt-controls.ts`; the `// awaiting_user | ...` comments in `hook-state-checkpoint.ts`, `hook-state.ts` updated.
- **D11 — Replay driver step.** Wherever a test drives an approval by feeding `APPROVE` to PROMPT_HOOK (`phase-advance-replays.test.ts` ×3, `session-lease-replay.test.ts` ×1), the driver keeps the prompt (now a stamp) and adds `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>`; same end state, recording unpatched (C6).
- **D12 — Payload fixtures.** `.claude/hooks/tests/fixtures/checkpoint-approval/operator-prompt.json` and `task-notification.json`, sourced from the real captured payload in `fixtures/outcome-spine/stage-7/parent-transcript.jsonl` (a genuine recorded `<task-notification>` prompt — real, not hand-made). Design asks for a live stdin dump from the implementer's own session; the pi harness cannot emit a Claude-Code hook payload, so the transcript-derived real payload stands in — the implementer re-attempts the live dump and swaps the fixture if obtained.
- **D13 — Delete-status sweep confirmed.** Only owned files read `reviewing`/`changes_requested`: `run-satellite-live-replay.ts` (`PENDING_GATE_STATUSES` → `['awaiting_user']`), `state-template.md`, `intent-approve.test.ts` (seeds `reviewing`), `hook-state.ts`/`hook-state-checkpoint.ts` comments. `advance-phase.ts` and `gates.ts` read no gate status. Open question closed.

## Read-first paths

- `.claude/hooks/userprompt/userprompt-controls.ts` (dispatch order, `batchCompletionLine`, `deliverableRefusal` to move)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`resolveGateTransition`, `resolveCheckpointGate`, `approveCheckpoint`, `skipCheckpoint`, `actionMap`, `unrunCheckpointSkipTarget`, `armManualCheckpointGate`)
- `.claude/hooks/infrastructure/hook-state-core.ts` (`CheckpointGateState`, `CheckpointOutcome`)
- `.claude/hooks/infrastructure/deliverable-verification.ts` (`recordDeliverableOutcome`, `openDeliverableProblems`, `runDeliverableVerification` — lazy-required)
- `.claude/hooks/pretool/pretool-bash-lease.ts` (forked-caller refusal pattern)
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` (block message → script pointer)
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`, `admin-satellite-reject/scripts/resolve-gate.ts`
- `.claude/workflow/scripts/run-satellite-live-replay.ts` (`PENDING_GATE_STATUSES`)
- Tests: `checkpoint-skip.test.ts`, `checkpoint-approval-skill.test.ts`, `userprompt-deliverable-gate.test.ts` (harness + deliverable-failure seeding), `phase-advance-replays.test.ts`, `session-lease-replay.test.ts`, `hook-state.test.ts`, `manual-phase-close.test.ts`, `resolve-gate.test.ts`, `intent-approve.test.ts`, `blueprint-checkpoint.test.ts`, `pretool-bash-lease.test.ts`, `promotion-recheck.test.ts`, `manual-gate-entry.test.ts`, `phase-advance-decisions.test.ts`, `progression-field-write.test.ts`, `step-commit-baseline.test.ts`, `step-commit-retry-ownership.test.ts`, `validate-photo-intake.test.ts`
- `learnings/LESSONS.md` — 2026-09-12: hooks never run with cwd at the live worktree (temp project roots only)

## Interface

- `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>` — exit 0 on approval (stdout: approval line + grouped held list), exit 1 with one refusal line on stderr, exit 2 usage.
- `resolveCheckpointGate({ action: 'approve', phase: string, owner: string })` / `{ action: 'skip' }` / `{ action: 'stop', owner? }` → `CheckpointResolutionResult`.
- `CheckpointGateState.prompt_stamp?: { key: string; at: number; text: string }`; `CheckpointOutcome.prompt_stamp`, `origin: string`.

## Units and waves

Every unit uses the shared temp-project-root test harness (read-only fixture, not a shared live resource — no wave constraint from it).

| Wave | Unit | Owns | Prerequisites |
|------|------|------|---------------|
| 1 | U1 core + script + resolver tests | `hook-state-core.ts`, `hook-state-checkpoint.ts`, `hook-state.ts`, `userprompt-controls.ts`, `pretool-bash-lease.ts`, `enforcement/rules/checkpoint-gate.ts`, new `scripts/approve-checkpoint.ts`, new `tests/checkpoint-approval-by-agent.test.ts`, new `tests/fixtures/checkpoint-approval/`, `hook-state.test.ts`, `manual-phase-close.test.ts`, `manual-gate-entry.test.ts`, `phase-advance-decisions.test.ts`, `progression-field-write.test.ts`, `step-commit-baseline.test.ts`, `step-commit-retry-ownership.test.ts`, `validate-photo-intake.test.ts` | — |
| 1 | U3 prose | `orchestrator/interaction-checkpoints.md`, `docs/phase-lifecycle.md`, `schemas/blueprint.schema.yaml`, `templates/state-template.md`, `skills/admin-satellite-approve/SKILL.md` | — |
| 2 | U2 satellites | `admin-satellite-approve/scripts/resolve-gate.ts`, `admin-satellite-reject/scripts/resolve-gate.ts`, `run-satellite-live-replay.ts`, `resolve-gate.test.ts`, `intent-approve.test.ts`, `blueprint-checkpoint.test.ts` | U1 (call contract) |
| 2 | U4a replay tests | `phase-advance-replays.test.ts`, `session-lease-replay.test.ts`, `promotion-recheck.test.ts` | U1 (script exists) |
| 2 | U4b prompt-hook tests | `checkpoint-skip.test.ts`, `checkpoint-approval-skill.test.ts`, `userprompt-deliverable-gate.test.ts`, `userprompt-controls.test.ts`, `pretool-bash-lease.test.ts` | U1 (stamp + script exist) |

Not serial-solo (W1 holds 2 units, W2 holds 3). Docs affected — human/agent: `interaction-checkpoints.md`, `phase-lifecycle.md`, `blueprint.schema.yaml`, `state-template.md`, `admin-satellite-approve/SKILL.md`, `checkpoint-gate.ts` block message, `hook-state.ts`/`hook-state-checkpoint.ts` comments. No other doc touched.

## Done-criteria → observation

### C1 — approve words no longer resolve; a stamp lands (bug fix, red on main)

- Boundary: `userprompt-controls.ts` `dispatchPrompt` → gate state.
- Before (main): `A`/`APPROVE` resolves the gate, advances state.md. After: status `awaiting_user`, state.md bytes unchanged, `gate.prompt_stamp` = {key, at, text}.
- Product failure caught: a stray "approve" clearing an unrelated checkpoint (#796).
- Proof: `bun test ./.claude/hooks/tests/checkpoint-approval-by-agent.test.ts` cases `stamps…` (parametrized over `approve`, `A`, `APPROVED`, `B`, `C`, `D`); asserts status + state.md unchanged and stamp fields. Red on main: no `prompt_stamp` exists (and the gate resolves on `approve`/`A` — double violation). Size: seconds. Rerun trigger: any change to `dispatchPrompt`, gate types.

### C2 — script approves a stamped open gate

- Boundary: `approve-checkpoint.ts` → `resolveCheckpointGate` → state.md + outcomes.
- After: `phase`/`current_phase_index`/`phase_entered_at` advance once, gate deleted, `checkpoint_outcomes[<bp>:<idx>:<phase>:<entered_at>]` holds `prompt_stamp.key`+`text`, `origin: 'approve-checkpoint'`; stdout holds the grouped held lines.
- Failure caught: approval not recorded / not auditable.
- Proof: same test file, `script approves…` cases incl. a non-ceremonial stamp text ("looks good, ship it"). Red on main: script absent → spawn fails. Size: seconds. Rerun: resolver/script changes.

### C3 — five refusal lines, gate stays open

- Boundary: script exit codes + stderr; forked caller via `pretool-bash-lease.ts`.
- Cases: (a) `--phase` ≠ open gate phase; (b) gate with no `prompt_stamp`; (c) `approval_skill` gate — line names the owner skill; (d) open deliverable failure (seeded `recordDeliverableOutcome`); (e) pretool-bash-lease payload with `agent_id` + `approve-checkpoint.ts` command → `bash-lease` block. Each asserts gate still `awaiting_user`.
- Red on main: script absent; lease regex absent. Size: seconds.

### C4 — notifications write nothing; control prompts still run

- Boundary: dispatch order — notification before stamp; compact/RESUME/SKIP/override/drain paths.
- Cases: `<task-notification>` fixture payload while gate awaits → no `prompt_stamp`, earlier stamp untouched; `RESUME` on stopped gate; `CHECKPOINT OVERRIDE: SKIP` still resolves; `PARALLEL OVERRIDE` sets override; compact-class prompt warns; pending notice drains.
- Red on main: `prompt_stamp` absent (notification case fails asserting no-stamp? — on main there is no stamp mechanism so "no stamp" passes; the meaningful red is the paired earlier-stamp assert which fails. Recorded as partial-red: assertion for stamp preservation can't run on main → shown red via missing `prompt_stamp` on the stamp-first case.)

### C5 — SKIP / RESUME / satellite paths preserved

- Existing suites updated in-place: `checkpoint-skip.test.ts` (SKIP refusals: approval_skill, approval_required, deliverable failure, `origin: user-command`), `manual-phase-close.test.ts` (RESUME reopens), `resolve-gate.test.ts` + `intent-approve.test.ts` (satellite approve `origin` = owner skill; reject 0.3.0 approve / renderer stop; refused resolve writes no network state).
- Commands: `bun test ./.claude/hooks/tests/checkpoint-skip.test.ts ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/resolve-gate.test.ts ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts`. Size: minutes.

### C6 — replay driver parity

- `phase-advance-replays.test.ts` gate pair + race + `session-lease-replay.test.ts:900` drive prompt-then-script; same end state asserted (phase advanced, gate gone).
- Commands: `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/session-lease-replay.test.ts`. Size: minutes.

### C7 — no ceremonial prose or deleted statuses remain (model-choice reading)

- The prose's meaning is judged by the reviewing seat — no keyword check proves it (model-choice per standing-design). The run the leaf makes anyway: `grep -rnE "(APPROVE|A/B/C/D|reviewing|changes_requested)" .claude/ --include='*.md' --include='*.yaml' --include='*.ts'` filtered to owned docs reads clean of fixed-word/menu/deleted-status lines; plan records the paths the reviewer reads: the five owned prose files + `checkpoint-gate.ts` + `hook-state.ts` comments. Unproven: semantic correctness of new wording.
- Size: seconds.

## Condition checks (decisions vs criterion conditions)

| Condition | Decision | Case / traced reason | Red evidence |
|-----------|----------|----------------------|--------------|
| Gate + state.md unchanged on approve words (C1) | D2 stamp writes no status | C1 test asserts status `awaiting_user` and state.md bytes equal across all 6 prompts | On main `approve`/`A` resolves the gate — the bug itself is the violation; test fails asserting `awaiting_user` |
| Stamp written only while awaiting (C1/C4) | D2 in-lock re-check | Case: prompt with gate absent → no `prompt_stamp`, no state write; notification payload → no stamp | On main no `prompt_stamp` field exists |
| Stamp cannot outlive its gate / single use (design) | D1 lives on gate, deleted on resolve | Traced: gate is deleted on resolve and re-created per phase entry — after-gate-opened and single-use hold by construction; no separate test needed | construction |
| Refusals never consume the stamp (C3) | D4(c) copy inside resolving mutation | C3 cases assert gate (incl. stamp where seeded) unchanged after each refusal | script absent on main |
| Approve always names its phase (design) | D3/D4(a) | C3(a): `--phase other` on open gate → refusal, gate open | script absent on main |
| `approval_skill` only via owner (C3) | D4(b) | C3(c): script on approval_skill gate refused naming owner; satellite call with owner resolves (C5) | script absent on main |
| Deliverable check before transition, non-reentrant (design) | D5 outside lock, pre-transition | C3(d): seeded failure refuses; C5: SKIP refuses on same failure | script absent on main |
| Task notification never stamps (C4) | D2 tag check | C4 notification case | partial red (no stamp mechanism on main) |
| `origin` truthful per caller (design/C2/C5) | D6 | C2 asserts `approve-checkpoint`; C5 asserts `user-command` (skip) and `admin-satellite-approve`/`admin-satellite-reject` (satellites) | field widened on leaf |
| Replay parity (C6) | D11 | updated replay tests assert identical end state | script absent on main |

## Planned-test red evidence (run on main before product code)

`bun test ./.claude/hooks/tests/checkpoint-approval-by-agent.test.ts` — kept log `implementation/check-checkpoint-approval-by-agent-red2-1795360373611-4114915.log` (`check checkpoint-approval-by-agent-red2: 1`): **1 pass, 16 fail**, each new behavior red as intended:

- C1 (all six prompts `approve`/`A`/`APPROVED`/`B`/`C`/`D`): fails asserting `status === 'awaiting_user'` — on main the word match resolves or moves the gate (the bug itself).
- `an ordinary prompt stamps too`: `prompt_stamp` undefined on main.
- `a prompt with no gate awaiting writes no state`: on main the approve path mutates hook state via the resolve call; post-change nothing writes. **Watch item**: if a non-stamp handler still writes `.hook-state.json`, this stays red after the leaf — the implementer verifies which write survives.
- C2 approve case: `spawnSync bun approve-checkpoint.ts` fails (script absent).
- C3 five refusals: script absent; forked case has no lease block for the script.
- C4 notification/stamp-preservation and SKIP-resolve cases: blocked at the stamp prerequisite (`prompt_stamp` absent).
- `RESUME on a stopped gate still clears it`: passes on main — preserved behavior, not a new test of new code.

## Missing machinery check

Every proof command is `bun test` on files under `.claude/hooks/tests/` or `.claude/skills/*/test/` — the runner exists; new files may be added in the test commit. The script invocation inside tests is a direct product invocation. No new proof machinery required.

## Missing credentials

`akrogon status checkpoint-approval-by-agent` lists no `Missing:` env names; `env_names: []`. None needed — no paid or live stage.

## Implementation notes (2026-11-22)

- C7's prose-no-fixed-word outcome is a model-choice reading under standing-design: the wording's meaning is judged by the reviewing seat, not a keyword check; the leaf records the grep run and the paths to read, no expected text asserted. Recorded at planning, restated here.
- Script prechecks order (refines D7): gate exists → `--phase` == gate.phase → `prompt_stamp` present → no `approval_skill` → `status === 'awaiting_user'`; each refusal exits 1 with one line, resolver guards stay as backstop.
- `prompt_stamp.key` format `prompt:<session_id|"none">:<stamp epoch ms>` is the smallest unique stamp identity; no host prompt_id exists in the payload.
- Refusal for any action outside `approve`/`skip`/`stop` is `invalid-gate` naming the action (replaces the removed `review`/`changes` map entries; unknown actions previously kept the gate status silently).

## Implementation notes (2026-11-22, check.fix round 1)

- F2 correction (settles the handed plan correction, within the locked guard): `resolveCheckpointGate`/`CheckpointApproval` gains `actor?: string`. `owner` stays the authorized skill name checked against `liveGate.approval_skill`; `actor` is the provenance recorded as `CheckpointOutcome.origin` (default `owner`). `admin-satellite-reject`'s legacy approve branch — the owner skill's documented reject-of-some path, which the design names as passing "the owner" — calls `{ action: 'approve', phase: 'network-human-gate', owner: 'admin-satellite-approve', actor: 'admin-satellite-reject' }`: the gate authorizes through the skill that owns it while the outcome truthfully names the rejecting script. Every other caller passes no `actor`, so `origin` stays `owner`. Executable check: the new `resolve-gate.test.ts` case asserts `checkpoint_outcomes[*].origin === 'admin-satellite-reject'` on the armed legacy approve, plus `origin === 'admin-satellite-approve'` on the owning skill's approve.
- F6 (handed missing cases): C3's wrong-phase refusal asserts its reason and single line; C4 gains compact-class and `PARALLEL OVERRIDE` prompts with a gate awaiting; C5 gains `checkpoint_outcomes` owner provenance, an unchanged-ledger-on-refusal case, and real phase/owner data (`approval_skill`, `phase_entered_at`) on the legacy reject fixture's armed gate.

- 2026-11-22, F1: Bind the stamp write and approval to the same gate entry under the state lock, as required by the design’s single-use stamp and current-gate clauses.
- 2026-11-22, F4: Update the linked `invoke-contract.md` checkpoint instructions as required by the brief’s removal of every prose line describing the fixed-word match.
- 2026-11-22, F3: Validate and stage legacy site halts before resolving the gate. Commit the staged ledger after the locked checks and before advancement, per C5’s preserved partial-reject behavior and no-write-on-refusal rule.
- 2026-11-22, F8: Check the stopped state in the shared locked transition before any approval, preserving C5’s RESUME behavior.
- 2026-11-22, F9: Compare the target satellite network with the active checkpoint’s network binding under the transition lock before committing the staged ledger or advancing, per C5 and the satellite blueprint’s declared network binding.

## Notes for review

- Fixture substitution (D12) is a design-instruction softening: transcript-derived real payload now; live stdin dump re-attempted by the implementer.
- `hook-state.ts` gains the doc-comment status update (owned file, one line).
- `unrunCheckpointSkipTarget` stays exported — `skipCheckpoint`'s deliverable check consumes it.
