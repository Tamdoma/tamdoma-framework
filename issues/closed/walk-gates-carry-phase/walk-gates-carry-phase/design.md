# Design: walk-gates-carry-phase

## Binding decisions, verbatim

### Seed decision #816 (issues/chart/mini-blueprint-path/forks/seed-816.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#816, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Gate repairs inside a mini-blueprint (issues/chart/mini-blueprint-path/forks/gate-route.md)

A's pick under autopilot, 2026-11-22: 1a, 2a, 3a.

- 1a: a walk phase whose (skill, route) matches exactly one phase of the state's effective blueprint that declares `repairs_with` carries that phase's `mode: blueprint`, `blueprint`, `phase` and `scope`; every other walk phase stays direct. Reason: reuses `run-dir`, `emit`, `batch-lane.ts repair` and the #779 owner guard with no third identity shape and no epilogue change (signpost 3a, "simplify" reading). Rejected: 1b (render repair handoffs would skip `phaseAdmitsSkill`, reversing #779 D1; `blueprint: "direct"` corrupts round-bound chains; epilogue hash and recordings re-record), 1c (breaks lock 4, largest), report-only conversion (against the lock). Cost: a walk on a workspace with no blueprint state still writes no repair list (loud, per 3a).
- 2a: `handoff-resolver.ts` `draft` derives the identity by script: unique match on a `repairs_with` phase earlier than the state's current slot writes it; a match on the current slot or a later phase is refused naming the phase; no match leaves the handoff as drafted. The runbook says every walk phase handoff is drafted through `draft` and the planner chooses no mode. No-state walks keep the planner-named blueprint of "Design Request Walk"; state wins when present. Rejected: 2b (the planner chose `direct` wrongly once, planner log :332; a script would still check the value), 2c (the hand step that failed).
- 3a: `run-dir` on a direct handoff calls the same lookup function `draft` uses: a match exits 1 naming the phase the handoff should carry; no match or no blueprint state prints `NOT_REPAIRS_GATE`. The test-verify epilogue text does not change. Rejected: 3b (workers improvise "report only" lines, 13 Buffalo logs).
- Binding mechanisms: the slot refusal in `draft`; one lookup function shared by `draft` and `run-dir`; a proof that runs the same gate twice in sequence (record rules, B PF3).
- Standing dissent: C on 1a (prefers a direct-accepting table for stateless workspaces).

### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md, ../slots/final-shape-C.md)

A's corrections under autopilot, one batch.

