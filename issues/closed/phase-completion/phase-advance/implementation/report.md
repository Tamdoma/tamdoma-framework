# Implementation report: phase-advance

Base: `d45be551a` (gate-repairs merged). Committed head: `f77c0af99` on branch `phase-advance`.
Mode: delegated, 8 sequential worker briefs (`implementation/brief-1.md` … `brief-8.md`); brief-8 repaired 17 selftest failures after the first full run.

## Changed files and reasons

Core progression:
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: `withProgression` (one `mutateHookStateStrict` callback), `advanceFromChecked` (expected `from`, slot-aware, fresh `phase_entered_at`), `enterBlueprintChecked`, checkpoint approve inside `withProgression`, inline gate/cohort writes, folded pending-checkpoint lines, record deletion on phase exit. Old `advancePhaseFromSnapshot`/`advancePhase` kept as thin wrappers.
- `.claude/hooks/infrastructure/hook-state.ts`: facade exports for the new functions.
- `.claude/hooks/infrastructure/phase-actor.ts`: `phaseEnteredAt` plus `blueprintBindings` on snapshot, `parseBlueprintBindings`/`parseBlueprintEntryPhases`, `resolveBlueprintEntryIndex` accessor (keeps the file-only-consumers invariant).
- `.claude/hooks/posttool/posttool-core.ts`: check-first reorder inside `withProgression` (slot plus strict `opened_at > phase_entered_at`, one INFO refusal), `repairs_with` return beside parallel, checkpoint/cohort inline, Git signals after return on validated transitions only.

Completion, bind, registry:
- `.claude/hooks/posttool/skill-completion.ts`: one ordered outcome evaluator (`failure_evidence` for killed, residue, HALT/failed, failed gate), `opened_at` on `SkillCompletionInput` and deferred entry, threaded into both `processProgression` calls.
- `.claude/hooks/infrastructure/hook-state-core.ts`: `opened_at` on `DeferredProgression`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: `BindResult` plus blueprint bind rule, admission refusal on open record, prune exemption for current phase/slot.
- `.claude/hooks/posttool/posttool-skill.ts`: consumes `BindResult` (no completion on rejected held stop, returned record on bound).
- `.claude/hooks/scripts/effort-evidence-reconcile.ts`: replays stored `opened_at`.

CLIs (new):
- `.claude/workflow/scripts/advance-phase.ts`: `--from <phase> [--manifest <path>] [--gate-handoff <path>]` with category order, manifest/gate rules, pending refusals, cohort slots, just-left no-op.
- `.claude/workflow/scripts/enter-blueprint.ts`: `<blueprint> [--bind k=v ...] [--at phase]` over the entry function.

Guard, resolver, types:
- `.claude/hooks/validation/validate-progression-tuple.ts` (new) plus `.claude/hooks/index.ts` wiring: five-field tuple guard, block-only result.
- `.claude/hooks/infrastructure/handoff-resolver.ts`: `blueprint_binding` source branch.
- `.claude/hooks/types/contracts.ts`: `'blueprint_binding'` on `ResolverSource`.

Docs:
- `.claude/workflow/templates/state-template.md`: `phase_entered_at` in runtime block (`workspace-state-template.md` untouched, direct-mode seed).
- `.claude/skills/admin-select-blueprint/SKILL.md`: step 5 runs `enter-blueprint.ts` with per-binding prompts; written-fields recipe restored.
- `.claude/workflow/orchestrator/parallel.md`, `orchestrator.md`, `orchestrator/invoke-contract.md`: close command, never edit the counter. `state-and-modes.md`: one stale auto-advance claim fixed (found by content grep).

