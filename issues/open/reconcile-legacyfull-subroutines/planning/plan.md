# Planning Brief

Imported from portable seed: `issues/open/legacy-full-contradicts-blueprint-subroutines.md`

## User Intent Snapshot

- Requested change: Repair the contract-level contradiction where `validateBlueprintContinuity` requires `handoff.subroutines` to byte-match the blueprint phase declaration while the `library-injection` rule blocks any non-empty `handoff.subroutines` for `legacy_full` skills, making blueprint-mode dispatch structurally impossible for those phases.
- Outcome sought: Every blueprint phase that declares `subroutines:` and references a `legacy_full` skill dispatches cleanly through the canonical blueprint-mode lane with phase continuity, sequencing, and checkpoint enforcement intact.
- Why this matters now: The operator hit a hard deadlock dispatching phase `information-architecture` of `national-brand-website` and was forced into a direct-mode workaround that strips exactly the protections blueprint mode exists to provide. A live scan in this pass shows the same deadlock latent in ~50 phase/skill pairs across 8 blueprints.
- Constraints and exclusions: One definition of `subroutines` across enforcement layers; fail at ship/update time rather than at the consumer's dispatch when contracts are incoherent. See `## Constraints And Exclusions`.
- Decision trigger: Operator answers to the planning grill (repair direction, coherence-gate scope, migration non-goal) lock the direction; consultants then take independent positions.

## Observed Symptom

Dispatch of a blueprint phase whose skill declares `context_loading.mode: legacy_full` and whose phase declares `subroutines:` is blocked both ways:

- With `subroutines` carried (matching the blueprint): `[library-injection][BLOCK][library-mode-mismatch-plural] Cannot inject libraries for arch-create-ia: legacy_full context loading cannot be combined with selected subroutines: ...`
- With `subroutines` omitted: `validateBlueprintContinuity` emits `phase-subroutines-not-carried: blueprint phase declares subroutines but handoff.subroutines is omitted or empty`.

The only working lane observed (consumer repo, 2026-07-16) was direct mode with `blueprint: null`, `phase: null`, no subroutines — stripping phase continuity, checkpoint context, and sequence protection.

## Expected Behavior

A blueprint phase whose skill declares `context_loading.mode: legacy_full` is either (a) forbidden from declaring subroutines at blueprint-authoring/ship time (validated when the blueprint/skill pair ships), or (b) dispatchable with its declared subroutines, with library injection treating blueprint-carried subroutines as process structure rather than a targeted-load selection. The seed recommends one definition of `subroutines` plus a ship-time coherence check that fails the factory update, not the consumer's dispatch.

## Violated Intent / Broken Systemic Contract

Cross-layer contract coherence. `subroutines` means two different things to two unforgeable enforcement layers:

- Process structure to carry: `validateBlueprintContinuity` (`.claude/hooks/validation/validate-handoff-schema.ts:151-194`) requires `handoff.subroutines` to byte-match the blueprint phase declaration (`phase-subroutines-not-carried`, length/order/entry mismatch errors).
- Targeted-load selection to forbid: the `library-injection` rule (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:149-157`, `library-mode-mismatch-plural`) blocks any non-empty `handoff.subroutines` when the skill's context-loading contract is `legacy_full`.

Their intersection is empty. The documented contract sides with carrying: `.claude/workflow/skill-shape-contract.md:113,119` mandates the orchestrator carry a non-empty blueprint `subroutines:` array verbatim into the first spawn handoff, and every doc description of `legacy_full` (`.claude/workflow/orchestrator/handoff-schema.md:302`, `.claude/workflow/guides/skill-partitioning-migration.md`) defines it purely as a library-loading mode, never as a subroutine-dispatch prohibition.

## Scope Of The Problem (Grounded)

Live scan of this repo in the materializing pass (2026-07-16):

- The `library-mode-mismatch-plural` block fires only when the skill has `libraries.required` entries — `getSkillContextLoadingContract` returns `null` when `libraries.length === 0` (`.claude/hooks/infrastructure/skill-registry.ts:394-403`) — so the deadlocked set is legacy_full skills *with* required libraries.
- Ten such skills are referenced with declared `subroutines:` by blueprint phases: `arch-create-ia`, `test-audit-technical-seo`, `test-content-quality`, `design-create-mockup`, `test-audit-design-impeccable`, `design-create-components`, `arch-create-analytics-config`, `write-draft-landing-copy`, `test-audit-journey-strategy`, `dev-build-astro`. All ten verified to carry `libraries.required` with `default_load` entries.
- ~50 deadlocked (blueprint, phase) pairs across 8 blueprints: `national-brand-website`, `local-business-website`, `ecommerce-website`, `technical-seo-fix` (website); `advertising-landing-page` (landing-pages); `satellite-network`, `technical-seo-audit` (seo); `journey-strategy-audit` (strategy).
- Nothing validates blueprint↔skill contract coherence at update time; `admin-factory-update` reconciliation reports CLEAN while the next blueprint-phase dispatch deadlocks.

Target surfaces:

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (`library-mode-mismatch-plural` under `legacy_full`).
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateBlueprintContinuity`).
- `.claude/hooks/infrastructure/skill-registry.ts` (`getSkillContextLoadingContract` null-when-no-libraries nuance).
- Potentially `admin-factory-update` / `admin-apply-framework-update` (ship-time coherence gate, pending grill answer).
- `.claude/workflow/skill-shape-contract.md` and `.claude/workflow/orchestrator/handoff-schema.md` (vocabulary owners; update if semantics change).

## Non-Goals

- No redesign of the subroutine dispatch contract itself (`skill-shape-contract.md` verbatim-carry semantics stay).
- No consumer-repo edits: restoring the consumer blueprint's removed `subroutines:` list happens downstream once the upstream repair ships.
- (Pending grill) Migration of legacy_full skills to `conditional` targeted loading.

## Deliverables

- Repaired enforcement so the two hooks impose compatible conditions on `handoff.subroutines` (direction per grill answer).
- Regression coverage for the legacy_full + blueprint-carried-subroutines dispatch case in the hook test suite.
- (Pending grill) Ship-time blueprint↔skill coherence check wired into the factory-update lane.
- Doc updates in the vocabulary owners if `subroutines` semantics are clarified.

## Inputs Reviewed

- Seed report: `issues/open/legacy-full-contradicts-blueprint-subroutines.md` (also lifecycle `seed_path`).
- Live surfaces listed under `## Grounding Anchors`.

## Findings

- The contradiction is confirmed in live code exactly as the seed asserts; both error paths were read in this pass.
- The docs never authorize the injection rule's prohibition; `legacy_full` is documented solely as "inject every `default_load: true` library into each worker." This strongly suggests the injection-side block is the incoherent layer, but the direction remains an operator decision.
- Blast radius is far wider than the seed's single observed pair: ~50 phase/skill pairs across 8 blueprints deadlock on first spawn.
- Skills without `libraries.required` never hit the block even under `legacy_full` (contract resolves to null), so any repair must key on the documented mode semantics, not on the accidental presence of a libraries block.

## Decision Framing

1. Repair direction: make library injection accept blueprint-carried subroutines under `legacy_full` (docs-aligned), forbid subroutines for legacy_full skills at authoring/ship time (requires stripping ~50 declarations or migrating 10 skills), or both (accept at dispatch + coherence gate at ship time). — resolved via grill.
2. Coherence-gate scope: whether a ship-time blueprint↔skill coherence check joins this issue's scope or becomes a follow-up. — resolved via grill.
3. Skill migration: whether flipping any legacy_full skill (e.g. mid-migration `arch-create-ia`) to `conditional` is in scope. — resolved via grill.

## Detailed Checklist

- [ ] Lock repair direction from grill answers and record it in `## Decision Framing` as settled.
- [ ] Repair workstream (shape depends on direction):
  - [ ] `library-injection.ts`: adjust the `legacy_full` branch so blueprint-carried subroutines and library injection compose per the locked direction.
  - [ ] `validate-handoff-schema.ts`: confirm `validateBlueprintContinuity` needs no change under the locked direction (or adjust if direction (a)).
  - [ ] Preserve `library-default-load-required` and fail-closed missing-library behavior.
