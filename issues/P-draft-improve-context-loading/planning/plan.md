# Planning Brief

## User Intent Snapshot

**Requested change:** Improve context loading for skill workers so large skills do not inject every library on every run, while making underloading structurally impossible.

**Outcome sought:** A framework-level plan for progressive, enforceable context loading that covers every existing skill and future framework-generated skills, subroutines, blueprints, and phase definitions.

**Why this matters now:** The current `default_load: true` model is reliable but heavy. Large skills such as `dev-build-astro` inject many libraries even for narrow subroutine work. The user wants the orchestration gain without regressing quality by starving workers of required methodology.

**Constraints and exclusions:** Do not increase user mental model. Do not rely on agent discretion to decide what to read. Do not make required methodology optional. Do not silently guess. Do not underload. Preserve fail-closed behavior.

**Decision trigger:** Planning should decide the safest contract, enforcement strategy, and migration path for conditional context loading before any implementation work begins.

## Scope

This issue covers framework-owned context-loading behavior for Tamdoma skill execution:

- The `library-injection` hook and supporting skill-registry contract surfaces.
- Skill frontmatter/schema for library loading metadata.
- Existing skill manifests and library declarations.
- Subroutine-aware loading for skills that dispatch by `handoff.subroutine`.
- Verification and scan scripts that prove every skill is classified.
- Meta-skills and templates that create or update skills, subroutines, blueprints, and phase definitions.
- Documentation/runbooks that tell the orchestrator what context loading guarantees now mean.

## Non-Goals

- Do not remove the Task-based injectable spawn envelope.
- Do not make users choose libraries.
- Do not migrate every skill to conditional loading in one risky step.
- Do not replace hook enforcement with instructions inside SKILL.md.
- Do not use confidence scoring, semantic guessing, or "best effort" loading.
- Do not allow a conditional-loading skill to run if the target load set is unknown.

## Deliverables

- A planning decision for a context-loading contract that supports both legacy full-load and explicit conditional-load modes.
- A complete skill coverage requirement: every current skill must be either intentionally legacy/full-load or explicitly conditional-load capable.
- A meta-skill enforcement requirement for `meta-create-skill`, `meta-update-skill-subroutines`, `meta-create-blueprint`, and related templates/guides.
- A verification strategy that detects underloading before runtime and blocks unknown load sets at runtime.
- A migration strategy that preserves current behavior until a skill has explicit coverage and tests.

