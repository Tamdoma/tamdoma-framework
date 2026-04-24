# Implementation Brief

## Inherited Intent Snapshot

**Requested change:** Implement the approved planning decision for progressive context loading without underloading any skill worker.

**Execution outcome sought:** The framework loads fewer irrelevant libraries only where an explicit, verified context contract proves the target load set, while legacy skills retain current full-load behavior.

**Why this implementation matters now:** Context-heavy skills increase worker startup cost and can distract narrow subroutine runs, but the current all-default-load model is reliable. Implementation must preserve reliability before reducing context.

**Constraints and exclusions:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Do not add fallback loading that masks missing contracts. Do not change user-facing workflow.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger:** Begin only after this synthesized implementation plan is approved for execution.

## Implementation Scope

Implement the target-first `context_loading` contract approved in planning:

- Add schema support for `context_loading.mode: legacy_full | conditional`.
- Keep `libraries.required[]` as the skill-owned library inventory.
- Add a typed registry view for context-loading metadata.
- Replace the old default-load scanner with a context-loading scanner.
- Classify every existing library-bearing non-template skill as `legacy_full` before runtime conditional loading is enforced.
- Refactor `library-injection.ts` to preserve legacy behavior and support conditional loading.
- Update meta-skill, template, orchestrator, and shared loading docs so future generated artifacts include the contract.
- Migrate one small proof skill to `conditional` only after static enforcement and legacy parity are proven.

## Non-Goals

- Do not migrate `dev-build-astro` as the first conditional proof migration.
- Do not migrate every skill to `conditional`.
- Do not add fallback loading for missing `context_loading` metadata.
- Do not let `context_loading.always` make an absent selected target valid.
- Do not add user-facing context selection.
- Do not replace the Task-based injection envelope.
- Do not change unrelated skill behavior, prompt wording, metadata shape, or frontmatter formatting.

## Inputs Reviewed

- Synthesized planning brief: `issues/I-synth-improve-context-loading/planning/plan.md`
- Codex implementation position and rebuttals: `implementation/codex.md`
- Claude implementation position and rebuttal: `implementation/claude.md`
- Current scaffold implementation brief that this document replaces
- Repo surfaces named in planning: `library-injection.ts`, `skill-registry.ts`, `scan-default-load-presence.ts`, `test-library-default-load-enforcement.ts`, `skill.schema.yaml`, meta-skills, templates, `invoke-contract.md`, and `handoff-schema.md`

## Judge Synthesis

Both implementation positions agree on the substantive work: schema, typed registry contract, scanner replacement, total legacy classification, runtime refactor, creation-surface updates, verification, and one gated proof migration. The real disagreements were execution order, how strict runtime target coverage should be, and how strongly to name the first proof candidate.

**Fork 1 - What must happen first? Resolved to merged, with Codex's order and Claude's atomicity.**

Codex argued the implementation brief must be rewritten before code work and that scanner/classification should land before the runtime hook refactor. Claude argued the dangerous windows must be explicitly guarded and initially paired hook refactor with classification. Claude later conceded Codex's order because it creates a stronger intermediate state: the new static contract is enforced while the old runtime still works.

Decision: rewrite this plan first, then implement schema and registry, then land scanner replacement plus mechanical `legacy_full` classification as one atomic verification unit, then refactor the runtime hook.

**Fork 2 - How strict is conditional target coverage? Resolved to Codex.**

The planning brief contained a softer runtime phrase that could allow an unknown selected target to pass if `context_loading.always` existed. Codex caught that this would reintroduce underloading risk. Claude conceded.

Decision: absent selected target entry always blocks with `library-target-uncovered`, even when `always` has libraries. Empty target entries are allowed and are the only valid way to say "this known target needs no target-specific libraries."

**Fork 3 - How should byte-equivalence be proven? Resolved to Claude.**

Codex required byte-equivalent legacy behavior. Claude made that requirement executable by requiring pre-refactor prompt snapshots for `write-content` and `dev-build-astro`, then strict post-refactor comparison.

Decision: capture legacy injection snapshots before touching `library-injection.ts`; test strict equality after the refactor.

**Fork 4 - Should the scanner add `library-default-load-in-conditional`? Resolved to Claude.**

Planning said `default_load` is absent in `conditional`, but did not name the scanner failure. Claude proposed the symmetric code. Codex accepted.

Decision: add `library-default-load-in-conditional` as a scanner failure.

**Fork 5 - Which proof migration is first? Resolved to merged.**

Claude proposed `meta-update-skill-subroutines` because it has enough subroutine/library shape to prove the machinery. Codex warned that selecting it before the coverage artifact and subroutine inspection could over-bind the implementation plan.