- The lookup reads workspace state whatever `--mode` the draft passes, and it writes the mode itself: an earlier match gives the phase's `mode: blueprint`, `blueprint`, `phase`, `scope`; no match gives `mode: direct` with no `blueprint` key. The derivation path skips `resolveDraftIdentity`'s active-phase branch (B X1).
- Derivation and the slot refusal apply only to a draft that names no `phase`. A draft with an explicit `--phase` keeps `resolveExplicitPhaseIdentity` as today, which is how "Design Request Walk" drafts its real blueprint phases (B X2). Replaces "No-state walks keep the planner-named blueprint": a blueprint-mode handoff without blueprint state is blocked on main (`validate-phase-sequence.ts` `resolveMissingCanonicalBlueprint`) (C 1).
- The lookup returns one of three answers: earlier match, current-or-later match, none. `run-dir` on a direct handoff: earlier match exits 1 naming the phase to carry; current-or-later match exits 1 with the same slot refusal `draft` prints; none prints `NOT_REPAIRS_GATE`, exit 0 (B X3, C 4).
- No current slot (`current_phase_index` null, or the finished state `phase: completed` with index past the last phase) counts every phase as earlier. `validate-phase-sequence.ts` `validateResolvedTarget` accepts the finished state as past every slot instead of blocking it as out of range, so a walk on a finished site can dispatch the derived handoff (B X3, C 2, A checked `validateResolvedTarget` on main).
- A derived handoff resolves every blueprint phase input it injects. With `blueprint_bindings: {}` and the project name only in the overlay (Buffalo's case), no `[project]` stays in the drafted handoff (C 3).
- Cost restated: a walk on a workspace with no blueprint state, or a review with no repairs match, gets `NOT_REPAIRS_GATE`, exit 0, and the epilogue writes no repair list. That is today's documented non-repairs outcome, not a loud failure (C 1).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot, one batch. Supersedes "whatever `--mode` the draft passes" and "only to a draft that names no `phase`" above.

- Derivation runs only on a draft with `--mode direct` and no `--phase`. A `--mode blueprint` draft keeps `resolveDraftIdentity` as today, active-phase branch included (B W1, C 1).
- The runbook drafts every walk phase handoff through `draft --mode direct`, except the "Design Request Walk", whose "Walk rules" bullet (`mode: blueprint`, named blueprint) stays unchanged. No plan key names a phase (lock 4). The leaf does not edit `admin-design-mini-blueprint/SKILL.md` (B W2, W3).
- The record proof runs two distinct handoffs of the same gate in sequence through admission, bind and completion, then `run-dir`, `write-findings` and `emit` (B W4, C 2).
- `draft` `effectiveProject` reads the overlay's `project_name`, so injected blueprint phase inputs resolve when only the overlay names the project (B W5).
- Repair handoffs `batch-lane.ts repair` emits from a derived gate pass `validate-handoff-schema.ts` and the phase-sequence check, also in the finished state (C 3).

### 2026-11-22 correction after final-shape check 2 (../slots/final-shape-2-B.md, ../slots/final-shape-2-C.md)

A's corrections under autopilot, narrowing only.

- Derivation writes the four identity fields only (`mode: blueprint`, `blueprint`, `phase`, `scope`) and injects no blueprint phase inputs. The walk handoff's own inputs stay as drafted. Reason: `development-render-verify` declares `page_mockups_path`, which `draft` would inject as a design directory Buffalo does not have (B Y1, ran on main). A hand-shaped blueprint copy of `83a62e88` is VALID on main (B).
- Supersedes the `effectiveProject` correction: with nothing injected, no `[project]` needs resolving, and the "Resolver Command" project-source rule set by closed leaf draft-handoff-identity (#450, #451) stays as is (B Y2).
- `admin-mini-blueprint/SKILL.md` is not edited. Its one mode line governs the planner's own handoff, not walk phase handoffs (B, C).

### Walk runbook close rule (issues/chart/mini-blueprint-path/forks/walk-runbook.md)

A's pick under autopilot, 2026-11-22: 1a. The #816 leaf states in `mini-blueprint-plan.md` that every walk phase handoff is drafted through `draft`, that a walk review closes on a fresh run writing `repairs: []` or on the round bound and never through `advance-phase.ts`, and replaces "auto-advances after deterministic verification passes" for review phases with the Repair Lane exit. Reason: needed for the handed outcome; the rest is not reported by a seed. Rejected: 1b (outside #816 and #820; recorded under Off route). Standing dissent: B (delete the false claims here).

### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md X4)

A's correction under autopilot: the close rule points at `workflow/orchestrator/parallel.md` "Repair Lane" only and names no round bound. The bound arrives through that pointer when repair-round-bound lands, so the two leaves do not write the same sentence.

### Signposts (issues/chart/mini-blueprint-path/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a. Reading of "simplify": a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. 5a: proof by committed fixtures and Buffalo copies. 6a: new walks only, no migration, no change to the Buffalo site.

Exclusion: forks/run-time-inputs.md belongs to handoff-inputs-checked, not here.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: whether a handoff's skill and route match one blueprint repairs phase, and where that phase sits against the current slot, each has one right answer, so scripts decide them. Proof runs the real resolver, `gate-repairs.ts`, `batch-lane.ts` and the posttool completion path on committed fixtures, at their CLI or function boundary. No model stage runs and no model-facing input changes except the orchestrator runbook text (read, not tested), so no paid call and no recording.

## Leaf architecture

Owned:
- the shared lookup (new exported function, placed by the plan beside `handoff-route.ts` `resolveHandoffPhaseDetailed`, which already reads effective phases)
- `.claude/hooks/infrastructure/handoff-resolver.ts` `draft` (identity derivation and slot refusal)
- `.claude/skills/_shared/scripts/gate-repairs.ts` `runDir` (direct-handoff branch)
- `.claude/hooks/validation/validate-phase-sequence.ts` `validateResolvedTarget` (finished state read as past every slot)
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` "Plan Walking", "Handoff Construction", "Verify-Phase Handoffs", the auto-advance line for review phases
- committed fixtures: a blueprint-mode workspace state, a copy of Buffalo handoff `83a62e88` with client review text cut from `objective`, a failing render findings fixture

Interfaces:
- lookup(skill, route, effective phases, state) returns earlier match, current-or-later match, or none; no current slot (null index or `phase: completed`) counts every phase as earlier. Slot position comes from the `phase-actor.ts` slot helpers `validate-phase-sequence.ts` `validateSlotPosition` already uses, never a second slot computation.
- `ROUTE_KINDS` keys stay blueprint phase names. A derived handoff uses the real name, so the table does not change.

Changed state and consumers:
- Derived handoffs enter the blueprint branches of `validate-handoff-schema.ts` (`resolveBlueprintPhase`, `validateObjective`), `phase-sequence.ts` (earlier slot: "Returning to phase", allowed), `hook-state-tracking.ts` `bindDispatchAgentInState` (single admission), `hook-state-checkpoint.ts` record sweeps and `posttool-core.ts` `checkedProgression` (out of slot: `refused`, INFO, no write). Criteria 2, 3 and 4 prove the admission, record and state behavior.
- `advance-phase.ts --from` refuses a non-current phase. The walk never calls it (runbook close rule).
- `batch-lane.ts repair` takes `<phase> <skill> <gate-handoff>`. `phaseAdmitsSkill` admits `dev-assemble-batch` through the derived phase's `repairs_with` (unchanged, #779 D1).
- Leaf repair-round-bound (failed) edits `emit` and `mini-blueprint-plan.md`: file overlap, merge order only. When it lands, its bound counts walk gates because they now reach `emit`.
- `createDraftHandoff` merges blueprint phase inputs under existing ones today. The derivation path skips that merge, so `page_mockups_path` and `[project]` paths never enter a walk handoff (B Y1, C 3).
- handoff-inputs-checked adds one rule to `mini-blueprint-plan.md` "Verify-Phase Handoffs": file overlap, merge order only.
- `posttool-core.ts` `checkedProgression` returns `refused` when the slot is null, so a finished-state completion writes nothing.

Exclusions:
- no `ROUTE_KINDS`, `batch-size-fit.ts` or test-verify epilogue change (gate-route 1a)
- no `effectiveProject` change; the "Resolver Command" project-source rule (closed leaf draft-handoff-identity) stays
- no edit to `admin-mini-blueprint/SKILL.md`
- no change for stateless walks, `--mode blueprint` drafts or the "Design Request Walk" (its "Walk rules" stay); no edit to `admin-design-mini-blueprint/SKILL.md`
- the runbook's `checkpoint_gate`, Recent-Actions and crash-resume claims stay (Off route)
- no round-bound sentence in the runbook (repair-round-bound owns it)
- no placeholder or input-type work (handoff-inputs-checked)

Open for the plan:
- none
