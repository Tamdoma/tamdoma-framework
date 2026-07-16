# Planning Brief

Imported from portable seed: `issues/open/legacy-full-contradicts-blueprint-subroutines.md`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

- Requested change: Repair the contract-level contradiction where `validateBlueprintContinuity` requires `handoff.subroutines` to byte-match the blueprint phase declaration while the `library-injection` rule blocks any non-empty `handoff.subroutines` for `legacy_full` skills, making blueprint-mode dispatch structurally impossible for those phases.
- Outcome sought: Every blueprint phase that declares `subroutines:` and references a `legacy_full` skill dispatches cleanly through the canonical blueprint-mode lane with phase continuity, sequencing, and checkpoint enforcement intact.
- Why this matters now: The operator hit a hard deadlock dispatching phase `information-architecture` of `national-brand-website` and was forced into a direct-mode workaround that strips exactly the protections blueprint mode exists to provide. A live scan in this pass shows the same deadlock latent in ~50 phase/skill pairs across 8 blueprints.
- Constraints and exclusions: Operator locked the lowest-complexity repair: remove the injection-side prohibition only. No ship-time coherence gate, no skill loading-mode migrations, no blueprint edits in this issue.
- Decision trigger: Operator answered the planning grill on 2026-07-16 with "simplest solution"; both consultants wrote independent positions, one rebuttal round, and an operator-requested round-2 debate. All forks are closed; this brief is the synthesized decision.

## Observed Symptom

Dispatch of a blueprint phase whose skill declares `context_loading.mode: legacy_full` and whose phase declares `subroutines:` is blocked both ways:

- With `subroutines` carried (matching the blueprint): `[library-injection][BLOCK][library-mode-mismatch-plural] Cannot inject libraries for arch-create-ia: legacy_full context loading cannot be combined with selected subroutines: ...`
- With `subroutines` omitted: `validateBlueprintContinuity` emits `phase-subroutines-not-carried: blueprint phase declares subroutines but handoff.subroutines is omitted or empty`.

The only working lane observed (consumer repo, 2026-07-16) was direct mode with `blueprint: null`, `phase: null`, no subroutines — stripping phase continuity, checkpoint context, and sequence protection.

## Expected Behavior

A blueprint phase whose skill declares `context_loading.mode: legacy_full` is dispatchable with its declared subroutines: library injection treats blueprint-carried subroutines as process structure (owned by the skill-side dispatch contract) rather than a targeted-load selection, and injects the full `default_load` kit exactly as it does for a subroutine-less legacy_full dispatch. The seed also floated a ship-time coherence check; the operator excluded it from this issue (see `## Non-Goals`).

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

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (`library-mode-mismatch-plural` under `legacy_full`) — the only production file changed.
- `.claude/hooks/tests/test-library-injection.ts` and `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — the two existing test files that receive additive cases.
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateBlueprintContinuity`) — read-only confirmation surface; no change.
- `.claude/hooks/infrastructure/skill-registry.ts` (`getSkillContextLoadingContract` null-when-no-libraries nuance) — read-only; no change.
- `.claude/workflow/skill-shape-contract.md` and `.claude/workflow/orchestrator/handoff-schema.md` — vocabulary owners; both already describe the post-fix system, so no doc changes.

## Non-Goals

- No redesign of the subroutine dispatch contract itself (`skill-shape-contract.md` verbatim-carry semantics stay).
- No ship-time blueprint↔skill coherence gate in the factory-update lane (operator-excluded; candidate follow-up seed).
- No migration of any legacy_full skill to `conditional` targeted loading (including mid-migration `arch-create-ia`).
- No blueprint edits: all `subroutines:` declarations across the 8 blueprints stay as authored. The observed author-time overreach (e.g. `mapping/industry-verticals` pinned unconditionally while the skill gates it on a runtime B2B detection) is recorded in `## Findings` as follow-up material, not addressed here.
- No consumer-repo edits: restoring the consumer blueprint's removed `subroutines:` list happens downstream once the upstream repair ships.
- No change to `validateBlueprintContinuity`, `conditional`-mode load selection, `library-default-load-required`, or fail-closed missing-library behavior.
- No test-infrastructure refactoring: no exported invocation-builder helper, no new shared harness primitive, no new test file (both consultants converged on extending the two existing test files only).

## Deliverables

