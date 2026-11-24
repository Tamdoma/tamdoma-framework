# Leaf review: mini-blueprint-path (slot C)

## walk-gates-carry-phase

1. **Consumer breakage on existing `--mode blueprint` drafts without `--phase` (categories 2, 3, 4).**
   - `brief.md` ("What") and `gate-route.md` correction 1 run the new lookup *"whatever `--mode` says"*, skip `resolveDraftIdentity`'s active-phase branch, refuse current-or-later matches, and write `mode: direct` with no `blueprint` on no-match.
   - **Evidence:** `.claude/hooks/infrastructure/handoff-resolver.ts` `resolveDraftIdentity` derives the active `phase` and `scope` when `mode === 'blueprint'` omits `phase`, tested by `.claude/hooks/tests/handoff-resolver.test.ts` (`arch-create-analytics-config`, `mode: 'blueprint'`, no `phase`, active phase `analytics-apply-execute`, plus lines 257, 312, 404, 726–741).
   - **Consequence:** Existing `--mode blueprint` drafts without `--phase` downgrade non-repairs active phases to `mode: direct` (dropping `blueprint`) and refuse current-slot `repairs_with` phases. Scope the new lookup to `mode === 'direct'` only (leaving `mode === 'blueprint'` without `--phase` on `resolveDraftIdentity`'s active-phase path). This also settles `design.md` "Open for the plan" bullet 1, which as written is a material fork contradicting `brief.md` ("What").

2. **Criterion 2 does not prove the hook-state record behavior `design.md` claims (category 1).**
   - `design.md` ("Changed state and consumers") states *"Criteria 2 and 3 prove the record and state behavior"* for `.claude/hooks/infrastructure/hook-state-tracking.ts` `bindDispatchAgentInState`, `hook-state-checkpoint.ts` sweeps, and `posttool-core.ts` `checkedProgression` (and `gate-route.md` requires *"a proof that runs the same gate twice in sequence (record rules, B PF3)"*).
   - **Evidence:** `brief.md` Criterion 2 only runs `.claude/skills/_shared/scripts/gate-repairs.ts` (`run-dir`, `write-findings`, `emit`) twice in sequence. None of those commands calls `declared-output-window.ts`, `hook-state-tracking.ts`, or `posttool-core.ts`.
   - **Consequence:** Criterion 2 passes even if two sequential admissions/completions of the derived earlier-phase gate fail in `bindDispatchAgentInState`. Criterion 2 must run two sequential dispatches (distinct handoff ids) through admission, binding, and completion as well as `gate-repairs.ts`.

3. **Minor cross-reference and repair-admission gap (category 1).**
   - `brief.md` Criterion 1 checks that `batch-lane.ts repair` writes `dev-assemble-batch` handoffs, but neither Criterion 1 nor Criterion 4 checks that `validate-handoff-schema.ts` and `validate-phase-sequence.ts` actually admit those emitted repair handoffs (especially under `phase: completed`).
   - `readiness.yaml` line 14 cites "criterion 5" for the `run-dir` refusal on `83a62e88`; that is Criterion 6.

## handoff-inputs-checked

1. **False "Open for the plan" item contradicting `brief.md` (categories 2, 4).**
   - `design.md` ("Open for the plan") asks whether a declared input whose manifest type has no `validate<Type>Input` should be added or left unchecked.
   - **Evidence:** `.claude/hooks/types/contracts.ts` `MANIFEST_INPUT_TYPES` declares 8 types (`string`, `path`, `boolean`, `number`, `integer`, `array`, `enum`, `object`), `.claude/hooks/validation/validate-handoff-schema.ts` `validateManifestEntryType` rejects any other type, and `MANIFEST_VALUE_VALIDATORS` (`Record<ManifestInputType, ManifestValueValidator>`) already implements all 8.
   - **Consequence:** No unchecked manifest type exists on main, and permitting an implementer to leave a type unchecked contradicts `brief.md` ("What") and Criterion 2. Delete the item.