## Inputs Reviewed

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`
- `.claude/hooks/infrastructure/skill-registry.ts`
- `.claude/hooks/tests/scan-default-load-presence.ts`
- `.claude/hooks/tests/test-library-default-load-enforcement.ts`
- `.claude/schemas/skill.schema.yaml`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/skills/_template/SKILL.md`
- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/_shared/subroutines/loading/kit-quickref.md`
- Existing skill inventory summarized from `.claude/skills/*/SKILL.md`

## Findings

- The current injection rule is intentionally reliable: it injects all `libraries.required[]` entries marked `default_load: true` into the Task prompt and fails closed when a required library file cannot be read.
- The current scanner enforces that every `libraries.required[]` entry declares `default_load: true`.
- The current skill schema describes libraries as deep references and `default_load` as sticky methodology, but does not support target-specific load contracts.
- Several large or partitioned skills carry multiple default-loaded libraries. `dev-build-astro` currently has 12 default-load libraries and internal subroutine routing.
- Existing meta-skill instructions still tell new skills and subroutines to mark crucial methodology with `default_load: true`, which would keep future work on the current all-or-nothing path unless updated.
- Some shared loading docs already describe quickref/default context and on-demand libraries, but the hook currently loads all default-load required libraries at spawn time.

## Decision Framing

The core decision is not whether to load less context. The decision is how to load less while preserving the current reliability guarantee.

The safe planning posture is:

- Legacy skills continue to receive the full default-load bundle.
- Conditional loading is opt-in per skill only after the skill has an explicit context contract.
- Every existing skill must be classified so there are no invisible gaps.
- A conditional skill must have complete target coverage for every supported execution target.
- Runtime must fail closed when a conditional skill receives a target with no load contract.
- Verification must prove no library has been demoted from full-load unless every target that needs it declares it.

## Detailed Checklist

### Workstream 1: Define The Context Contract

- [ ] Decide the exact schema shape for context loading metadata.
- [ ] The schema must represent an always-loaded core.
- [ ] The schema must represent target-specific libraries for subroutines.
- [ ] The schema must represent the full-skill/default target when no subroutine is present.
- [ ] The schema must preserve `libraries.force_load` as an explicit handoff-level additive path.
- [ ] The schema must support an explicit legacy/full-load classification for unmigrated skills.
- [ ] The schema must make unknown conditional targets invalid, not permissive.
- [ ] The schema must keep principles loading separate from optional optimization; category principles remain mandatory.
- [ ] The schema must avoid user-facing choices or new operator commands.

### Workstream 2: Cover Every Existing Skill

- [ ] Inventory every `.claude/skills/*/SKILL.md`, excluding templates where appropriate.
- [ ] For every skill, record one of: legacy full-load, conditional-load candidate, or no libraries to load.
- [ ] For every skill with `libraries.required`, verify every library is intentionally assigned to either always-load or one or more execution targets before it can be demoted.
- [ ] For every skill with `unit_execution`, verify batch/unit/prep subroutine load coverage.
- [ ] For every skill with `parallel_mode: internal`, verify internal subroutine/phase load coverage.
- [ ] For skills without subroutines, preserve full-load behavior unless a full-skill context contract exists.
- [ ] Produce a coverage artifact or scanner output that lists every skill and its classification.
- [ ] Make verification fail if any non-template skill is unclassified.

### Workstream 3: Prevent Underloading

- [ ] Add static validation that conditional-load skills have target coverage for every advertised subroutine.
- [ ] Add static validation that every required library appears in at least one load target or is explicitly unused/retired.
- [ ] Add static validation that every referenced library path exists.
- [ ] Add runtime validation that blocks conditional execution when `handoff.subroutine` has no load set.
- [ ] Add runtime validation that blocks when a conditional target references a missing library.
- [ ] Add runtime trace output showing skill, subroutine/full target, loaded libraries, loading source, and principles.
- [ ] Add tests that prove legacy skills still inject the same libraries as before.
- [ ] Add tests that prove a migrated skill loads only the target set plus always-load plus force-load.
- [ ] Add tests that prove unknown target/subroutine blocks instead of falling back.
- [ ] Add tests that prove `force_load` remains additive and cannot suppress required context.

### Workstream 4: Update Framework Creation Surfaces

- [ ] Update `meta-create-skill` so generated skills include the new context-loading contract or an explicit legacy/full-load classification.
- [ ] Update `meta-create-skill` templates so library examples do not duplicate `default_load` and do not imply every crucial library must be globally loaded forever.
- [ ] Update `meta-update-skill-subroutines` so new subroutines require context/load bindings when the target skill is conditional-load capable.
- [ ] Update the subroutine spec template to include required context bindings.
- [ ] Update `meta-create-blueprint` so blueprint phase/subroutine catalogs preserve enough target information for the orchestrator and hooks to select the right context contract.
- [ ] Update blueprint guidance so phase creation cannot imply a subroutine target that lacks a load contract.
- [ ] Update framework guides that still say crucial methodology must always be `default_load: true`.

### Workstream 5: Hook And Registry Design

- [ ] Extend skill registry helpers to expose context-loading metadata without reading full skill bodies repeatedly.
- [ ] Update `library-injection` so legacy/full-load skills keep current behavior.
- [ ] Update `library-injection` so conditional skills compute load sets from handoff skill plus target.
- [ ] Preserve idempotent injection markers.
- [ ] Preserve fail-closed missing-file behavior.
- [ ] Preserve category principles injection.
- [ ] Preserve `handoff.libraries.force_load` additive behavior.
- [ ] Make notices and traces structured enough to debug a bad load set.

### Workstream 6: Verification And Rollout

- [ ] Update or replace `scan-default-load-presence.ts` so it validates the new contract instead of forcing every required library to be default-loaded.
- [ ] Update `test-library-default-load-enforcement.ts` to include legacy and conditional cases.
- [ ] Add a full skill coverage scan to `hooks:verify` or an equivalent verification path.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.
- [ ] Record any intentionally deferred skill migrations as explicit classifications, not as omissions.

## Acceptance Criteria

- No existing non-template skill is left unclassified by the context-loading scanner.
- Legacy/full-load skills continue to inject the same libraries they inject today.
- Conditional-load skills cannot execute an unknown target.
- Conditional-load skills cannot omit a required library unless that library has been explicitly retired or moved out of the required contract.
- The hook emits a trace of what was loaded and why.
- `force_load` remains additive and never subtracts required context.
- Meta-skills and templates create context-loading metadata for future skills and subroutines.
- Blueprint/phase creation cannot introduce callable subroutine targets without context-loading coverage.
- Verification covers all skills and fails closed on missing classifications, missing files, incomplete target coverage, and unknown conditional targets.

## Done Means

Planning is complete when both consultant positions and rebuttals have judged the contract shape, migration path, underloading protections, all-skill coverage, and meta-skill enforcement. The resulting implementation plan must be specific enough to execute without reopening the core design decision.

## Addendum Log

- Created from user request to plan improvement #3 as a consult issue with Codex's independent position, full skill coverage, no underloading, and meta-skill enforcement.
