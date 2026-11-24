# Map A, mini-blueprint-path, 2026-11-22

## 1. Per seed, main now

- #816 unchanged. `.claude/hooks/infrastructure/handoff-route.ts` `resolveHandoffPhaseDetailed` returns `unavailable` for any `mode !== 'blueprint'`. `.claude/skills/_shared/scripts/gate-repairs.ts` `runDir` calls it and `fail`s on anything but `resolved`, so the test-verify epilogue gets an error, not `NOT_REPAIRS_GATE`. `ROUTE_KINDS` is keyed by blueprint phase name (`development-render-verify` etc.).
  - Seed's "Not inspected" answered: a direct handoff does not carry enough. Buffalo verify-render handoff `83a62e88` holds `mode: direct`, `route: render`, no `blueprint`, no `phase`, no `scope`. `repairs_with` lives only on the blueprint phase entry (`local-business-website.md` `development-render-verify`: `repairs_with: dev-assemble-batch`). Missing: `mode: blueprint`, `blueprint`, `phase` (and `scope` where a phase name repeats).
- #820 unchanged. Planner prose writes `<filled-by-orchestrator...>` (`admin-design-mini-blueprint/SKILL.md` example and "Design Request Walk", `kit/quickref.md`). No file under `.claude/workflow/` or `.claude/hooks/` names the token. `validate-handoff-schema.ts` `NO_FILL_VALUE_PATTERNS` refuses `tbd`, `todo`, `placeholder`, `[todo:...]` only. `handoff-resolver.ts` already demotes `[project]` leftovers to AMBIGUOUS (`reportUnresolvedProjectInput`) and refuses leftover strategy placeholders (`STRATEGY_PLACEHOLDER_RE`), not this token.
  - Buffalo plan `dd2d7d81`: 11 placeholders. 7 are `phase_handoff_path`/`previous_phase_handoff_path`, 1 `deliverable_paths`: all already defined by rule in `mini-blueprint-plan.md` "Verify-Phase Handoffs". 3 are real data flow from an earlier phase's result: `unit_ids` ("units copy-fixes changed"), `affected_files` ("files changed in this walk"), and one "last build-verify handoff". The leaked one is `unit_ids` (3 handoffs hold it).

## 2. How a walk runs today

`admin-mini-blueprint` drafts the planner handoff; planner returns `## Phase Plan`; `mini-blueprint-plan.md` parses, gets approval, then per phase writes one handoff-v1 and invokes Skill. The runbook never says which `mode`. In Buffalo every phase handoff is `mode: direct` with explicit `route` (`ce107292`, `70a3b0d7`, `83a62e88`, `a4534fc4`...), while the batch-lane handoffs in the same walk are `mode: blueprint`, `phase: development-data-extraction`, `blueprint: local-business-website` (`ext-mb-r14..r18-*`), dispatched while workspace state sat at `site-client-review` (index 55). So the walk already mixes modes, and blueprint-mode handoffs for an earlier phase already run without moving state.

Consumers branching on mode (main):
- `handoff-route.ts` `resolveHandoffPhaseDetailed`: direct → unavailable. Users: `gate-repairs.ts` `runDir` (fails), `resolveHandoffRouteEntries` (direct uses `route` override, fine).
- `enforcement/rules/phase-sequence.ts` `phaseRequest`/`skillPhaseDeclarationError`: direct skips; blueprint checks phase declared for skill and order, "allows returning to previous phases".
- `posttool/skill-completion.ts` `evaluateSkillCompletion`: blueprint reads effective phases and builds a progression. `posttool/posttool-core.ts` `checkedProgression`: a phase outside the current slot or opened before `phase_entered_at` → `refused`, emitted as INFO `stale-phase-completion`, no state write. A `repairs_with` phase in slot → `repairs` (no advance; `advance-phase.ts` closes it).
- `hook-state-checkpoint.ts` (861, 1393), `hook-state-tracking.ts` (401, 411, 731), `pretool/declared-output-window.ts`, `walk-receipt.ts`, `validate-handoff-schema.ts` (blueprint requires `blueprint`, `phase`, objective; phase-context checks). Not each traced; low confidence on whether any writes state for an out-of-slot blueprint phase. Evidence that none blocks: the ext-mb batch handoffs above.
- `workflow/scripts/advance-phase.ts`: closes repairs gates for the current phase only; a mini-blueprint never calls it.
- Precedent: `workflow/scripts/run-variant-count-proofs.ts` case `mini-blueprint` runs "the same five-phase walk with mode:blueprint handoffs", each carrying a real blueprint name, and `check-variant-count-proofs.ts` asserts mode blueprint for that case. So "mini-blueprint phase handoffs are blueprint mode" is already the proven design for the design walk; the Buffalo walk drifted to direct because the runbook does not say.

