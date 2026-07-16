# Planning Brief

Imported from portable seed: `issues/open/legacy-full-contradicts-blueprint-subroutines.md`

## User Intent Snapshot

- Requested change: Repair the contract-level contradiction where `validateBlueprintContinuity` requires `handoff.subroutines` to byte-match the blueprint phase declaration while the `library-injection` rule blocks any non-empty `handoff.subroutines` for `legacy_full` skills, making blueprint-mode dispatch structurally impossible for those phases.
- Outcome sought: Every blueprint phase that declares `subroutines:` and references a `legacy_full` skill dispatches cleanly through the canonical blueprint-mode lane with phase continuity, sequencing, and checkpoint enforcement intact.
- Why this matters now: The operator hit a hard deadlock dispatching phase `information-architecture` of `national-brand-website` and was forced into a direct-mode workaround that strips exactly the protections blueprint mode exists to provide. A live scan in this pass shows the same deadlock latent in ~50 phase/skill pairs across 8 blueprints.
- Constraints and exclusions: Operator locked the lowest-complexity repair: remove the injection-side prohibition only. No ship-time coherence gate, no skill loading-mode migrations, no blueprint edits in this issue.
- Decision trigger: Operator answered the planning grill on 2026-07-16 with "simplest solution" — direction is settled; consultants take independent positions against this locked brief.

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

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (`library-mode-mismatch-plural` under `legacy_full`).
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateBlueprintContinuity`).
- `.claude/hooks/infrastructure/skill-registry.ts` (`getSkillContextLoadingContract` null-when-no-libraries nuance).
- Potentially `admin-factory-update` / `admin-apply-framework-update` (ship-time coherence gate, pending grill answer).
- `.claude/workflow/skill-shape-contract.md` and `.claude/workflow/orchestrator/handoff-schema.md` (vocabulary owners; update if semantics change).

## Non-Goals

- No redesign of the subroutine dispatch contract itself (`skill-shape-contract.md` verbatim-carry semantics stay).
- No ship-time blueprint↔skill coherence gate in the factory-update lane (operator-excluded; candidate follow-up seed).
- No migration of any legacy_full skill to `conditional` targeted loading (including mid-migration `arch-create-ia`).
- No blueprint edits: all `subroutines:` declarations across the 8 blueprints stay as authored. The observed author-time overreach (e.g. `mapping/industry-verticals` pinned unconditionally while the skill gates it on a runtime B2B detection) is recorded in `## Findings` as follow-up material, not addressed here.
- No consumer-repo edits: restoring the consumer blueprint's removed `subroutines:` list happens downstream once the upstream repair ships.
- No change to `validateBlueprintContinuity`, `conditional`-mode load selection, `library-default-load-required`, or fail-closed missing-library behavior.

## Deliverables

- `library-injection.ts` with the `library-mode-mismatch-plural` block removed: a non-empty `handoff.subroutines` on a legacy_full skill no longer blocks; the branch falls through to existing `default_load` enforcement and full-kit injection.
- Updated `test-library-injection.ts`: add assertions that a legacy-full handoff carrying subroutines passes and the full kit injects; no existing assertion for `library-mode-mismatch-plural` is present to replace.
- New regression fixture reproducing the seed's exact shape (legacy_full skill with `libraries.required`, blueprint-mode handoff carrying the phase's declared subroutines) passing both `validateBlueprintContinuity` and `library-injection`.
- Doc touch only if any configured doc states the removed prohibition (none found in the grounding pass; expected: no doc changes).

## Inputs Reviewed

- Seed report: `issues/open/legacy-full-contradicts-blueprint-subroutines.md` (also lifecycle `seed_path`).
- Live surfaces listed under `## Grounding Anchors`.

## Findings

- The contradiction is confirmed in live code exactly as the seed asserts; both error paths were read in this pass.
- The docs never authorize the injection rule's prohibition; `legacy_full` is documented solely as "inject every `default_load: true` library into each worker." This strongly suggests the injection-side block is the incoherent layer, but the direction remains an operator decision.
- Blast radius is far wider than the seed's single observed pair: ~50 phase/skill pairs across 8 blueprints deadlock on first spawn.
- Skills without `libraries.required` never hit the block even under `legacy_full` (contract resolves to null), so any repair must key on the documented mode semantics, not on the accidental presence of a libraries block.
- Provenance: both contradictory checks were introduced in the same commit, `2b56b6cb` (2026-04-26, `feat(03-runtime-validation): finalize changes`), with the blueprint declarations and the skill's legacy_full contract already in place — the deadlock was live on merge day. That commit's tests exercised each hook in isolation and never their composition, which is why `hooks:verify` stayed green until the first real dispatch (2026-07-16).
- Author-time overreach observed (follow-up material, not in scope): `national-brand-website` pins `mapping/industry-verticals` unconditionally, while `arch-create-ia`'s catalog gates it on a runtime `business_model = B2B` detection result; the verbatim-execute contract forbids the skill from skipping it for a B2C brand. The pre-selection-vs-local-planning tension deserves its own seed.

