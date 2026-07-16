# Seeded Issue

## User Intent Snapshot

The operator dispatched phase 4 `information-architecture` of blueprint `national-brand-website` (skill `arch-create-ia`, ◆ checkpoint) through the canonical blueprint-mode lane, carrying the phase's seven declared subroutines exactly as the blueprint frontmatter lists them — the shape the schema validator itself mandates.

## Observed Symptom

The dispatch is hard-blocked no matter which way the handoff is written:

- With `subroutines` carried (matching the blueprint): `[library-injection][BLOCK][library-mode-mismatch-plural] Cannot inject libraries for arch-create-ia: legacy_full context loading cannot be combined with selected subroutines: detection/business-scope, detection/business-model, mapping/solution-hierarchy, ...`
- With `subroutines` omitted: `validate-handoff-schema.ts` `validateBlueprintContinuity` emits `phase-subroutines-not-carried: blueprint phase declares subroutines but handoff.subroutines is omitted or empty`.

Blueprint mode is structurally un-dispatchable for this phase. The only working lane (tamdoma repo, 2026-07-16) was direct mode with `blueprint: null`, `phase: null`, no subroutines — which strips phase continuity, checkpoint context, and sequence protection from a legitimate blueprint phase.

## Expected Behavior

A blueprint phase whose skill declares `context_loading.mode: legacy_full` is either (a) forbidden from declaring subroutines at blueprint-authoring time (validated when the blueprint/skill pair ships), or (b) dispatchable with its declared subroutines, with library injection treating blueprint-carried subroutines as process structure rather than a targeted-load selection.

## Violated Intent

Two enforcement layers impose contradictory necessary conditions on the same field: `validateBlueprintContinuity` (`.claude/hooks/validation/validate-handoff-schema.ts`) requires `handoff.subroutines` to byte-match the blueprint phase's declaration, while the `library-injection` rule (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`, `library-mode-mismatch-plural`) requires the same field to be absent whenever the skill contract says `legacy_full`. Both are unforgeable hooks; their intersection is empty.

## Why This Is Systemic

- The contradiction is contract-level, not data-level: any skill with `context_loading.mode: legacy_full` referenced by any blueprint phase that declares `subroutines:` deadlocks on first spawn.
- In this repo the pair is `arch-create-ia` v3.0.0 (SKILL.md `context_loading.mode: legacy_full`, yet it ships a populated `subroutines/` tree: detection/, mapping/, structure/, output/, targeted/) and `national-brand-website` v2.0.0 (information-architecture phase declares seven subroutines). The skill looks mid-migration to targeted/conditional loading — subroutine files exist, but the contract was never flipped.
- Nothing validates blueprint↔skill contract coherence at update time, so `admin-factory-update`/reconciliation reports CLEAN while the very next blueprint phase dispatch is deadlocked.
- The forced direct-mode workaround bypasses phase-sequence and checkpoint enforcement for exactly the phases those protections exist for (same downgrade pattern as `issues/open/extension-phases-invisible-to-hooks.md`).

## Broken Systemic Contract

Cross-layer contract coherence. `subroutines` means two different things to two enforcement layers: process structure to carry (schema/continuity) versus targeted library-load selection to forbid under legacy_full (injection). Repair: one definition, plus a ship-time coherence check — for every blueprint phase, validate that the referenced skill's `context_loading.mode` admits the phase's declared subroutine shape, and fail the factory update (not the consumer's dispatch) on mismatch.

## Local Mitigation Applied (Consumer Repo, 2026-07-16)

Operator-approved local edit: the `subroutines:` list was removed from the `information-architecture` phase in `.claude/workspaces/website/blueprints/national-brand-website.md` (inline comment marks it), restoring blueprint-mode dispatch with phase continuity, sequencing, and ◆ checkpoint enforcement intact. No functional loss: under `legacy_full` the skill loads its full kit and runs the same steps internally. This edit is at-risk on the next factory update (`admin-pre-update-check` will flag it) and should be superseded by the upstream contract repair — restore the blueprint's declared list once the coherence rule exists.

## Scope Of The Problem

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (`library-mode-mismatch-plural` under `legacy_full`).
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateBlueprintContinuity`: `phase-subroutines-not-carried`).
- `.claude/skills/arch-create-ia/SKILL.md` (`context_loading.mode: legacy_full` with a shipped `subroutines/` tree) and every legacy_full skill referenced with declared subroutines by any blueprint.
- `.claude/workspaces/website/blueprints/national-brand-website.md` (information-architecture phase; seo-planning/content-writing-verify/content-quality-check phases also declare subroutines — same risk if their skills are legacy_full).
- Evidence: blocked dispatch attempts and the direct-mode workaround handoff `2026-07-16T10-15-00Z__information-architecture.json` in the tamdoma consumer repo (website workspace).