- `library-injection.ts` with the `library-mode-mismatch-plural` block removed: a non-empty `handoff.subroutines` on a legacy_full skill no longer blocks; the branch falls through to existing `default_load` enforcement and full-kit injection. The then-unused `selectedEntries` binding in that branch is removed; the `getCanonicalSubroutines` import stays (still used by `selectedLoadSet` and the conditional branch).
- Additive isolated unit case in `test-library-injection.ts`: a legacy_full temp skill with `default_load: true` libraries plus a handoff carrying non-empty `subroutines` → zero blocks, full kit injected.
- Additive same-object composition regression in `test-handoff-schema-subroutine-contracts.ts`: the real `arch-create-ia` national-brand `information-architecture` blueprint-mode handoff with its seven declared subroutines passes `validateHandoffSchema`, then the identical handoff object passes the library-injection rule with zero blocks, the `library-injected` notice, injection markers, and exactly seven library sections.
- No doc changes: the removed prohibition appears in no configured doc, so the docs already describe the post-fix system.

## Inputs Reviewed

- Seed report: `issues/open/legacy-full-contradicts-blueprint-subroutines.md` (also lifecycle `seed_path`).
- Both consultant files (`planning/claude.md`, `planning/codex.md`): independent positions, rebuttal round 1, operator-requested rebuttal round 2.
- Live surfaces listed under `## Grounding Anchors`.

## Findings

