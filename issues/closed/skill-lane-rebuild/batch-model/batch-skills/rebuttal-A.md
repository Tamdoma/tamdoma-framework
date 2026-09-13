# Rebuttal A: batch-skills

## Conceded defects in A

- **F1 — `batch.subroutine` reference breaks selftest.** A kept the parent's `context_loading.targets.subroutines` `batch/<name>` key as the library map. `scan-context-loading.ts` enforces a 1:1 map between `targets.subroutines` keys and files under `subroutines/` (`library-target-token-invalid` for a key with no file, `library-target-uncovered` for a file with no key), and `library-injection.ts` blocks uncovered targets at spawn. Deleting `subroutines/batch/` while keeping the key fails `hooks:selftest`. B's shape wins: the library set moves to `batch.libraries` (parent-relative paths) on the batch skill, and the parent's `batch/*` context_loading keys are deleted with the files.
- **F2 — `units_per_agent_per_round` for test-audit-technical-seo.** A read "audits 3" as deliverable-only. The design says "8 units per worker default, audits 3" — both `test-audit-*` skills are audits. technical-seo goes 5 -> 3, deliverable stays 3.
- **F3 — dev-build-astro has no `unit_execution` block.** It is `parallel_mode: internal` (mixed mode is blocked), so the `unit_execution` repoint does not apply to it. What does apply: `parallel_max` 5 -> 2, and its `chosen_plan` for `scope: page-assembly` lists `batch/page-assembly-batch` — a deleted subroutine — so the plan becomes `prep/compute-batch-assignments` -> spawn `dev-assemble-batch` workers -> `finalize/page-assembly-finalize` with the spawn step in prose. Same for the content-extraction side.

## Resolved forks

- **D1 — Library map location.** Resolved to B: `batch.libraries` on the batch skill, parent's `batch/*` context_loading keys deleted. Mechanism: the 1:1 scan makes A's reference shape unshippable.
- **D2 — `units`/`repairs` maps on the batch skill.** Both positions agree; confirmed required, not optional: dev-build-astro and test-audit-technical-seo each have two batch skills with disjoint unit sets, and design-create-components maps 16 write-content unit types onto one subroutine (`prep/content-shape-extraction`). A per-batch-skill map is the only shape that covers all ten.
- **D3 — Naming.** A used shipped names plus short derivations; B used longer `<prefix>-<verb>-<object>-batch` forms. Resolution: shipped names where they exist (`write-batch`, `design-compose-batch`, `dev-extract-batch`, `dev-assemble-batch` — recorded in INTAKE.md F15/A66-A76); subroutine basename for the rest: `design-shape-extraction-batch`, `design-variant-batch`, `test-meta-tag-batch`, `test-schema-batch`, `test-check-batch`, `arch-template-build-batch`. Basename is the most self-describing rule and matches the `<prefix>-<verb>-batch` pattern where the subroutine name is the verb phrase.
- **D4 — `Route: whole-skill` in the log.** Agreed; B's reasoning is the correct one: `local-plan` ids resolve against the batch skill's own (nonexistent) `subroutines/` dir, so `whole-skill` is the only valid form. `Turns:` is contract-only, no hook validates it.
- **D5 — `manifest-enforcement.ts` dead `batch/*` branch.** Both positions independently reached the same call: delete the dead branch and reduce/delete `test-manifest-enforcement-batch.ts`, flagged as outside the brief's named surfaces. Agreement stands; the plan records it as a deliberate scope note for review.
- **D6 — `replay-injection.sh` must learn batch mode.** B caught what A implied but did not state: criterion 3 runs replay-injection against the new skills, so its declared-set computation must reproduce the batch-mode path (units map filtered by handoff unit types, repairs by kind). Added to the plan surface.

## New risk B surfaced that A missed

- **R-B1 — Blueprint-mode batch handoffs are blocked today, not merely unrouted.** `resolveBlueprintPhase` errors `skill-not-allowed-in-phase` when `phase.skill !== handoff.skill`, and `make-batch-handoffs.sh` always emits `mode: blueprint` with the parent's phase name. Until blueprint-phase-split lands, generated batch handoffs fail schema validation. Verified at validate-handoff-schema.ts:199. This is a recorded limitation, not new hook work: the design already scopes this leaf's verification to fixtures and replay-injection, and blueprint wiring is blueprint-phase-split's owned surface. The plan must state plainly that live dispatch is impossible in the interim.

## No remaining disagreement

Both positions converge on: ten thin forked skills, one extended `inject-context.ts` batch mode, no `subroutines/`/`routes:`/`parallelizable`/`unit_execution`/`lane` on batch skills, two-turn task, `Route:`/`Turns:` log lines, `parallel_max: 2` everywhere, validator rewrite dropping batch-input requirements, and deletion of `subroutines/batch/*`, `batch-writer-base.md`, `_example-batch.md`, and old-lane markers.
