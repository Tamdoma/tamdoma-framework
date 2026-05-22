# Implementation Brief - Phase Contract Coverage

## Inherited Intent Snapshot

**Requested change.** Pending planning synthesis. The planning phase is deciding how to add a low-bloat phase-boundary contract coverage discipline that reuses existing framework validation and verification surfaces. The implementation must cover every current case by sweeping existing workspaces, blueprints, phases, handoffs, verification phases, and workspace-specific runtime/schema surfaces.

**Execution outcome sought.** Implementation should make blocking cross-phase promises name an enforcement owner, backfill the current framework surface, and make `framework:verify` fail when a blocking declaration is malformed, ownerless, or missing for a current phase boundary that declares a blocking cross-phase promise.

**Why this implementation matters now.** Existing issues repeatedly show downstream phases relying on promises that no existing schema, hook, deterministic verifier, skill gate, or `test-verify` phase owns. Implementation should prevent new orphan contracts without introducing a new runtime control plane.

**Constraints and exclusions.** Do not replace `handoff-v1`, `test-verify`, hook validation, or skill-specific gate scripts. Do not introduce a new runtime mode, global service, central contract database, or issue-folder runtime dependency. Do not mark a concrete sibling issue as solved unless this issue actually implements the verifier owner or proves the behavior is unnecessary.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger.** Implementation begins only after planning synthesis is approved and both planning consultant files contain substantive independent positions plus rebuttal addendums.

## Implementation Scope

Provisional pending planning synthesis. Expected scope:

- Define the selected local phase-contract coverage declaration shape.
- Extend the existing static verifier lane, likely `.claude/workflow/scripts/contracts-verify.ts`.
- Wire the verifier through existing `contracts:verify` and `framework:verify` paths.
- Backfill contract coverage declarations or explicit non-contract classifications across every current blueprint.
- Update the global blueprint template so future blueprints start with the pattern.
- Include workspace-specific phase-contract surfaces outside blueprint markdown when they carry data consumed by later phases.
- Produce sibling issue retirement guidance after the backfill proves which issues are redundant.

## Non-Goals

- No sibling issue deletion unless explicitly approved by the synthesized planning brief.
- No implementation of concrete sibling runtime fixes unless the synthesized planning brief folds a specific sibling into this issue.
- No new runtime mode.
- No catch-all review gate.

## Deliverables

Pending planning synthesis. Expected deliverables:

- Documentation updates for the selected vocabulary and authoring rule.
- Static verifier update in the selected existing verification script.
- Example declarations and fixture/test coverage.
- Reference-index update if new or renamed framework surfaces are added.
- Backfilled coverage declarations in current blueprint files:
  - `.claude/workspaces/global/blueprints/_template.md`
  - `.claude/workspaces/website/blueprints/technical-seo-fix.md`
  - `.claude/workspaces/website/blueprints/national-brand-website.md`
  - `.claude/workspaces/website/blueprints/local-business-website.md`
  - `.claude/workspaces/website/blueprints/ecommerce-website.md`
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
  - `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
  - `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
  - `.claude/workspaces/seo/blueprints/satellite-network.md`
  - `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`
- Coverage treatment for workspace-specific phase data surfaces:
  - `.claude/workspaces/seo/satellite-network/runbook.md`
  - `.claude/workspaces/seo/satellite-network/phase-input-map.json`
  - `.claude/workspaces/seo/satellite-network/schemas/*`
  - `.claude/workspaces/seo/satellite-network/scripts/*`
  - `.claude/workspaces/pitch/blueprints/client-pitch-presentation-config.json`
  - `.claude/workspaces/pitch/schemas/*`

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- Over-scoping into sibling runtime repairs.
- Creating a heavy registry that maintainers ignore.
- Static verification that only checks owner existence but gives false confidence about weak runtime checks.

## Ordered Execution Structure

Provisional pending planning synthesis:

1. Re-ground in `.claude/docs/reference-index.md` and the linked docs for every framework file touched.
2. Decide the exact local declaration syntax from the synthesized planning brief.
3. Extend `contracts:verify` to discover workspace manifests, blueprint markdown files, frontmatter phases, handoff sections, explicit verification phases, checkpoint declarations, and parallel execution declarations.
4. Add parser fixtures for valid coverage, malformed coverage, ownerless blocking coverage, advisory coverage, and a current-blueprint missing-coverage failure.
5. Update documentation and the global blueprint template with the selected pattern.
6. Backfill every current blueprint with local coverage declarations beside existing phase-boundary sections.
7. Add or validate coverage treatment for `seo/satellite-network` runbook, phase input map, schemas, scripts, examples, and README when those surfaces define phase-consumed data.
8. Add or validate coverage treatment for `pitch` config/schema surfaces when those surfaces define phase-consumed data.
9. For every current candidate contract with no real owner, either add the smallest owner in the existing verification layer selected by planning or classify it as advisory/not-yet-guaranteed and keep the sibling runtime issue open.
10. Write the sibling-retirement matrix after the buildout proves which folders are redundant.
11. Update `.claude/docs/reference-index.md` in the same edit pass for added, renamed, or removed framework files.

## Review Addendum

Pending implementation.

## Regression Checklist

Pending planning synthesis. Expected checks:

- [ ] `contracts:verify` fails for malformed blocking declarations.
- [ ] `contracts:verify` fails for ownerless blocking declarations.
- [ ] `contracts:verify` fails when a current blueprint handoff/phase boundary declares a blocking promise without coverage.
- [ ] `contracts:verify` accepts explicitly advisory declarations without treating them as runtime guarantees.
- [ ] `contracts:verify` scans every current workspace and blueprint listed in this brief.
- [ ] `contracts:verify` scans or explicitly classifies the workspace-specific phase data surfaces listed in this brief.
- [ ] `skills:scan` still passes.
- [ ] `hooks:typecheck` passes if TypeScript verifier code changes.
- [ ] `framework:verify` passes.
- [ ] Runtime validation does not read from `issues/`.

## Rollout Notes

Pending planning synthesis.

## Done Means

Pending planning synthesis. Expected done state:

- Every existing workspace and blueprint has been included in the coverage sweep.
- Every existing blueprint phase boundary is covered, advisory, or explicitly classified as not a blocking cross-phase contract.
- Every blocking contract points to an existing enforcement owner in the existing validation/verification layers.
- `global/blueprints/_template.md` carries the pattern forward for future blueprints.
- `framework:verify` proves the static coverage rule and current-surface backfill.
- The issue records which sibling folders can be deleted, kept, or deferred, with no deletion based only on prose similarity.

## Framework Anchors

### Skills

- Inherited from planning phase.

### Documentation

- Inherited from planning phase.

### Workflow

- Inherited from planning phase.

### Principles

- Pending implementation grounding.

### Root Artifacts

- Inherited from planning phase.

## Doc/Code Tensions

Pending implementation grounding pass.

## Addendum Log

- 2026-05-22: Initial implementation placeholder created during planning issue import.
- 2026-05-22: Added provisional all-case implementation buildout across existing workspaces, blueprints, phases, handoffs, verification phases, and workspace-specific runtime surfaces.