## Decision Framing

All forks settled by the operator's grill answer on 2026-07-16 ("simplest solution"):

1. Repair direction — settled: make library injection accept blueprint-carried subroutines under `legacy_full` by deleting the `library-mode-mismatch-plural` block. Docs-aligned (`skill-shape-contract.md` mandates verbatim carry; `legacy_full` is documented purely as a loading mode); smallest possible diff; all ~50 deadlocked pairs recover with no blueprint or skill edits.
2. Coherence-gate scope — settled: out of scope; candidate follow-up seed.
3. Skill migration — settled: out of scope.
4. Alternative direction considered and declined (operator discussion, 2026-07-16): stripping blueprint `subroutines:` pre-selection and relying on skill local planning. Declined for this issue as strictly larger (8 blueprints, ~50 declarations) and as losing author-time determinism; the underlying pre-selection-vs-local-planning tension is follow-up material.

## Detailed Checklist

- [ ] Repair workstream:
  - [ ] `library-injection.ts`: remove the `library-mode-mismatch-plural` block (lines 149-157 region: the `Array.isArray(handoff?.subroutines) && selectedEntries.length > 0` guard and its `pushBlock`/`return`) so the legacy_full branch falls through to `default_load` enforcement and full-kit injection regardless of carried subroutines.
  - [ ] Confirm `getCanonicalSubroutines` import remains needed (conditional branch still uses it); drop it from the legacy_full branch only if unused there.
  - [ ] `validate-handoff-schema.ts`: no change; confirm by reading `validateBlueprintContinuity` against the new behavior.
- [ ] Regression coverage:
  - [ ] Add a `test-library-injection.ts` case for a legacy-full handoff carrying subroutines, with acceptance assertions for zero blocks and full-kit injection.
  - [ ] Fixture: legacy_full skill with `libraries.required` + blueprint-mode handoff carrying the phase's declared subroutines (seed shape: `arch-create-ia`, seven entries) → passes both hooks, full kit injected.
  - [ ] Fixture: legacy_full dispatch with omitted/empty subroutines unchanged (full kit injected, no block).
  - [ ] Fixture: `library-default-load-required` still fires when a `libraries.required` entry lacks `default_load: true`.
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] Preservation constraints: direct-mode dispatch semantics unchanged; `conditional` mode load-set selection and `library-target-uncovered` unchanged; subroutine ID validation and blueprint continuity checks unchanged; fail-closed `library-injection-missing` unchanged.

## Acceptance Criteria

- A blueprint-mode handoff for a `legacy_full` + `libraries.required` skill whose phase declares `subroutines:` passes both `validateBlueprintContinuity` and `library-injection`, with the full `default_load` kit injected.
- The previously blocked dispatch shape (seed evidence: `arch-create-ia`, seven subroutines, blueprint mode) is demonstrably dispatchable in a fixture.
- Existing legacy_full behaviors (no-subroutines injection, `library-default-load-required`, fail-closed missing libraries) and all `conditional`-mode behaviors are unchanged, locked by fixtures.
- `bun run hooks:typecheck` and `bun run hooks:verify` green.

## Done Means

The `library-mode-mismatch-plural` block is gone, a blueprint phase declaring subroutines for a legacy_full skill dispatches through blueprint mode with the full kit injected, and regression fixtures lock both the repaired shape and the preserved behaviors.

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
- Planning-test correction applied in this pass: the imported brief said to replace an existing `library-mode-mismatch-plural` assertion, but that identifier currently appears only in `library-injection.ts`; neither focused injection test asserts it. The deliverable and checklist now require adding the repaired legacy-full-with-subroutines case.
- Reference-index coverage is partial for this issue: the relevant slice indexes `skill-registry.ts`, the workflow contracts, and the national-brand blueprint, but has no direct row for `library-injection.ts`, `validate-handoff-schema.ts`, or their focused regression tests. The live files remain the contract authority for this issue.

## Addendum Log

- 2026-07-16: Imported from portable seed `issues/open/legacy-full-contradicts-blueprint-subroutines.md`; slug shortened to `reconcile-legacyfull-subroutines`.
- 2026-07-16: Grill round 1 — operator locked the simplest repair (remove the injection-side block only); coherence gate, skill migration, and blueprint edits excluded.
- 2026-07-16: Codex grounding corrected the injection-test deliverable from replacing a nonexistent block assertion to adding the missing acceptance case.