## 3. Forks

F1 #816, how a mini-blueprint gate reaches the repair pipeline.
- a) A plan phase that reruns a blueprint phase names it; its handoff is `mode: blueprint` with `blueprint`/`phase`/`scope` of that phase, so `run-dir` resolves `repairs_with` and the normal Repair Lane (`batch-lane.ts repair`, `emit`, the round bound) runs. Removes the hand-written objectives step. Needs: plan key naming the blueprint phase (planner-owned YAML, not handoff or state schema; lock 4 sentence holds since it says "schema fields" of state/handoff, A's reading, low confidence), runbook line. Risk: phase-sequence order check for a phase later than current (a phase not yet reached) refuses; mini-blueprint walks run after the site exists, so reruns are earlier phases. Out-of-slot completion is INFO no-op (good, no state drift).
- b) `resolveHandoffPhaseDetailed` resolves a direct handoff that names `phase` against the selected blueprint. Removes nothing, adds a second resolution path; every other consumer still sees direct. Invites drift between two lookups.
- c) Accept report-only and convert findings by rule in prose. Keeps the loss the seed reports. Excluded by the lock "Fix this in the framework".
- A's lean: a. Also decide what an ad hoc phase with no blueprint counterpart gets: direct, and no repairs (its gate has no `repairs_with`). `run-dir` on direct should print `NOT_REPAIRS_GATE`, not fail? Today it fails loudly; keep loud (open sub-question).

F2 #820, run-time inputs.
- a) Delete the convention. Planner omits inputs the runbook fills by rule (verify/audit inputs, deliverable paths). For data that flows from an earlier phase, the plan names the source phase by a typed reference (e.g. `unit_ids: {from: copy-fixes, field: changed_units}`), and drafting resolves it from that phase's log or refuses naming the input. Needs a log field the producer writes (write-review-copy already lists "every page changed"; is it machine-readable? unknown).
- b) Keep the token; refuse it at the drafting/dispatch boundary naming the input. Cheapest, but the orchestrator still fills by hand.
- c) Both: delete the convention for rule-filled inputs, and the dispatch refusal covers any `<filled-by-orchestrator` that remains.
- Where the refusal lives: `validate-handoff-schema.ts` `validateNoFillInputValue` (already the one home for "no fill values", runs at every Skill dispatch) vs resolver `draft` (only when the orchestrator uses it) vs each skill's Step 0 (many copies). Signpost 4a prefers the owning script boundary; but the existing no-fill rule already lives in the validation hook, so extending its pattern list is one home, not a new hook. A's lean: c, with the token added to the existing no-fill patterns.

F3 the round bound: the open leaf repair-round-bound (failed, blocked on a main selftest race) counts rounds in `emit`; under F1a mini-blueprint gates reach `emit`, so the bound covers them with no extra work. No fork, a carry.

## 4. Removals

- The `<filled-by-orchestrator>` convention for rule-filled inputs (planner SKILL.md example, Design Request Walk, quickref).
- The hand conversion of findings to objectives (runbook prose that does not exist yet; the orchestrator improvised it).
- No branch in code deleted under F1a.

## 5. Proof

Pure script: run-dir on a committed copy of `83a62e88` reshaped as a blueprint-mode phase handoff prints the run dir (needs a fixture workspace state with the blueprint); the same handoff in direct mode keeps today's refusal; the validator refuses a committed copy of `a4534fc4` naming `unit_ids`; a value containing `<` mid-string passes. No live walk, no paid re-record: no model-facing input changes except planner prose (the planner is a model; its new rule is read, not tested).

## 6. Pitfalls

- A blueprint-mode mini-blueprint phase for a phase later than state's current phase is refused by phase-sequence: plan only reruns reached phases, else direct. Check phase-sequence behavior with a fixture.
- Out-of-slot completion: INFO only, no advance; confirm checkpoint phases (`checkpoint: true` on a blueprint phase like `site-client-review`) do not set `checkpoint_gate` when out of slot (they return `refused` first, good).
- A refusal pattern that matches valid text: match only the whole token `<filled-by-orchestrator` prefix.
- A plan naming a blueprint phase that does not exist: phase-sequence `skillPhaseDeclarationError` already refuses.

## 7. Split

One issue, two leaves, independent: `mini-blueprint-gates-repair` (#816) and `plan-placeholders-refused` (#820). No wait on other charts. File overlap with repair-round-bound on `mini-blueprint-plan.md` only.

## 8. Needs

None beyond signposts.