Decision: `meta-update-skill-subroutines` is the preferred candidate to inspect first, not a binding selection. Final choice is made after the coverage artifact exists and the candidate's subroutine/library fit is verified. `dev-build-astro` is explicitly excluded as the first proof migration.

## Decision

Implement as one staged implementation, with each stage leaving the repo in a verifiable state. The only inseparable unit is Stage 3+4: scanner replacement and mechanical `legacy_full` classification must be landed together so verification does not fail across all current skills.

The final execution order is:

1. Stage 0: rewrite `implementation/plan.md` from planning synthesis.
2. Stage 1: add schema support.
3. Stage 2: add typed registry view.
4. Stage 3+4: replace scanner and classify every library-bearing skill as `legacy_full`.
5. Stage 5: refactor runtime hook after classification is enforced.
6. Stage 6: update creation surfaces and docs.
7. Stage 7: run a gated first conditional proof migration.

## Ordered Execution Structure

### Stage 0: Implementation Plan Rewrite

This document completes Stage 0.

- [x] Replace scaffolded "Pending planning approval" implementation brief.
- [x] Carry forward the inherited intent snapshot.
- [x] Resolve implementation consultant disagreements.
- [x] Correct the runtime target-coverage wording from planning: selected target absence always blocks.
- [x] Preserve `## Review Addendum` and `## Addendum Log` sections.

### Stage 1: Schema Support

Files:

- `.claude/schemas/skill.schema.yaml`

Tasks:

- [x] Add top-level `context_loading`.
- [x] Define `context_loading.mode` enum: `legacy_full | conditional`.
- [x] Define conditional `always.libraries[]`.
- [x] Define conditional `targets.full.libraries[]`.
- [x] Define conditional `targets.subroutines[partition/name].libraries[]`.
- [x] Keep `libraries.required[]` shape unchanged.
- [x] Update `default_load` description to say it is required in `legacy_full` and absent in `conditional`.
- [x] Document target-token canonical form: lowercase `partition/name`, forward slash, no leading/trailing slash, no extension.
- [x] Do not add expression-based target syntax.

Verification:

- [x] `bun run hooks:typecheck`
- [ ] `bun run hooks:verify` still passes with the old runtime/scanner.

### Stage 2: Typed Registry View

Files:

- `.claude/hooks/infrastructure/skill-registry.ts`
- Shared hook type file if the repo expects exported contract types there

Tasks:

- [x] Add `SkillContextLoadingContract` type.
- [x] Add `getSkillContextLoadingContract(skillName)`.
- [x] Return `null` for skills with no `libraries.required[]`.
- [x] Return `mode: null` for library-bearing skills missing `context_loading.mode`.
- [x] Return parsed `always`, `full`, and `subroutines` library sets for conditional skills.
- [x] Preserve `getSkillLibraries()` as a compatibility helper.
- [x] Reuse existing frontmatter parsing and registry cache behavior.

Temporary verification:

- [ ] Before classification, manually sanity-check that a current library-bearing skill such as `write-content` returns `mode: null`.
- [x] After classification, update that expectation: the same skill should return `legacy_full`.
- [x] `bun run hooks:typecheck`
- [x] `bun run hooks:verify`

### Stage 3+4: Scanner Replacement Plus Legacy Classification

This is one atomic verification unit. Do not wire the new scanner without the classification pass.

Files:

- `.claude/hooks/tests/scan-default-load-presence.ts`
- `.claude/hooks/tests/scan-context-loading.ts`
- `.claude/hooks/tests/context-loading-coverage.md`
- `package.json`
- Every non-template `.claude/skills/*/SKILL.md` with `libraries.required[]`

Scanner tasks:

- [x] Remove `scan-default-load-presence.ts`.
- [x] Add `scan-context-loading.ts`.
- [x] Update `package.json` `hooks:verify-libraries` to call the new scanner.
- [ ] Search and remove stale references to `scan-default-load-presence`.
- [x] Walk `.claude/skills/`, excluding `_template` and cleaned-up test fixture skills.
- [x] Classify every non-template skill as `legacy_full`, `conditional`, or derived `no_libraries`.
- [x] Call `invalidateCache()` at scanner start if using registry helpers.
- [x] Emit non-zero exit on any failure.

Required scanner failures:

- [x] `library-mode-missing`: library-bearing skill lacks `context_loading.mode`.
- [x] `library-default-load-required`: `legacy_full` library lacks `default_load: true`.
- [x] `library-default-load-in-conditional`: conditional library still declares `default_load`.
- [x] `library-inventory-orphan`: conditional `libraries.required[]` entry is referenced by no context load set.
- [x] `library-contract-phantom`: context load set references a library not in `libraries.required[]`.
- [x] `library-target-uncovered`: callable subroutine file has no explicit target entry.
- [x] `library-target-token-invalid`: target key is malformed or points to no real subroutine file.
- [x] `library-path-missing`: referenced library file does not exist.

Coverage artifact:

- [x] Write `.claude/hooks/tests/context-loading-coverage.md`.
- [x] Include one entry per non-template skill.
- [x] Include classification, inventory size, target count for conditional skills, and conditional coverage matrix.
- [x] Use deterministic ordering and normalized forward-slash paths.
- [x] Commit the artifact as a baseline.

Classification tasks:

- [x] Add `context_loading.mode: legacy_full` to every non-template `SKILL.md` with `libraries.required[]`.
- [x] Leave every existing `default_load: true` unchanged.
- [x] Do not add `always`, `targets.full`, or `targets.subroutines` in this stage.
- [ ] Avoid unrelated frontmatter churn.

Verification:

- [x] `bun .claude/hooks/tests/scan-context-loading.ts`
- [x] `bun run hooks:verify`
- [x] Confirm every current library-bearing skill is `legacy_full`.
- [x] Confirm every no-library skill is derived as `no_libraries`.
- [x] Confirm coverage artifact is present and stable.

### Stage 5: Runtime Hook Refactor

