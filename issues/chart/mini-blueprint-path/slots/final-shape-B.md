# Final-shape check B: mini-blueprint-path

Slot B, 2026-11-22, framework main 79ddb36cf2. Read: `## Taken` of forks/gate-route.md, run-time-inputs.md, walk-runbook.md, leaf-split.md. Paths are under `.claude/`. Four defects, one minor note.

## X1. gate-route 2a: `draft` cannot derive without a rule for `--mode`

- Evidence: `hooks/infrastructure/handoff-resolver.ts` `parseCliArgs` requires `--mode blueprint|direct`. `resolveDraftBlueprintContext` returns `undefined` for `direct`, so no state is read and nothing can be derived.
- With `--mode blueprint`, two existing branches fire before any new lookup:
  - `resolveDraftIdentity` stamps the current phase on any draft whose skill equals the active phase's skill, with no route check. That is the current-slot case 2a means to refuse.
  - `applyDraftBlueprintIdentity` writes `blueprint` on every draft. A no-match draft is then `mode: blueprint` with no `phase`, which `hooks/validation/validate-handoff-schema.ts` `validateBlueprintModeContext` refuses.
- Consequence: "no match leaves the handoff as drafted" contradicts 1a "every other walk phase stays direct", and "the planner chooses no mode" leaves the CLI mode with no owner.
- Fix: say in Taken that the lookup reads state whatever `--mode` says and writes the mode itself: match gives `blueprint`, no match gives `direct` with no `blueprint` key. The walk path skips the active-phase branch.

## X2. gate-route 2a: the scoping and the slot refusal break "Design Request Walk"

- Evidence: `workflow/scripts/run-variant-count-proofs.ts` `walkHandoffs` gives all five walk handoffs `mode: blueprint` and real phase names (`mockups-prep`, `mockups-finalize`, `mockups-content-verify`, `mockups-impeccable-audit`). `advanceWalkState` moves the workspace state so each lands on its current slot. `skills/admin-design-mini-blueprint/SKILL.md` "Walk rules" says prep and review refuse a null blueprint.
- Only `mockups-impeccable-audit` declares `repairs_with` (`workspaces/website/blueprints/local-business-website.md`). Under 2a the other four get no identity from `draft` and go direct, so prep fails. The fifth matches on the current slot, so `draft` refuses it.
- "State wins when present" makes this the normal case: the proof's workspace state carries the blueprint. `workflow/scripts/check-variant-count-proofs.ts` case 3 would stay green, because the runner writes handoffs without `draft`, so the break would show only in a real walk.
- Fix: derivation and the slot refusal apply only to a draft that names no `phase`. A draft with an explicit `phase` keeps `resolveExplicitPhaseIdentity` as today. Taken must say who writes that explicit phase for the design walk, since the planner's names (`variant-planner`, `rendered-review`) are not the blueprint's.

## X3. gate-route 3a: the shared lookup needs three answers, and a rule for a finished blueprint

- Evidence: 3a says a match makes `run-dir` exit 1 "naming the phase the handoff should carry". 2a says `draft` refuses that same phase when it is the current slot or later.
- Consequence: for those matches `run-dir` tells the orchestrator to do what `draft` refuses. The function must return earlier match, current-or-later match, or none, and `run-dir` must print the slot refusal for the second.
- "Earlier than the current slot" has no answer when the state has no current phase. `hooks/infrastructure/hook-state-checkpoint.ts` `advanceFromChecked` treats `currentPhaseIndex === null` or an index past the last phase as a valid state. Low confidence on how a finished blueprint is stored. Client-fix walks are the likely case. Safe rule: with no current slot every phase counts as earlier, since `hooks/posttool/posttool-core.ts` `checkedProgression` returns `refused` when the slot is null.

## X4. walk-runbook: "or on the round bound" names an exit main does not have

- Evidence: `skills/_shared/scripts/gate-repairs.ts` `emitRepairs` has no round count. Leaf repair-round-bound is `phase: failed`. Its criterion 5 writes the same pointer into `workflow/orchestrator/mini-blueprint-plan.md`. leaf-split gives `walk-gates-carry-phase` no `blocked-by`.
- Consequence: the runbook states an exit that does nothing until another leaf lands, and two leaves write the same sentence in one file. Fix: the #816 leaf points at `workflow/orchestrator/parallel.md` "Repair Lane" only. Its "Exits by cause" text is on main, and the bound arrives through that pointer when repair-round-bound lands.

## Minor note on run-time-inputs 2a

- `validateNoFillInputValue` over every `inputs` value also covers `operator_prompt`, which `skills/admin-mini-blueprint/SKILL.md` defines as the exact typed text. A typed request of only `todo` or `tbd` is refused. No fixture replay will show it. Accept it or skip that key, and say which.

## Checked and clean

- Seed #820's expected behavior is met: the Buffalo `unit_ids` handoff is refused before dispatch with the input named.
- Seed #816's expected behavior is met once X1 is fixed. No lock is contradicted.
