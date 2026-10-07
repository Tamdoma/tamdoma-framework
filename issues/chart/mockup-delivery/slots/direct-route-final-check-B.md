# Direct-route final check B

Checked framework HEAD `09f8b8047c826a5cc98d1d02b925427b3afcc062` against `direct-route-final-shape.md`.

## F1 · D4 needs Direct Mode support beyond route guidance

D4 (`issues/chart/mockup-delivery/slots/direct-route-final-shape.md:8`) promises the same chain in Direct Mode, but HEAD's preparation and review contracts require blueprint identity. Direct handoffs use null `blueprint` and `phase` (`.claude/workflow/orchestrator/handoff-schema.md:106-111`). Prep derives the manifest blueprint from the handoff and must run `batch-lane.ts fit` before publishing assignments (`.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md:277,316-322`). Both fit and create load through a function that refuses a missing/null manifest blueprint (`.claude/skills/_shared/scripts/batch-lane.ts:210-225`).

Rendered review explicitly halts on a null phase (`.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md:39-41`). Its findings use the handoff blueprint and phase, then run the repair adapter (`:151-170`), which requires a recognized gate route and nonempty blueprint (`.claude/skills/_shared/scripts/gate-repairs.ts:93-101`).

Name the mode-aware preparation, review-run identity and repair mechanism needed for a real direct walk, while retaining normal fit checks and evidence. Do not fabricate an active blueprint/phase to pass these checks. A mini-blueprint can provide an actual blueprint walk, but does not by itself implement the separately promised Direct Mode path. Existing direct fixtures only render context and check selected admission behavior, not these execution steps (`.claude/hooks/tests/direct-variant-route.test.ts:102-107,129-160`).

## F2 · D3 needs a prepared-unit contract that preserves supplied text

D3 (`direct-route-final-shape.md:7`) keeps each supplied brief verbatim and fills execution facts, but does not say where the added facts live or how the worker receives them. The batch injects only `spec_path`; workers must not reread it or inspect the assignments/manifest (`.claude/skills/design-variant-batch/SKILL.md:16-25,52-58`). The builder follows the brief's section order and permits certain fonts only when the brief lists them as available (`.claude/skills/design-create-mockup/subroutines/build/variant-builder.md:94-106,134`). Facts placed only in planner notes would not reach that worker.

Define a unit-specific prepared spec/context that preserves the supplied instructions verbatim, records source provenance, and carries the resolved section order, requirements and other preparation facts through the existing single injection. Feed the same actual requirements into review, which judges section identities and hard requirements from the plan (`.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md:83`). Keep shared job requirements distinct from requirements belonging to only one supplied design.

Also exempt supplied instructions from the planner's automatic brief rewrite for structural repeats. HEAD currently orders that rewrite and requires every brief to contain the industry frame and other prepared facts (`.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md:167-180,186-196`). Resolve conflicts with supplied directions explicitly instead of changing those directions to satisfy differentiation. Shared optimized asset staging remains mandatory before workers in both modes (`issues/chart/mockup-delivery/forks/bundle.md:21-22,28-29`).

## F3 · Declaring the new optional inputs does not enforce their full contract

D2-D3 (`direct-route-final-shape.md:6-7`) need a named validation boundary before preparation writes outputs. HEAD checks optional integer values for finite whole numbers, but accepts zero and negative integers (`.claude/hooks/validation/validate-handoff-schema.ts:756-763,825-829`). It does not select ordinary optional arrays for typed validation (`:756-763`). Even though array path-item validation exists (`:842-845`), declaring optional `supplied_briefs` with path items alone will not activate it. `verified_inputs` classification also omits path-item arrays (`:924-925`).

Enforce positive integer count, readable nonempty supplied brief files, and supplied-unit count not exceeding the resolved total before planning commits. Report an incompatible request without truncating briefs or silently increasing N. Keep default 3 separate from an explicit operator count. Inventory validation must compare the complete declared plan, manifest and batches with that resolved count. Downstream consumers use selection's active artifact identities, not N as a substitute for scope (`issues/chart/phase-outcomes/forks/selection.md:26-27`).

## F4 · The planner's own handoff example also needs correction

D4 names the stale mini-blueprint route guidance, but the actual prep procedure additionally requires removed `outputs.deliverable_path` and shows removed `subroutines` fields (`.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md:344-374`). Those fields are blocked by the current handoff contract (`.claude/workflow/orchestrator/handoff-schema.md:160-162`). Correct this invoked procedure alongside the mini-blueprint guidance so the new inputs are carried by a valid routed handoff.

## Check-question answers

**Q1 · Carrier:** Use `inputs.variant_count` and `inputs.supplied_briefs` on the planner handoff, with F2-F3's preparation and validation mechanisms. The master handoff is already that JSON file, and the planner extracts its inputs (`.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md:79,88-92`). Blueprint phase inputs already merge into the handoff and operator input overlays are supported (`.claude/hooks/infrastructure/handoff-resolver.ts:671-677,700-710,936-945`). No separate master-envelope field or count parsed independently from `client_direction` is needed.

**Q2 · Binding carries:** F2-F3 identify the missing links to the bundle and selection contracts. D5's “affected review” must also preserve selection S4's explicit delivered refine-round review exemption, rather than making every annotation-refined `final.html` undergo the initial rendered-variant review (`issues/chart/phase-outcomes/forks/selection.md:29`; `issues/closed/homepage-variant-process/rendered-variant-review/design.md:55`). This qualification does not waive content coverage or freshness for edits to an initially reviewed selected artifact.
