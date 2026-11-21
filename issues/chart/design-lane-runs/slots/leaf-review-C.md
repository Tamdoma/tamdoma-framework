# Leaf Draft Review: design-lane-runs — Slot C

Defects only (locks #734/#735/#736 verified verbatim across all three designs; no cross-leaf `blocked-by` missing):

1. **`resolver-keeps-output-path` — Missed consumer breaks existing test (`orchestrator-wrapper.test.ts`).**
   - Evidence: `design.md` adds `path_class: write-destination` to `output_path` in `.claude/skills/design-create-design-system/SKILL.md`, but `.claude/hooks/tests/orchestrator-wrapper.test.ts` (`SATELLITE_PRODUCER_SKILL`, `checkProducerOutputPathEntry`) asserts `!outputPathEntry.includes('path_class')` and is not in `Owned surfaces`.
   - Fix: add `.claude/hooks/tests/orchestrator-wrapper.test.ts` to `Owned surfaces` and narrow `checkProducerOutputPathEntry` to forbid `workspace-artifact-root` while permitting `write-destination`.
   - Minor factual error in `design.md` ("Open for the plan"): `.claude/skills/design-create-design-system/SKILL.md` has no `design_system_path` input (that is a consumed input on `design-create-mockup`). Fix: delete that item.

2. **`one-mockup-layout` — Criteria 2–3 rest on P3 `limits`, unowned consumers in "Open for the plan", and over-broad halt scope.**
   - Evidence: `readiness.yaml` P3 `limits` states `"does not reach coverage-core or the Lens halt"`, violating `shapes.md` (`## Preflight and validation`: refuses criteria resting on a proof's `limits` or no proof) for Done-criteria 2 and 3.
   - Fix: observe `coverage-core.ts` (`runCoverage` on a finalize handoff and gate `assignments_path`) and `dev-lens-connector/scripts/{stage-publish-set,check-review-evidence}.ts` on a flat fixture in `charting-proofs.md` and `readiness.yaml` before handoff.
   - Evidence: `design.md` leaves `"which of those consumers catches an empty set today and must now surface the halt"` open for the plan while `dev-lens-connector/scripts/{check-review-evidence,stage-publish-set}.ts` and `test-audit-design-impeccable/kit/scripts/review-variants.mjs` are omitted from `Owned surfaces`. Also, `design.md` Q1 says `"a variants dir with no plan halts"`, which would break `.claude/workflow/scripts/select-mockup.ts` (`artifactNamesPlanEntry`, `retiredPlanEntries`: no plan means operator source / nothing to retire) on non-flat dirs.
   - Fix: scope the typed halt strictly to flat `deliverables/design/mockups/` with no plan (matching `brief.md` criterion 1), decide consumer error surfacing now, and add touched Lens/review-variants scripts to `Owned surfaces`.

3. **`motion-document-alias` — Criterion 1 rests on P2 `limits` (`extractObserverContract`).**
   - Evidence: `brief.md` criterion 1 requires observer-contract extraction (`extractObserverContract`), which `readiness.yaml` P2 explicitly puts in `limits` (`"first pass only; extractObserverContract not called"`).
   - Fix: run `extractObserverContract` on the `const d = document` case in `charting-proofs.md` P2 and update `readiness.yaml`.

4. **`impeccable-html-captures` — Criterion 2 has no charting observation of `skill-completion.ts`.**
   - Evidence: `brief.md` criterion 2 rests on `.claude/hooks/posttool/skill-completion.ts` accepting a synthetic default-route Markdown/YAML log, but `readiness.yaml` P7 only read Buffalo's log and never ran `skill-completion.ts`.
   - Fix: observe `skill-completion.ts` on a synthetic Markdown/YAML log in `charting-proofs.md` and `readiness.yaml` before handoff.

5. **`fable-design-pins` — Criterion 2 rests on P5 `limits` (`pretool-skill.ts` boundary).**
   - Evidence: `brief.md` criterion 2 tests the `pretool-skill.ts` boundary, which `readiness.yaml` P5 puts in `limits` (`"pure function with constructed pins... pretool-skill.ts boundary case runs in the leaf"`).
   - Fix: observe one read-only `pretool-skill.ts` slot-pin verdict on `main` (e.g., `meta-batch-slot-1` rejecting a mismatched worker pin) in `charting-proofs.md` P5 and `readiness.yaml`.

6. **All six `design.md` files — Self-excluding `Excluded here:` line.**
   - Evidence: every leaf's `design.md` `Excluded here:` lists all 6 leaves including itself (and omits `checks-and-proofs Q5`).
   - Fix: list only the other five leaves' forks in each `design.md`.