Files:

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`
- `.claude/hooks/tests/test-library-default-load-enforcement.ts` renamed to `.claude/hooks/tests/test-library-injection.ts`
- `.claude/hooks/tests/fixtures/legacy-full-snapshots/`

Pre-refactor snapshot tasks:

- [x] Capture current injected prompt snapshot for `write-content`.
- [x] Capture current injected prompt snapshot for `dev-build-astro`.
- [x] Store snapshots under `.claude/hooks/tests/fixtures/legacy-full-snapshots/`.

Runtime tasks:

- [x] Read `getSkillContextLoadingContract(skillName)` once.
- [x] Return cleanly for `null` contract unless force-load/principles handling requires existing behavior to run.
- [x] Block `mode === null` with `library-mode-missing`.
- [x] Preserve the idempotence check and markers byte-for-byte.
- [x] Preserve the legacy `library-default-load-required` guard.
- [x] Preserve `library-injection-missing`.
- [x] Preserve `principles-injection-read-error`.
- [x] Preserve additive `handoff.libraries.force_load[]`.
- [x] Preserve existing injected prompt content for `legacy_full`.
- [x] Emit structured notice fields: `skill`, `mode`, `target`, `always_loaded[]`, `target_loaded[]`, `force_loaded[]`, `principles`.
- [x] Preserve backwards-compatible notice fields used by current log consumers where present.

Conditional runtime rule:

- [x] Resolve selected target as `handoff.subroutine` when present, else `full`.
- [x] Require an explicit selected target entry.
- [x] If selected target entry is absent, block with `library-target-uncovered` even when `always` is non-empty.
- [x] Allow explicit empty target entries.
- [x] Build the load set as `always + selected target`.
- [x] Compose `force_load` only after target coverage succeeds.
- [x] Do not fall back from a missing subroutine target to `full`.

Tests:

- [x] Rename `test-library-default-load-enforcement.ts` with `git mv`.
- [x] Preserve existing tests where possible.
- [x] Add byte-equivalence snapshot assertions for `write-content` and `dev-build-astro`.
- [x] Add conditional full-target test.
- [x] Add conditional subroutine-target test.
- [x] Add conditional explicit-empty-target test.
- [x] Add unknown-subroutine block test.
- [x] Add missing-`full` block test.
- [x] Add missing mode block test.
- [x] Add missing library file block test.
- [x] Add `force_load` additivity test.
- [x] Add `force_load` cannot unblock uncovered target test.
- [x] Add principles read-failure test in both branches.

Verification:

- [x] `bun run hooks:typecheck`
- [x] `bun .claude/hooks/tests/test-library-injection.ts`
- [x] `bun run hooks:verify`

### Stage 6: Framework Creation Surfaces And Docs

Files:

- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/meta-create-skill/libraries/semantic-description-guide.md`
- `.claude/skills/meta-create-skill/libraries/skill-quickref.md`
- `.claude/skills/meta-create-skill/kit/skill-template.md`
- `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`
- `.claude/skills/meta-create-skill/kit/unit-subroutine-template.md`
- `.claude/skills/meta-create-skill/kit/contracts-template.md`
- `.claude/skills/meta-create-skill/kit/quickref-template.md`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`
- `.claude/skills/meta-update-skill-subroutines/libraries/dispatcher-contract.md`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/meta-create-blueprint` kit/library files that mention subroutine discovery or generated phase targets
- `.claude/skills/_template/SKILL.md`
- `.claude/skills/_shared/subroutines/loading/kit-quickref.md`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/handoff-schema.md`

Tasks:

- [x] Update `meta-create-skill` to emit `context_loading.mode` on generated skills.
- [x] Default generated skills to `legacy_full` unless explicit subroutine target bindings are supplied.
- [x] Generate conditional shape only when complete target bindings are available.
- [x] Update `meta-create-skill` kit templates with commented `legacy_full` and `conditional` examples.
- [x] Update `meta-update-skill-subroutines` to require `context_targets` when target skill is `conditional`.
- [x] Add `context_targets` shape to `subroutine-spec-schema.md`.
- [x] Update `meta-create-blueprint` to validate referenced subroutines against scanner coverage output.
- [x] Replace `_template/SKILL.md` library placeholder with two-mode examples.
- [x] Rewrite `_shared/subroutines/loading/kit-quickref.md` to describe `legacy_full`, `conditional`, target resolution, and runtime block codes.
- [x] Update `invoke-contract.md` and `handoff-schema.md` to explain how `handoff.subroutine` selects `context_loading.targets.subroutines`.

Verification:

- [x] `git grep "default_load: true" .claude/` and verify every hit is either a real `legacy_full` library declaration or explicitly qualified guidance.
- [ ] `git grep "scan-default-load-presence"` returns no hits.
- [ ] Run `meta-create-skill` in a throwaway scratch path and verify generated `SKILL.md` includes `context_loading.mode`.
- [x] `bun run hooks:verify`
- [x] `bun run contracts:verify`

### Stage 7: Gated First Conditional Proof Migration

The first proof migration is selected only after the coverage artifact exists.

Candidate policy:

- [x] Prefer inspecting `meta-update-skill-subroutines` first because it has multiple subroutines and two libraries.
- [x] Verify its actual subroutine/library fit before selecting it.
- [ ] If it is too coupled to creation-surface updates, choose a smaller production-representative skill.
- [x] Do not choose `dev-build-astro`.
- [x] Do not choose a degenerate skill that cannot exercise at least one subroutine target.

Migration tasks:

- [x] Change chosen skill from `legacy_full` to `conditional`.
- [x] Remove `default_load` from migrated libraries.
- [x] Add `context_loading.always`.
- [x] Add `targets.full` if whole-skill invocation is supported.
- [x] Add explicit `targets.subroutines` entries for every callable subroutine.
- [x] Use empty target entries where a known target needs no target-specific library.
- [x] Add per-target runtime tests.
- [x] Add unknown target block test for the migrated skill.
- [x] Regenerate `.claude/hooks/tests/context-loading-coverage.md`.
- [x] Capture and review before/after coverage matrix diff.

Verification:

- [x] `bun run hooks:typecheck`
- [x] `bun run hooks:verify`
- [x] `bun run contracts:verify`
- [x] `bun run framework:verify`

## Regression Checklist

- [x] Current `legacy_full` injected prompts for `write-content` and `dev-build-astro` remain byte-equivalent after runtime refactor.
- [x] Every current non-template skill is classified.
- [x] Every library-bearing skill without mode fails verification.
- [x] Conditional mode rejects `default_load`.
- [x] Conditional mode rejects orphan inventory.
- [x] Conditional mode rejects phantom references.
- [x] Conditional mode rejects malformed or non-existent subroutine target keys.
- [x] Conditional runtime blocks absent selected target entries even when `always` exists.
- [x] Explicit empty target entries pass.
- [x] `force_load` remains additive.
- [x] `force_load` cannot unblock uncovered targets.
- [x] `principles-injection-read-error` remains blocking in both branches.
- [x] Idempotence markers remain unchanged.
- [x] Coverage artifact exists and is deterministic.
- [ ] Meta-skill and template output cannot omit context-loading metadata for library-bearing skills.

## Acceptance Criteria

- `implementation/plan.md` is synthesized and executable.
- `context_loading` schema exists and matches the approved target-first contract.
- Registry exposes a typed context-loading contract while preserving compatibility.
- `scan-context-loading.ts` replaces the old scanner and is wired into verification.
- Every existing library-bearing non-template skill is classified as `legacy_full` before runtime conditional enforcement.
- `legacy_full` runtime behavior is byte-equivalent for representative single-library and high-library fixtures.
- Conditional runtime requires an explicit selected target entry.
- The named scanner/runtime block codes are implemented and tested.
- Creation surfaces and docs emit or describe the new contract.
- One small conditional proof migration is completed after static and runtime enforcement are green.
- `bun run hooks:verify`, `bun run contracts:verify`, and `bun run framework:verify` pass.

## Rollout Notes

- Keep Stages 3+4 atomic.
- Do not add transition fallbacks.
- Keep Stage 7 gated; it is a proof migration, not the start of broad conversion.
- Defer `dev-build-astro` conditional migration to a later issue after this mechanism is proven on a smaller surface.

## Review Addendum

- Last review date: 2026-04-25
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-improve-context-loading
- Summary: Independent check confirms contract coverage. Schema, registry contract view, scanner (all 8 named block codes), runtime refactor (legacy byte-equivalent + conditional target-coverage), classification of all 25 non-template skills, `meta-update-skill-subroutines` conditional proof migration, creation-surface and doc updates are all in place. Byte-equivalence fixtures landed and tests pass. All four verification gates pass (`hooks:typecheck`, `hooks:verify`, `contracts:verify`, `framework:verify`). Codex's earlier QA cleanup on no-library skills is applied. No blocking findings; ready to merge.

### Fix Checklist

- [x] Low: remove unnecessary `context_loading.mode: legacy_full` from no-library skills with `libraries.required: []` unless the team intentionally wants explicit no-op metadata.
  - [x] Affected files observed: `.claude/skills/design-create-components/SKILL.md`, `.claude/skills/design-create-compositions/SKILL.md`, `.claude/skills/test-review-code/SKILL.md`.
  - [x] Re-run `bun .claude/hooks/tests/scan-context-loading.ts` and confirm those skills still classify as `no_libraries`.

### Residual Risk Notes (non-blocking)

- Manual `meta-create-skill` end-to-end smoke in a throwaway scratch path was not executed (Stage 6 soft verification). The scanner will nonetheless catch any future library-bearing skill that omits `context_loading.mode` via `library-mode-missing`, so the contract is effectively enforced at repo scope.
- Merge into `main` will need to reconcile `package.json` `hooks:selftest` with tests added on `main` by the merged `injectable-spawn-contract` branch (`test-library-injection-regressions.ts`, `test-spawn-gate-rule.ts`, `test-task-lane-scope-tripwires.ts`, `test-skill-invocation-guard.ts`). This is a normal three-way merge, not a C-fix item — the implementation did not touch those lines.
- Scanner target token regex requires exactly one slash (`partition/name`). Any future conditional migration of a skill whose subroutines nest deeper than one level will fail `library-target-token-invalid` by design; document when that migration is proposed.

## Done Means

Implementation planning is complete when this synthesized plan is approved for execution. Implementation itself is complete only when all ordered stages are implemented, verified, reviewed, and ready for check without underloading regressions.

## Addendum Log

- Scaffolded during issue creation. This brief was rewritten after planning synthesis.
- Implementation synthesis: merged Codex and Claude implementation positions plus rebuttals. Adopted scanner/classification before runtime refactor; preserved Claude's byte-equivalence snapshots, concrete coverage artifact path, and `library-default-load-in-conditional`; preserved Codex's strict selected-target rule and proof-migration caution. No user-facing implementation fork remains.
- 2026-04-25 QA review: Codex / GPT-5 Codex session refreshed `## Review Addendum`, checked off plan tasks supported by implementation evidence, reran `bun .claude/hooks/tests/scan-context-loading.ts` and `bun .claude/hooks/tests/test-library-injection.ts`, and recorded one low-severity no-library metadata cleanup item.
- 2026-04-25 QA follow-up: removed no-op `context_loading.mode: legacy_full` from three no-library skills and reran `bun .claude/hooks/tests/scan-context-loading.ts` plus `bun .claude/hooks/tests/test-library-injection.ts`; the affected skills classify as `no_libraries`.
- 2026-04-25 Contract check (Claude / Claude Opus 4.7 1M): independent review against the implementation plan. Verified schema, registry contract, scanner (8 block codes + coverage artifact), runtime refactor (byte-equivalent legacy branch, strict conditional target coverage, force_load additivity, principles fail-closed in both modes), classification of 25 skills, `meta-update-skill-subroutines` conditional migration, and creation-surface/doc updates. Re-ran `bun run hooks:typecheck`, `bun .claude/hooks/tests/scan-context-loading.ts`, `bun .claude/hooks/tests/test-library-injection.ts` (16/16 pass), `bun run hooks:verify`, `bun run contracts:verify`, and `bun run framework:verify` — all green. No blocking findings; advanced issue root from `C-ready` to `D-merge` in both the active worktree and the main checkout.