- [ ] Coherence-gate workstream (if in scope): ship-time check that for every blueprint phase, the referenced skill's `context_loading.mode` admits the phase's declared subroutine shape; fails factory update, not dispatch.
- [ ] Regression coverage:
  - [ ] Fixture: legacy_full skill with `libraries.required` + blueprint phase declaring subroutines → dispatch passes both hooks.
  - [ ] Fixture: existing legacy_full behaviors (no subroutines, default_load enforcement) unchanged.
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] Doc workstream: update `skill-shape-contract.md` / `handoff-schema.md` only where the locked direction changes stated semantics.
- [ ] Preservation constraints: direct-mode dispatch semantics unchanged; `conditional` mode load-set selection unchanged; subroutine ID validation unchanged.

## Acceptance Criteria

- A blueprint-mode handoff for a `legacy_full` + `libraries.required` skill whose phase declares `subroutines:` passes both `validateBlueprintContinuity` and `library-injection` (or, under direction (a), is rejected at ship time with the blueprint updated — per locked direction).
- No regression in existing hook test suites; `hooks:verify` green.
- The previously blocked dispatch shape (seed evidence: `arch-create-ia`, seven subroutines, blueprint mode) is demonstrably dispatchable in a fixture.

## Done Means

A blueprint phase declaring subroutines for a legacy_full skill dispatches through blueprint mode without contradiction between the two enforcement layers, with regression fixtures locking the repaired contract.

## Grounding Anchors

- `.claude/docs/reference-index.md` — first lookup surface (read, partial: Skills/Workflow/Hooks rows relevant to this issue; remainder untouched).
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` — carries the `library-mode-mismatch-plural` block (confirmed at lines 149-157).
- `.claude/hooks/validation/validate-handoff-schema.ts` — carries `validateBlueprintContinuity` and `phase-subroutines-not-carried` (confirmed at lines 151-194).
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillContextLoadingContract` returns null without `libraries.required` (confirmed at lines 394-403).
- `.claude/skills/arch-create-ia/SKILL.md` — `context_loading.mode: legacy_full` (confirmed at line 96) with populated `subroutines/` tree on disk.
- `.claude/workspaces/website/blueprints/national-brand-website.md` — `information-architecture` phase declares seven subroutines (confirmed at lines 17-27).
- `.claude/workflow/skill-shape-contract.md` — vocabulary owner; mandates verbatim carry of blueprint `subroutines:` (confirmed at lines 113, 119).
- `.claude/workflow/orchestrator/handoff-schema.md` — documents `legacy_full` as pure library-loading behavior (line 302).
- `.claude/workflow/guides/skill-partitioning-migration.md` — documents `legacy_full` + `default_load: true` as the every-worker loading pattern.
- All eight blueprint files under `.claude/workspaces/*/blueprints/` — scanned for phase `subroutines:` × skill mode pairs in this pass.

## Doc/Code Tensions

- `skill-shape-contract.md:113,119` mandates the orchestrator carry blueprint `subroutines:` verbatim into the first spawn handoff, while `library-injection.ts:152-157` blocks exactly that carry for legacy_full skills with required libraries. The docs side with the continuity validator; the injection rule's prohibition appears in no configured doc. This tension is the issue itself.
- Seed scope understated: the seed names one confirmed pair and flags three same-blueprint phases as "same risk if their skills are legacy_full"; the live scan confirms ~50 deadlocked pairs across 8 blueprints and 10 skills.
- Seed's implicit assumption that `legacy_full` alone triggers the block is imprecise: skills without `libraries.required` resolve to a null contract and never hit it (`skill-registry.ts:403`).

## Addendum Log

- 2026-07-16: Imported from portable seed `issues/open/legacy-full-contradicts-blueprint-subroutines.md`; slug shortened to `reconcile-legacyfull-subroutines`.
