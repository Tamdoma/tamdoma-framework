# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `05-authoring`
Issue root: `issues/open/extension-system/05-authoring/08s-meta-create-extension/`
Execution mode: sequential (single-leaf authoring phase)
Dependency barrier: `04-integration` merged so the proven fixture is the acceptance target.

## User Intent Snapshot

Requested change: Build the `meta-create-extension` authoring skill that authors the extension definition itself - the inserted phase list referencing existing skills plus the contribution map - with skill sufficiency analysis routing every skill-side gap to the meta skill that owns it.

Outcome sought: An operator with an extension intent ("clients keep asking for a CMS option") runs one skill that plans the phase list, checks that every referenced skill and every contributed consumer-skill subroutine actually exists, halts with a routed sufficiency report when something is missing ("run meta-create-skill for dev-build-wordpress first"), and scaffolds a schema-valid definition that passes all four verify gates without hand-editing.

Why this matters now: Hand-authoring an extension requires manually coordinating the registry definition, skill availability, consumer-skill subroutines, and Phase Contracts rows with nothing checking sufficiency. The operator named this coordination pain explicitly during the grill; with the mechanism proven (wave 04), automating authorship is the series' final deliverable.

Constraints and exclusions: This skill never authors skills - extensions are inserted phases that USE skills as building blocks (operator clarification, 2026-06-10); skill creation belongs to `meta-create-skill`, and consumer-skill subroutine changes land only through `meta-update-skill-subroutines` with its blocking Phase Contracts impact gate. No runtime mutation of skills at attach time. No changes to the runtime mechanism.

Decision trigger: Operator-locked decision 10 made this skill the final series leaf; the operator's mid-materialization clarification fixed its semantics (definition-authoring only, missing skills route to meta-create-skill). The integration barrier has lifted, so the fixture exists as the acceptance target.

## Observed Symptom

