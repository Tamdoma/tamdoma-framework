# Design: phase-advance

## Binding decisions, verbatim

### Chart decision (phase-completion, fork completion-correlation)
Taken: Operator 2026-09-26: "24a". A completion advances only its own dispatched phase, checked before any side effect, and only when that phase is current and was entered before the dispatch opened (`phase_entered_at` against `opened_at`). Per-item phases declare `parallelizable` and close through one `advance-phase --from <phase>` command that checks the manifest's units. Execution phases close on generation, gate phases on their verdict, checkpoints on operator approval. The orchestrator stops hand-editing the counter. Reason: removes the stale, duplicate, out-of-order and restart classes with no new identity fields (A, F, B rebuttal D1-D3). Foreclosed: run and attempt ids on every dispatch record (24b), and the CAS-only patch.

### Chart decision (phase-completion, fork leaf-shape)
Operator 2026-09-26: "All a, lets go".
- Q27 A: Fable's smaller design plus B1-B5, phase_entered_at kept. advance-phase checks signals hook state holds plus the passed manifest or gate handoff bound to the current phase. No CLI session identity, takeover is a release command. No lease_scoped field. No SubagentStart hook.
- Q30 A: no live verification scripts. Proof is hook replays of recorded current-host payloads through the real entry points.
Reason: the smaller shape removes the causes of the gaps instead of guarding each one.

### Batch-and-bash-lane decision carried
Q18 "18a" forecloses a second terminal-state engine: dispatch outcome reuses `completeDispatch` (`.claude/hooks/posttool/skill-completion.ts:77-131`).

### Chart decision (satellite-update-loop, fork update-loop)
- Q40 A (operator 2026-09-26 "40a"): re-run satellite-network-v2 on the live network. The run derives the affected sites from ideas applied this cycle and only those are planned, written, built, reviewed and deployed. Peers are read-only comparison inputs. Handed-off sites are excluded before plan. Legacy 0.3.0 networks stay on their old path.
- Q41 A (operator "41a"): `--apply` applies every valid idea automatically, keyed by suggestion-run identity plus idea ID and bound to the source page hash. A dilutor idea resolves its source pages from current content and the judgment worker picks one pool replacement, or the idea is rejected. The operator reviews the finished pages at the gate.
- Q42 A (operator "42a"): every cycle passes `/admin-satellite-approve`, bound to that build's hashes. A changed candidate voids the approval.
- Q43 A (operator "43a"): every released renderer version ships frozen in the framework with its whole output-producing closure (templates, parser, token and image generators, assets). Rebuilds select by recorded version. Per-version fixture expectations are retained, and a test proves current-code changes leave an old pin's bytes unchanged. No checkout.
- Q44 A (operator "44a"): one scripted discard command restores the site's artifacts to the last deployed revision, reconciles only that site's ledger entry and voids candidate gate evidence. A failure after possible activation is left pending reconciliation, and retry checks the real deployment first.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

### Excluded here
- One live session per checkout: session-lease. session-lease wraps `withProgression` in its lease-owned section (Lock order).
- Per-fork scratch: dispatch-scratch.
- (F) No directory scan of handoffs, no log reparsing in the CLI, no field on effort evidence records, no CLI session identity, no environment variable dependency.
- No run id, attempt id or unit list on `SkillDispatch` (foreclosed 24b).
- (B) This leaf does not make undeclared multiplicity safe. A per-item phase declared single-dispatch still advances on its first completion. R4 shows that and proves late completions cannot move later phases. Correcting the satellite declarations belongs to satellite-network-simplify (blueprint-route).
- Bash writes to state.md are not covered by the criterion 11 guard.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. No auth, secrets or user-visible flow. (F) Proof is replays of recorded host payloads through the real hook entry points and the two CLIs on temp repos (Q30). The negative cases are R1, R2, R3's late stop, R4's declared case, the restart cases, the close refusals, the registry cases, the races and the refused tuple edits.

## Recorded payloads (Q30)
- Uses `.claude/hooks/tests/fixtures/subagent-stop-completion/` (run-a, run-a2, run-b, run-d: Skill PreToolUse and PostToolUse, SubagentStop, PostToolUseFailure, TaskStop) and `.claude/hooks/tests/fixtures/window-caller-identity/main-interactive.json` (main-session Write) for the tuple guard. They were recorded 2026-09-19.
- Before relying on them, one interactive session on the installed Claude Code with `TAMDOMA_CAPTURE_HOOK_STDIN=1` (`captureHookStdin`, `.claude/hooks/posttool/dispatch-costs.ts:15-27`, writes `.temp/hook-capture/`) runs one forked handoff Skill and one main-session Edit of state.md. The implementation report records the Claude Code version and whether each fixture's field set matches the capture. A fixture whose fields differ is replaced by the capture. The captured Edit is added as `window-caller-identity/main-edit.json`.

## Lock order (both, copied byte-identical from session-lease design)
```
lease lock (rootSpecPath('orchestrator', 'session-lease.json') + '.lock')
  -> hook-state lock (acquireLock, hook-state-core.ts:240)
No code path takes the lease lock while holding the hook-state lock.
```