- The contradiction is confirmed in live code exactly as the seed asserts; both error paths were read in this pass.
- The docs never authorize the injection rule's prohibition; `legacy_full` is documented solely as "inject every `default_load: true` library into each worker." The injection-side block is the incoherent layer.
- No documented loading invariant is lost by the deletion: the legacy_full branch injects the identical full `default_load` kit whether or not subroutines are carried (`library-injection.ts:159-178`), so the guard protected no loading state. The enumerated supporting evidence: no configured doc authorizes the prohibition, no test asserts `library-mode-mismatch-plural`, and no third enforcement surface keys loading behavior on subroutine presence. (This is the consultants' agreed softened form of the original "zero true positives" claim — it does not assert that no undiscovered consumer intent ever existed, only that no documented invariant and no covered behavior depends on the block.)
- Blast radius is far wider than the seed's single observed pair: ~50 phase/skill pairs across 8 blueprints deadlock on first spawn.
- Skills without `libraries.required` never hit the block even under `legacy_full` (contract resolves to null), so deleting the block makes behavior uniform across the legacy_full population rather than introducing anything new.
- Provenance: both contradictory checks were introduced in the same commit, `2b56b6cb` (2026-04-26, `feat(03-runtime-validation): finalize changes`), with the blueprint declarations and the skill's legacy_full contract already in place — the deadlock was live on merge day. That commit's tests exercised each hook in isolation and never their composition, which is why `hooks:verify` stayed green until the first real dispatch (2026-07-16). This is why the composition regression is the load-bearing test deliverable.
- Author-time overreach observed (follow-up material, not in scope): `national-brand-website` pins `mapping/industry-verticals` unconditionally, while `arch-create-ia`'s catalog gates it on a runtime `business_model = B2B` detection result; the verbatim-execute contract forbids the skill from skipping it for a B2C brand. The pre-selection-vs-local-planning tension deserves its own seed.

## Judge Synthesis

Both consultants, writing independently against the same locked brief, converged on the identical production change: delete only the `library-mode-mismatch-plural` guard and its `selectedEntries` calculation (`library-injection.ts:151-157`), preserve the rest of the legacy_full branch byte-for-byte, keep the `getCanonicalSubroutines` import (still used at `library-injection.ts:74,186-188`), and change no validator, registry, blueprint, skill frontmatter, or doc. The debate produced three refinements, all resolved without an operator fork:

1. **Test composition (resolved to Codex, conceded by Claude in round 1).** Claude's original split-fixture plan (rule-level unit case plus a separate continuity case) locks each layer but never re-proves their intersection is non-empty — and the empty intersection *is* the incident: commit `2b56b6cb` merged green because each hook was tested in isolation. The merged plan adopts one same-object composition regression in `test-handoff-schema-subroutine-contracts.ts` (which already owns real blueprint-mode continuity fixtures at lines 743-856 and reads live skill/subroutine files as source of truth) on top of the shared isolated unit case in `test-library-injection.ts`.
2. **Claim strength (resolved to Codex's wording, boundary preserved from Claude's round 2, accepted by Codex's round 2).** The brief now states "no documented loading invariant is lost" plus the enumerated evidence, instead of the absolute "zero true positives" shorthand. Claude's definitional half survives: within loading semantics — the only domain `legacy_full` is documented to govern — the full kit injects identically with or without carried subroutines, so deletion-without-replacement is justified over downgrade-to-warning.
3. **Composition-test mechanics (Codex round 2, unopposed).** `makeInvocation` is local to `test-library-injection.ts` and the shared harness exposes no normalized-invocation builder; the composition case constructs one minimal typed injection invocation inline in `test-handoff-schema-subroutine-contracts.ts` whose `handoff` property references the exact object that just passed `validateHandoffSchema`, invoking the existing rule directly — no helper export, no harness refactor. Claude's non-blocking caution also carries: the intentional coupling to the live skill's seven libraries and the live phase's seven subroutines is the contract under protection, and assertion messages should name the coupled sources (`.claude/skills/arch-create-ia/SKILL.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`) so a future legitimate edit fails loudly toward the right file.

Judged through the six planning lenses: QA is carried by the two additive cases plus the untouched preservation suite; Systems by re-proving the two-layer intersection on the real fixture pair; Security is unaffected (fail-closed `library-default-load-required` and `library-injection-missing` remain after the deleted guard); Scale recovers all ~50 deadlocked pairs with one deletion; Intent matches the operator's "simplest solution" lock exactly; DRY is honored by extending two existing test files with their existing conventions and refusing a new harness.

## Decision

Delete the `library-mode-mismatch-plural` guard and its `selectedEntries` binding from the legacy_full branch of `library-injection.ts` (lines 151-157); add the isolated unit case to `test-library-injection.ts` and the same-object `arch-create-ia` composition regression to `test-handoff-schema-subroutine-contracts.ts`; change nothing else. No fork requires an operator choice; the phase awaits approval to begin implementation planning.

## Detailed Checklist

- [ ] Repair workstream (single production file):
  - [ ] `library-injection.ts`: remove the `library-mode-mismatch-plural` block — the `Array.isArray(handoff?.subroutines) && selectedEntries.length > 0` guard with its `pushBlock` and early return (lines 152-157) — and the then-unused `selectedEntries` binding (line 151), so the legacy_full branch falls through to `default_load` enforcement and full-kit injection regardless of carried subroutines.
  - [ ] Keep the `getCanonicalSubroutines` import: `selectedLoadSet` (line 74) and the conditional branch (lines 186-188) still use it.
  - [ ] Confirm the legacy_full branch still rejects missing `default_load: true` (`library-default-load-required`, lines 159-165), loads only default-load libraries, and fails closed on unreadable files.
  - [ ] `validate-handoff-schema.ts`: no change; confirm by reading `validateBlueprintContinuity` against the new behavior.
- [ ] Regression coverage (two existing test files, all additive):
  - [ ] `test-library-injection.ts`: add the isolated unit case — legacy_full temp skill (`legacyFrontmatter(true)`) with a handoff carrying non-empty `subroutines` (e.g. `['units/one']`, already scaffolded by `writeTempSkill`) → zero blocks, full `default_load` kit injected.
  - [ ] `test-handoff-schema-subroutine-contracts.ts`: add the same-object composition regression — build the real national-brand `information-architecture` blueprint-mode handoff with its seven declared subroutine targets, assert it passes `validateHandoffSchema`, then construct one minimal typed injection invocation inline whose `handoff` references that exact validated object, invoke the library-injection rule directly, and assert zero blocks, the `library-injected` notice, injection markers, and exactly seven library sections.
  - [ ] Do not export test helpers or add shared harness primitives for the composition case; construct the invocation inline in the test file.
  - [ ] Name the coupled live sources in the composition assertions' failure messages (`arch-create-ia` SKILL.md library count; national-brand blueprint subroutine list) so future legitimate edits fail loudly toward the right file.
  - [ ] Retain existing assertions unchanged: legacy_full byte-equivalence snapshots (`write-content`, `dev-build-astro`), empty-subroutines legacy_full injection, `library-default-load-required`, `conditional` selection and `library-target-uncovered`, `library-injection-missing` fail-closed, blueprint continuity mismatch/omission/unexpected-target cases.
  - [ ] Run the two focused test files directly for fast feedback, then `bun run hooks:typecheck` and `bun run hooks:verify`.
- [ ] Preservation constraints: direct-mode dispatch semantics unchanged; `conditional` mode load-set selection and `library-target-uncovered` unchanged; subroutine ID validation and blueprint continuity checks unchanged; fail-closed `library-injection-missing` unchanged.

## Acceptance Criteria

- A blueprint-mode handoff for a `legacy_full` + `libraries.required` skill whose phase declares `subroutines:` passes both `validateBlueprintContinuity` and `library-injection`, with the full `default_load` kit injected.
- The previously blocked dispatch shape (seed evidence: `arch-create-ia`, seven subroutines, blueprint mode) is demonstrably dispatchable via the same-object composition fixture: schema-valid, zero injection blocks, `library-injected` notice, exactly seven library sections.
- Existing legacy_full behaviors (no-subroutines injection, `library-default-load-required`, fail-closed missing libraries) and all `conditional`-mode behaviors are unchanged, locked by the existing fixtures staying green unchanged.
- `bun run hooks:typecheck` and `bun run hooks:verify` green.

## Done Means

The `library-mode-mismatch-plural` block is gone, a blueprint phase declaring subroutines for a legacy_full skill dispatches through blueprint mode with the full kit injected, and the isolated unit case plus the same-object composition regression lock both the repaired shape and the preserved behaviors.

## Grounding Anchors

- `.claude/docs/reference-index.md` — first lookup surface (read, partial: Skills/Workflow/Hooks rows relevant to this issue; remainder untouched).
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` — carries the `library-mode-mismatch-plural` block (confirmed at lines 149-157; fall-through obligations at 159-178; retained `getCanonicalSubroutines` uses at 74, 186-188 — re-confirmed in the synthesis pass).
- `.claude/hooks/validation/validate-handoff-schema.ts` — carries `validateBlueprintContinuity` and `phase-subroutines-not-carried` (confirmed at lines 151-194).
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillContextLoadingContract` returns null without `libraries.required` (confirmed at lines 394-403).
- `.claude/hooks/tests/test-library-injection.ts` — existing legacy_full/conditional coverage and `legacyFrontmatter`/`makeInvocation` conventions; no `library-mode-mismatch-plural` assertion exists (confirmed during consultant passes).
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — owns real blueprint-mode continuity fixtures against live blueprints (confirmed at lines 743-856); imports no enforcement-pipeline module today (lines 17-23).
- `.claude/skills/arch-create-ia/SKILL.md` — `context_loading.mode: legacy_full` (confirmed at line 96) with seven `default_load: true` libraries and populated `subroutines/` tree on disk.
- `.claude/workspaces/website/blueprints/national-brand-website.md` — `information-architecture` phase declares seven subroutines (confirmed at lines 17-27).
- `.claude/workflow/skill-shape-contract.md` — vocabulary owner; mandates verbatim carry of blueprint `subroutines:` (confirmed at lines 113, 119).
- `.claude/workflow/orchestrator/handoff-schema.md` — documents `legacy_full` as pure library-loading behavior (line 302).
- `.claude/workflow/guides/skill-partitioning-migration.md` — documents `legacy_full` + `default_load: true` as the every-worker loading pattern.
- All eight blueprint files under `.claude/workspaces/*/blueprints/` — scanned for phase `subroutines:` × skill mode pairs in the import pass.

## Doc/Code Tensions

- `skill-shape-contract.md:113,119` mandates the orchestrator carry blueprint `subroutines:` verbatim into the first spawn handoff, while `library-injection.ts:152-157` blocks exactly that carry for legacy_full skills with required libraries. The docs side with the continuity validator; the injection rule's prohibition appears in no configured doc. This tension is the issue itself, and the decision resolves it by deleting the undocumented prohibition.
- Seed scope understated: the seed names one confirmed pair and flags three same-blueprint phases as "same risk if their skills are legacy_full"; the live scan confirms ~50 deadlocked pairs across 8 blueprints and 10 skills.
- Seed's implicit assumption that `legacy_full` alone triggers the block is imprecise: skills without `libraries.required` resolve to a null contract and never hit it (`skill-registry.ts:403`).
- Planning-test correction applied during the consultant passes: the imported brief said to replace an existing `library-mode-mismatch-plural` assertion, but that identifier appears only in `library-injection.ts`; neither focused injection test asserts it. The test work is all-additive.
- `test-handoff-schema-subroutine-contracts.ts` states a manifest-resolution/schema-validation purpose and imports nothing from the enforcement pipeline today; the composition case extends it with a direct rule invocation. Recorded as an accepted, bounded purpose-extension (both consultants), not a harness refactor.
- Reference-index coverage is partial for this issue: the relevant slice indexes `skill-registry.ts`, the workflow contracts, and the national-brand blueprint, but has no direct row for `library-injection.ts`, `validate-handoff-schema.ts`, or their focused regression tests. The live files remain the contract authority for this issue.

## Addendum Log

- 2026-07-16: Imported from portable seed `issues/open/legacy-full-contradicts-blueprint-subroutines.md`; slug shortened to `reconcile-legacyfull-subroutines`.
- 2026-07-16: Grill round 1 — operator locked the simplest repair (remove the injection-side block only); coherence gate, skill migration, and blueprint edits excluded.
- 2026-07-16: Codex grounding corrected the injection-test deliverable from replacing a nonexistent block assertion to adding the missing acceptance case.
- 2026-07-16: Planning synthesis — merged both independent positions, both round-1 rebuttals, and the operator-requested round-2 debate; all forks closed (composition regression adopted, "zero true positives" softened to the enumerated/definitional form, inline invocation construction locked for the composition case); awaiting operator approval to begin implementation planning.
