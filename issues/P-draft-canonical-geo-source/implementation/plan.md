# Implementation Brief — Canonical Geo Source

## Inherited Intent Snapshot

**Requested change:** Implement the canonical-source contract decided during planning so that framework-owned section components consume link inventories from `_navigation-spec.json` (or whichever canonical source the planning phase confirmed) instead of from writer-authored content.

**Execution outcome sought:** A fresh framework build emits the new `canonical-data-sources.md` doc, the optional `dataSource` composition field, the derived-dataset content-extraction sub-step in `dev-build-astro`, the new composition validator gate, and the writer-side refusal in `extract-unit-specs`. A fixture project with a populated nav spec renders a county-hub city directory section without writer enumeration; the validator and writer-side refusal both HALT loudly when violated.

**Why this implementation matters now:** Silent-suppression of section content based on writer-authored enumeration of nav-resident entities is the exact failure mode the seed report observed. Until the contract is enforced at validator and writer-side surfaces, every future link-inventory section is one missing field away from rendering empty with no warning. The implementation closes that failure mode.

**Constraints and exclusions:**
- No schema-version bump on `composition-v1` (additive optional field only).
- No rename of any existing skill, subroutine, schema field, or framework file.
- No new framework dependency.
- No changes to the canonical site header — that work lives in sibling `P-draft-nav-rendering-layer`.
- No canonical section components added in this issue — that work lives in sibling `P-draft-canonical-local-business-sections`.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger:** Planning synthesis approved and the issue root promoted to `I-ready-canonical-geo-source` by the issue-state sync rule.

## Implementation Scope

Pending finalization once planning synthesis closes the four open forks. The expected target surfaces (mirroring `planning/plan.md` Workstreams 1-5) are:

- `.claude/docs/canonical-data-sources.md` — new file.
- `.claude/docs/reference-index.md` — Documentation table update.
- `.claude/docs/framework-overview.md` — Quick Reference row addition.
- `.claude/docs/llm-context.md` — Key Rules bullet addition.
- `.claude/skills/design-create-compositions/kit/contracts.md` — additive `dataSource` field on composition-v1 sections.
- `.claude/skills/design-create-compositions/SKILL.md` — example update.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — new Gate 8.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — new derived-datasets sub-step.
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` — projection vocabulary entry.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — writer-side refusal.
- `.claude/skills/write-content/kit/contracts.md` — one-line cross-reference.

- Phase Contracts refresh: `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` owns the advisory Phase Contracts row for `composition-maps` / `development-data-extraction`; promotion waits on `owner created by issue P-draft-canonical-geo-source` with `Promotion criterion: Runtime owner lands when `dataSource` validation, derived-dataset generation, and writer-side canonical-source refusal are implemented and covered by the build/composition verification lane.`

## Non-Goals

- Building canonical link-inventory section components themselves.
- Rewriting the canonical site header to honor mega-menu / dropdown panel shapes.
- Migrating any specific consumer project's writer content.
- Producing or consuming any new schema version of `composition-v1` or `navigation-spec-v1`.

## Deliverables

Pending planning synthesis. Same surfaces as Workstreams 1-5 in `planning/plan.md`. Each Workstream's deliverables become an ordered slice of this brief's execution checklist after synthesis.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- Touching `extract-unit-specs.md`'s refusal heuristic risks false positives on legitimate editorial fields. Mitigation per `planning/claude.md`: scan for enumeration shape, not single-value mentions.
- New Gate 8 in `composition-validator.md` interacts with existing Gates 1-7. Mitigation: insert Gate 8 after Gate 7 so existing gates' HALT order is preserved.
- Adding a single-writer pre-pass step in `content-extraction.md` must respect the existing concurrency note. Mitigation: reuse the same single-writer block that produces `navigation.json`.
- Projection vocabulary must be additive, not breaking. Mitigation: ship only the two projections needed by sibling issue and reserve a `## Projection Vocabulary` table for future additions.

## Ordered Execution Structure

Pending finalization at planning-synthesis time. Anticipated order:

1. Doc landing (`canonical-data-sources.md` plus the three doc-table updates).
2. Composition-v1 contract update (kit/contracts.md plus SKILL.md example).
3. `composition-validator.md` Gate 8 addition.
4. `dev-build-astro/content-extraction.md` derived-datasets sub-step plus `content-separation-patterns.md` projection table.
5. `write-content/prep/extract-unit-specs.md` refusal plus `write-content/kit/contracts.md` cross-reference.
6. Fixture verification per the planning brief's Verification checklist.

## Review Addendum

Empty. Populated during `check-issue` if rework is needed.

## Regression Checklist

- [ ] Existing composition-v1 sections without `dataSource` still validate and build identically.
- [ ] `NAV_PARITY_DRIFT` and `MISSING_NAV_SPEC` semantics unchanged.
- [ ] Existing `src/data/shared/navigation.json` output unchanged in shape and content.
- [ ] `dev-build-astro` parallel page assembly is unaffected (derived-datasets writer runs in the existing single-writer pre-pass window).
- [ ] No existing writer-template fields are flagged as canonical-source violations except legitimate enumerations of nav-resident entities.
- [ ] `composition-validator` HALT order for Gates 1-7 is preserved.

- [ ] Phase Contracts refresh literals remain present in this implementation brief: enforced_by: skill-gate-script, blocks_at_kind: skill-gate-script, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, meta-skill upkeep gate meta-update-skill-subroutines.

## Rollout Notes

- This is a framework-level change applied to skill source files. No project-level migration is triggered automatically.
- A short operator note in `canonical-data-sources.md` should describe how an existing consumer retires writer-enumerated enumeration fields and adopts `dataSource`.
- Pair the rollout with sibling `P-draft-canonical-local-business-sections` once that issue's component designs land; the consuming components are the first real exerciser of the new contract.

## Done Means

- All planning-brief checklist items implemented or explicitly deferred with rationale recorded.
- `framework:verify` (or the framework's equivalent verification entrypoint) passes.
- The fixture cases listed in `planning/claude.md` Checklist verify items pass.
- `.claude/docs/reference-index.md` updated and re-audit-ready.
- Issue root promoted to `C-ready-canonical-geo-source` on implementation completion.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `composition-maps` / `development-data-extraction`, `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Addendum Log

- Implementation brief seeded during issue ingestion from `issues/P-draft-canonical-geo-source.md`. Final ordered checklist will be derived from the synthesized `planning/plan.md`.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

## Framework Anchors

### Skills

- `.claude/skills/design-create-compositions/SKILL.md`, `kit/contracts.md`, `subroutines/finalize/composition-validator.md` — composition contract and validator gates.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `libraries/content-separation-patterns.md` — derived-dataset wiring and JSON data patterns.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `kit/contracts.md` — writer-side refusal.

### Documentation

- `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md` — doc-table additions.
- `.claude/docs/canonical-data-sources.md` — new framework doc landed in this issue.

### Workflow

- `.claude/workflow/orchestrator/kit/input-verification-prompts.md` — no changes expected.

### Principles

- `.claude/skills/_principles/principles-dev.md` — "Read Before Write" and "Simplicity Is Maintainability" anchor the additive-only posture.

### Root Artifacts

- None.

## Doc/Code Tensions

None observed during the implementation grounding pass. Tensions captured during planning are tracked in `planning/plan.md` and will be re-evaluated at synthesis.