## Leaf architecture
- Owned:
  - (F) `advancePhaseFromSnapshot` and `advancePhase` (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:316-370`) become one advance function taking the expected `from` phase and writing `phase_entered_at`, plus one entry function for blueprint selection. Both run only inside `withProgression`.
  - (F) `withProgression<Result>(fn: (state: HookStateData, snapshot: WorkspaceStateSnapshot) => Result): Result`: one `mutateHookStateStrict` callback. Inside it the gate and cohort writes are inline assignments on `state` plus the state.md pending-checkpoint lines that `syncPendingCheckpointToStateMd` writes today (hook-state-checkpoint.ts:51-100), folded into the same state.md rewrite. `setCheckpointGate` (:114), `initCohortTracker` and `recordCohortPhaseCompletion` (hook-state-tracking.ts:687,703) are not called from inside it. `emitBlueprintGitSignals` (posttool-core.ts:114) runs after it returns.
  - The completion check in `processBlueprintProgression` (posttool-core.ts:398-407), (B) including the `repairs_with` return beside `waitForParallelWorkers` (:369-377), and `opened_at` on `SkillCompletionInput` (skill-completion.ts:276-281) and `DeferredProgression` (hook-state-core.ts:119-123).
  - `phaseEnteredAt` on `WorkspaceStateSnapshot` (`.claude/hooks/infrastructure/phase-actor.ts:84-92`, parsed at :398-412).
  - (B) Failure recording in `completeDispatch` through `recordDispatchFailure` (hook-state-tracking.ts:261-268). Registry lifetime in `openDeclaredOutputWindow` (:39-69) and `pruneSkillDispatches` (:71-84), the blueprint-handoff bind rule in `bindDispatchAgent` (:157-229) with its `BindResult` return and the receipt path that consumes it (`.claude/hooks/posttool/posttool-skill.ts:112-135`), and record deletion on phase exit inside `withProgression`.
  - `.claude/workflow/scripts/advance-phase.ts` and `.claude/workflow/scripts/enter-blueprint.ts`. admin-select-blueprint SKILL.md step 5 and `state-template.md:33`.
  - (both) The tuple guard: a new `.claude/hooks/validation/validate-progression-tuple.ts` called from `preWriteValidation` (`.claude/hooks/index.ts:136-156`) for paths ending in `orchestrator/state.md`. It reads the file on disk as the previous content, because the hook path passes no `previousState` (index.ts:241).
  - The checkpoint approve path (hook-state-checkpoint.ts:182-215) and the three orchestrator doc lines in the brief.
  - Replay tests in brief criterion 14.
  - `'blueprint_binding'` in `ResolverSource` (.claude/hooks/types/contracts.ts:155-163) and its resolution in `.claude/hooks/infrastructure/handoff-resolver.ts`, beside the `blueprint_phase` source (:729).
  - Parsing of the `bindings` and `entry_phases` frontmatter keys beside `parseBlueprintPhases` (`.claude/hooks/infrastructure/phase-actor.ts:323`).
  - `blueprintBindings` on `WorkspaceStateSnapshot` (phase-actor.ts:84-92, parsed at :398-412).
- Interface:
  - `advance-phase.ts --from <phase> [--manifest <path> | --gate-handoff <path>]` exits 0 on advance or the no-op, non-zero with the named reason otherwise. The hook calls the same advance function with the dispatch's matched phase and `opened_at`.
  - `enter-blueprint.ts <blueprint> [--bind <key>=<value> ...] [--at <phase>]` exits 0 after writing the initial tuple, non-zero naming each open record otherwise. It writes, in the same state.md rewrite as the tuple, `blueprint_bindings: { <key>: <value> }`.
  - A blueprint may declare `bindings: [<key>, ...]` and `entry_phases: [<phase>, ...]` in its frontmatter. A missing or undeclared binding key refuses `BLUEPRINT_BINDING_INVALID`. `--at` takes only a declared entry phase, else it refuses `ENTRY_PHASE_NOT_DECLARED`. Without `--at` the index is 0.
  - `handoff-resolver.ts draft --mode blueprint` resolves a manifest input whose key is a binding key from `blueprint_bindings`, with source `blueprint_binding`.
  - admin-select-blueprint step 5 asks the operator for each declared binding and passes it.
  - After its unfinished-record check, the entry function clears the previous run's `checkpoint_gate` and the state.md pending-checkpoint lines in the same `withProgression` callback, so a gate stopped by a reject does not survive entry.
  - (B) `type BindResult = { status: 'bound'; record: SkillDispatch } | { status: 'rejected'; reason: 'missing' | 'claimed' | 'identity-mismatch' }`. Non-blueprint dispatches always return `bound`.
  - (B) Close category order: `checkpoint`, then `repairs_with` (plus coverage when also `parallelizable`), then `parallelizable`, then refusal.
  - Evidence for the CLI is only hook state (`skill_dispatches`, `pending_halt`, `pending_verification_gate`, `effort_failures`, `deferred_progressions`), the handoff files those records name, the passed manifest with its unit outputs, and the passed gate handoff's repairs file.
- Exclusions: dispatch identity values, the claim (`claimDispatch`, hook-state-tracking.ts:232-242) and the terminal predicates (`skill-completion.ts:96-125`) stay where they are.
- Dependencies (both): gate-repairs, for the `repairs.json` envelope with `gate_handoff_id` that the `repairs_with` close reads.