Tests:
- New: `dispatch-outcome.test.ts` (17), `posttool-progression.test.ts` (9), `phase-advance-replays.test.ts` (35, 220 expects).
- Updated fixtures/literals: `hook-state.test.ts` (11 fixtures plus dispatch seed), `resolve-gate.test.ts`, `phase-actor.test.ts`, `verification-gates.test.ts`, `effort-evidence.test.ts`, `effort-failures.test.ts`.
- New fixture: `fixtures/window-caller-identity/main-edit.json` (capture run; no drift, nothing replaced).
- `.claude/hooks/checksums.json`: surgical update for the 18 touched/new hook `.ts` entries only (B completed worker 7's partial update, worker 8 re-hashed its files).

## Commands run with pasted results and artifact paths

- Section 7 after every unit (`AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254`): `bun run hooks:parity` → 17 pass / 0 fail; `bun run contracts:verify` → `contracts: ok` (pre-existing malformed `outputs_written` warnings on `test-audit-backlink-portfolio` subroutines only).
- `bun run hooks:typecheck` → clean (exit 0).
- `bun run hooks:verify` → exit 0: `Ran 1840 tests across 119 files`, 0 fail, plus parity, library, mojibake, and image-prop scans pass. First run showed 17 failures (all stale fixtures/literals from this rework); brief-8 repaired them and the rerun is green. B confirmed with its own rerun.
- Targeted: `bun test --isolate` on hook-state (44/0), resolve-gate (4/0), verification-gates (36/0), phase-actor (34/0), extension-selection-flow (5/0), dispatch-outcome (17/0), posttool-progression (9/9, 6 red pre-change), phase-advance-replays (35/0).
- Capture: `claude --version` → 2.1.280; auth probe `claude -p` succeeded; forked handoff Skill captured pretool/posttool plus worker pretool-write (matches `main-print.json` 11 keys and `worker-print.json` 13 keys); main-session Edit captured pretool-write identical to `main-print.json` (Edit input carries `old_string`/`new_string`/`replace_all`). Worker logs under worktree `.temp/` (gitignored): `brief-3/`, `posttool-progression-*.txt`, `probe-cli/`, `section7.log`, `hooks-verify.log`.
- CLI probes (temp repos): manifest close refused-then-advanced `build -> verify`; gate close refused stale handoff and non-empty envelope, advanced `verify -> review`; just-left no-op exit 0; wrong phase exit 1 naming current; checkpoint wins; plain phase prints "this phase advances from its completion"; missing time stops naming state file and script; dual-flag requires both artifacts; unfinished record and `pending_halt` refuse; cohort records then advances; entry writes index plus fresh time with bindings.
- Guard probes (live `index.ts`): tuple-only Write/Edit refused exit 2 naming both scripts; `workflow_state`-only and new-file writes allowed exit 0.

## Known limitations

- Bash writes to state.md bypass the tuple guard by design.
- A per-item phase declared single-dispatch still advances on its first completion; R4 proves late completions cannot move later phases. Fixing satellite declarations belongs to satellite-network-simplify.
- The close trusts the manifest, handoff files, and repairs envelope bytes given.
- Repairs-file lookup covers the gate-repairs directory rules; a gate writing `repairs.json` elsewhere will not be found.
- Refusal INFO omits null time fields (emit drops null kv values); phases always named.
- Rejected blueprint binds leave the held stop pending (never drained, preserving evidence).
- Blueprint records exempt from prune when the current phase is indeterminable; TTL cleanup waits for resolvable state.
- `emit()` Git-signal assertions use records/exit codes/cohort/gate state (spawned hooks without `config.md` drain signals).

## Unverified criteria

None. All 16 acceptance criteria are covered: 1-13 and 15 by unit probes plus replays, 14 by the 35 replay tests over the real entry points on temp repos with the capture run, 16 by the green `hooks:typecheck` and `hooks:verify`.

## Repair round 1 (check.fix)

Before: `f77c0af99`. After: `3706e8cd2`.

- Review-A F1: `checkedProgression` returns for `parallelizable`/`repairs_with` before the cohort-tracker write, so only hook-advancing members record via the hook and a CLI-close member's `advance-phase` close is its record. Mixed-cohort replay proves both completion orders (fail-first against the old order confirmed both the bypass and deadlock shapes). Ordinary and all-parallelizable cohorts unchanged.
- Review-B F1/F2/N1/N2: added dual-flag gate pair, pending-gate close refusal, R4 single-dispatch choreography, and TTL-old success replays (43 replays total, all through real entry points).
- Nits: bare `--at` exits 2; `parallel-worker-done` names the close command; single `advanceFromChecked` call with early missing-time guard (`missingEntryTimeStop` exported); comment on pre-leaf deferred entries lacking `opened_at`; `_schema_version`/`_created_with` restored in entry fields. Dead `advancePhase` wrappers kept per A-N2.
- Verification: `bun run hooks:verify` exit 0 (1848 tests / 0 fail), `hooks:parity` 17/17, `contracts:verify` ok; checksums surgically updated for the 5 touched hook entries. Worker log: worktree `.temp/hooks-verify-repair1.log`.