Authoring an extension by hand requires manually coordinating the registry definition, skill availability, consumer-skill subroutines, and Phase Contracts rows with nothing checking sufficiency or suggesting what goes where. The framework already solved this coordination problem at blueprint scale (`meta-create-blueprint`'s skill sufficiency analysis) but not at extension scale.

## Expected Behavior

The skill takes an extension intent and:

- plans the inserted phase list (referencing existing skills only) and the contribution map (referencing existing consumer-skill subroutines only),
- runs skill sufficiency analysis over the planned phases the way `meta-create-blueprint` already does for blueprints (pattern reuse, not output-shape copy),
- routes missing skills to `meta-create-skill` and missing consumer-skill integration subroutines to `meta-update-skill-subroutines`, halting with a routed sufficiency report rather than proceeding or improvising,
- scaffolds a schema-valid definition referencing only existing skills, complete enough to pass all four verify gates unedited.

## Scope Of The Leaf

- New `.claude/skills/meta-create-extension/` following the established meta-skill shape conventions (`.claude/workflow/skill-shape-contract.md`).
- Output is exactly two registry files per extension: `.claude/extensions/<id>/extension.yaml` (the manifest) and `.claude/extensions/<id>/extension.md` (rationale plus the `### Coverage` Phase Contracts table).
- Composition with the existing `meta-create-skill` and `meta-update-skill-subroutines` skills - routing and reporting, never inlining or auto-invoking their work.
- The acceptance run: regenerating a definition equivalent to the proven fixture extension that passes verify without hand-editing.
- No changes to the runtime mechanism (waves 01-03) and no skill authoring inside this skill.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill and the mid-materialization clarification (binding, not re-litigable in leaf planning):

- Decision 10: `meta-create-extension` composes with the existing `meta-update-skill-subroutines`; it is the final series leaf.
- Operator clarification (2026-06-10): extensions are inserted phases that use skills as building blocks; this skill authors the extension definition itself and never authors skills (`meta-create-skill` owns that); when a phase's skill does not exist the skill halts with a routed sufficiency report.
- Decision 5: skill-owned, extension-referenced subroutines; consumer-skill edits land only through `meta-update-skill-subroutines` and its blocking Phase Contracts impact gate; no runtime mutation of skills.
- Decision 11: authored output uses "extension" vocabulary exclusively.

## Cross-Leaf Dependencies

- Consumes from `01p-extension-schema`: the definition format and schema the scaffold must satisfy.
- Consumes from `05p-walk-composition`: the contribution validity rules - the authoring skill must propose only contributions the runtime would accept, or the authoring tool and the runtime disagree about what a valid extension is.
- Consumes from `06s-verify-gates`: the four checks as the unedited-output acceptance bar.
- Consumes from `07s-fixture-extension`: the proven fixture as the regeneration acceptance target.
- Provides to nothing downstream: this is the series' terminal leaf.

## Inputs Reviewed

- `.claude/extensions/fixture-extension-proof/extension.yaml` and `extension.md` - the regeneration target's exact shape.
- `.claude/skills/meta-create-blueprint/SKILL.md`, `subroutines/validation/skill-existence.md`, `subroutines/analysis/skill-gap.md` - the sufficiency-and-report-then-halt precedent.
- `.claude/skills/meta-update-skill-subroutines/SKILL.md` and `libraries/subroutine-spec-schema.md` - the owner of consumer-subroutine changes and its blocking Phase Contracts impact gate.
- `.claude/hooks/infrastructure/skill-registry.ts`, `subroutine-registry.ts`, `extension-registry.ts` - the live lookup surfaces.
- `.claude/hooks/tests/test-extension-verify-gates.ts` - the four verify gates and their fixtures.
- `.claude/workflow/orchestrator/extension-composition.md` - contribution merge and attach-point ownership.
- `.claude/schemas/extension.schema.yaml`; `.claude/docs/extensions.md` - the manifest field inventory and authoring vocabulary.

## Findings

Established by the planning grounding pass and confirmed by both consultants:

1. The precedent skill reports, it does not drive. `meta-create-blueprint` runs skill sufficiency analysis and emits a Skill Gap Analysis table, then returns `DONE`; it never invokes `meta-create-skill` itself. So the routed sufficiency report is report-and-halt, matching the brief's "advisory routing, never automatic creation" constraint.
2. The extension output is two files, not a blueprint manifest: `extension.yaml` (required fields `id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, `contributions`) plus `extension.md`. The real manifest field is `contributions[].subroutines` (not an invented `append_subroutines`).
3. The extension `extension.md` Phase Contracts use the `### Coverage` grammar (`produced_by | consumed_by` columns), parsed by `parseCoverageOnlyPhaseContracts` / `phase-contracts-coverage.ts` - NOT the blueprint Blocking/Advisory/`enforced_by` grammar. Emitting the blueprint grammar fails the `phase-contracts` gate.
4. Phase-skill existence is an uncovered verify gate. The four gates are `attach-point`, `extension-schema`, `phase-contracts`, `subroutine`; none independently proves that each `phases[].skill` directory exists. A manifest naming a non-existent phase skill can pass `framework:verify` on shape while being unbuildable. This is the load-bearing justification for the authoring-time sufficiency stage - the check exists because the verifier will not catch it. Codex grounded this against `skill-registry.ts` (a checked run resolved `test-verify` and rejected `definitely-missing-skill`); implementation must re-confirm the negative against `extension-registry.ts` before treating the authoring check as a true gate rather than a convenience.
5. Skill-existence lookup is one mechanism, not two. `skill-registry.ts` is "catalog-only" in the sense of no semantic scoring, not non-disk-backed: `findSkillFiles` catalogs a skill only when `fs.existsSync(<prefix>-<name>/SKILL.md)` holds, and the `manifest` CLI exits non-zero on a miss. So `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` IS the on-disk `SKILL.md` path-contract check; the registry-or-Glob disjunction collapses to one authoritative gate. The 5s TTL cache is per-process and irrelevant to a one-shot CLI invocation. The `validation/skill-existence.md` Glob is demoted to pattern precedent only.
6. Contribution sufficiency is authoring-time stricter than the verify gate. The `subroutine` gate only validates `contributions[].subroutines` against blueprints that already attach the extension via `extension_points[]`. At authoring time no blueprint has attached the extension yet, so the skill must validate contributions read-only against the operator-named candidate target blueprint, using the same Contribution Merge + Merged-Array Validation rules the runtime applies - otherwise a contribution is unverifiable until attach.
7. Attach-point ownership sits with the blueprint, not the extension. The `attach-point` gate operates on the blueprint's `extension_points[]` (owned by `02p-blueprint-attach-fields`), derived at runtime and never persisted. This skill authors the definition only and reports the required `extension_points` wiring as a routed operator next-step; it never edits blueprints.

## Judge Synthesis

Both consultants landed on the same design and, after one operator-requested deeper-debate round, agree on every implementation detail. The synthesis is therefore a merge, not a tie-break.

- Shared center (no disagreement): definition-only output (`extension.yaml` + `extension.md`); sufficiency analysis borrowed from `meta-create-blueprint` as a pattern, not an output shape; report-and-halt routing rather than auto-mutation; the extension `### Coverage` grammar over blueprint Blocking/Advisory tables; `fixture-extension-proof` as the regeneration acceptance target; no duplicate hand-authoring guide because `.claude/docs/extensions.md` already owns the vocabulary.
- Codex contributed the concrete artifacts the merged brief adopts: the structured per-gap report-row schema, the spec-skeleton handoff for a missing consumer subroutine, and the explicit "phase-skill existence is an uncovered gate" rationale.
- Claude contributed two precision deltas Codex accepted in the deeper round: "named candidate target blueprint" replaces "selected attaching blueprint" (there is no selection at authoring time), and `skill-registry.ts manifest` is named as the single authoritative skill-existence gate (it already encompasses the `SKILL.md` path contract), dropping the redundant Glob step.
- The one bounded guardrail folded in over the raw Codex proposal: the spec skeleton is advisory input the operator carries into `meta-update-skill-subroutines`, never a pre-applied edit and never a pre-emption of that skill's blocking Phase Contracts impact gate.

## Decision

Build `meta-create-extension` as a definition-only meta skill with a five-stage authoring contract:

1. Intent normalization: convert the operator's extension idea into an extension id, short description, insertion goal, the named candidate target blueprint(s) supplied as context, inserted phase candidates, and target-phase contribution candidates. Extension vocabulary only.
2. Sufficiency analysis: validate every `phases[].skill` via `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` (the single authoritative skill-existence gate); validate every `phases[].subroutines[]` and `contributions[].subroutines[]` via the two-segment `subroutines/<partition>/<name>.md` path contract on `subroutine-registry.ts`; resolve every `contributions[].target_phase` against the named candidate target blueprint and validate the contributed subroutine against that target phase's skill, using the runtime's Contribution Merge + Merged-Array Validation rules.
3. Routed halt reporting: on any gap, emit a structured report - one row per blocking gap with `gap_kind`, `extension_field`, `phase_or_target`, `referenced_skill`, `referenced_subroutine`, `resolved_path`, `owner_skill_to_run`, `reason`, `suggested_next_input` - and HALT. Missing phase skill routes to `meta-create-skill` (row `resolved_path` from the failed manifest lookup). Missing consumer subroutine routes to `meta-update-skill-subroutines` and carries a fill-ready subroutine spec skeleton as advisory input only. The skill never auto-invokes either owner skill and never scaffolds placeholder skills.
4. Definition writing (only on clean sufficiency): write `extension.yaml` inside the existing `extension.schema.yaml` field inventory and `extension.md` with rationale plus the extension-local `## Phase Contracts` `### Coverage` table (`produced_by | consumed_by` rows for each extension-internal phase boundary). Report required blueprint `extension_points[]` wiring as an operator next-step; do not edit blueprints.
5. Verification: run the focused gate `bun .claude/hooks/tests/test-extension-verify-gates.ts` first, then `bun run framework:verify` only if the implementation touches framework-wide surfaces.

No decision fork remains for the operator. This brief is ready to approve for implementation planning.

## Detailed Checklist

### Skill scaffold

- [ ] Create `.claude/skills/meta-create-extension/` per the skill shape contract (`.claude/workflow/skill-shape-contract.md`): partitioned subroutines, `SKILL.md` dispatch, handoff-v1 input, extension-only vocabulary (Decision 11).
- [ ] Skill inputs include the operator's extension intent and the named candidate target blueprint(s) so contributions can be validated at authoring time.
- [ ] State the hard rule in `SKILL.md`: this skill never writes skill folders and never edits a consumer skill; the only path to consumer-subroutine change is a routed handoff to `meta-update-skill-subroutines`.

### Sufficiency stage

- [ ] Phase-skill existence: validate every `phases[].skill` via `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>`; treat non-zero exit as the missing-skill signal. Do not duplicate the older `validation/skill-existence.md` Glob - cite it only as pattern precedent.
- [ ] Implementation must first confirm against `.claude/hooks/infrastructure/extension-registry.ts` that the verifier does not already prove phase-skill existence; if it does, demote this check to a convenience rather than a true gate.
- [ ] Phase-subroutine existence: validate every `phases[].subroutines[]` with the two-segment dispatcher path rule via `subroutine-registry.ts`.
- [ ] Contribution sufficiency: resolve each `contributions[].target_phase` against the named candidate target blueprint, then validate each `contributions[].subroutines[]` against that target phase's skill, read-only, using the runtime Contribution Merge + Merged-Array Validation rules (`.claude/workflow/orchestrator/extension-composition.md`).

### Routed report + halt

- [ ] Emit the structured per-gap report rows (`gap_kind`, `extension_field`, `phase_or_target`, `referenced_skill`, `referenced_subroutine`, `resolved_path`, `owner_skill_to_run`, `reason`, `suggested_next_input`).
- [ ] Missing phase skill: route to `meta-create-skill`; never scaffold a placeholder skill.
- [ ] Missing consumer subroutine: route to `meta-update-skill-subroutines` with a fill-ready spec skeleton (`libraries/subroutine-spec-schema.md`) as advisory input only - never a pre-applied edit, never a pre-emption of that skill's blocking Phase Contracts impact gate (Decision 5).
- [ ] HALT before any definition write whenever a gap exists; record where the in-progress definition is left.

### Definition writing (clean sufficiency only)

- [ ] Write `.claude/extensions/<id>/extension.yaml` schema-valid against `.claude/schemas/extension.schema.yaml` (`id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, `contributions`; use the real `contributions[].subroutines` field).
- [ ] Write `.claude/extensions/<id>/extension.md` with rationale plus the `## Phase Contracts` `### Coverage` table (`produced_by | consumed_by` rows) for every extension-internal phase boundary - never the blueprint Blocking/Advisory/`enforced_by` grammar.
- [ ] Report required `extension_points[]` wiring into the target blueprint as an operator next-step; do not edit blueprints.

### Verification and regression

- [ ] Output passes the focused gate `bun .claude/hooks/tests/test-extension-verify-gates.ts` (`extension-schema`, `phase-contracts`, `subroutine`, and `attach-point` once the blueprint is wired) unedited.
- [ ] Run `bun run framework:verify` only if the implementation touches framework-wide surfaces (`package.json`).
- [ ] Acceptance run: regenerate a definition equivalent to `.claude/extensions/fixture-extension-proof/` and confirm it passes verify without hand-editing.

### Preservation constraints

- [ ] No runtime mutation of any skill at attach time; no change to the waves 01-03 mechanism.
- [ ] No duplicate hand-authoring guide; `.claude/docs/extensions.md` remains the authoring reference.
- [ ] Series-slug, blueprint ownership, and attach-point boundaries left exactly as the prior waves established them.

## Acceptance Criteria

- [ ] `.claude/skills/meta-create-extension/` exists following the meta-skill shape conventions.
- [ ] Sufficiency pass covers planned phases (skill existence via `skill-registry.ts manifest`), phase subroutines, and contributions (consumer-skill subroutine existence on disk against the named candidate target blueprint).
- [ ] Missing skill: the skill halts with a structured routed report naming `meta-create-skill` and the missing skill; it never scaffolds placeholder skills.
- [ ] Missing consumer subroutine: routed through `meta-update-skill-subroutines` with a fill-ready spec skeleton and its Phase Contracts impact gate intact; this skill never edits a consumer skill directly.
- [ ] Clean-sufficiency output is schema-valid and emits the `### Coverage` grammar, passing all four verify gates without hand-editing.
- [ ] Acceptance run: the skill regenerates a definition equivalent to the proven fixture extension.
- [ ] The skill performs no runtime mutation of any skill and no change to the waves 01-03 mechanism.

## Constraints And Exclusions

Depends on every prior wave, never authors skills itself (meta-create-skill owns that), performs no runtime mutation of skills at attach time, and uses the fixture extension as the acceptance target. Suggestion output is advisory routing, never automatic creation - the operator stays the decision-maker on every skill-side artifact. The spec skeleton in a routed report is advisory input only and must not pre-empt the `meta-update-skill-subroutines` blocking Phase Contracts impact gate.

## Done Means

The operator can run one skill that plans an extension's phases and contributions, halts with a routed structured report when any referenced skill or consumer subroutine is missing, and on clean sufficiency scaffolds a two-file `extension.yaml` + `extension.md` definition that passes all four verify gates unedited and regenerates the proven fixture.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/extensions.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/workflow/orchestrator/extension-composition.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/schemas/extension.schema.yaml`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/meta-create-blueprint/subroutines/validation/skill-existence.md`
- `.claude/skills/meta-create-blueprint/subroutines/analysis/skill-gap.md`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`
- `.claude/hooks/infrastructure/skill-registry.ts`
- `.claude/hooks/infrastructure/subroutine-registry.ts`
- `.claude/hooks/infrastructure/extension-registry.ts`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/hooks/tests/test-extension-verify-gates.ts`
- `.claude/extensions/fixture-extension-proof/extension.yaml`
- `.claude/extensions/fixture-extension-proof/extension.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `skill-registry.ts` "catalog-only" label resolved: it means no semantic matching/scoring, not non-disk-backed. The `manifest` CLI is disk-backed (`fs.existsSync(<prefix>-<name>/SKILL.md)`) and is the authoritative skill-existence check. (Confirmed against `.claude/hooks/infrastructure/skill-registry.ts`.)
- Open at implementation: whether the extension verifier independently proves `phases[].skill` directory existence. Both consultants assert it does not (the four gates are `attach-point`, `extension-schema`, `phase-contracts`, `subroutine`); implementation must re-confirm the negative against `.claude/hooks/infrastructure/extension-registry.ts` before treating the authoring-time phase-skill check as a true gate.

## Addendum Log

- 2026-06-10: Planning brief materialized from the parent seed during series materialization.
- 2026-06-15: Planning synthesis written. Both consultants converged on a definition-only skill with a five-stage authoring contract (intent normalization, sufficiency analysis, routed halt reporting, definition writing, verification). Merged in Codex's structured per-gap report-row schema, the bounded spec-skeleton handoff, and the uncovered-phase-skill-gate rationale; adopted Claude's "named candidate target blueprint" wording and `skill-registry.ts manifest` as the single authoritative skill-existence gate (dropping the redundant Glob). No decision fork remains; brief awaits operator approval to begin implementation planning.
