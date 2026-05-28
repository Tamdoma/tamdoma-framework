# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the artifact contract surfaces for the PR blueprint.

Execution outcome sought: Blueprint-specific contract files or templates define runtime handoffs, hard deliverables, naming conventions, and verification checks.

Why this implementation matters now: Downstream prompt, copy, and browser phases need a shared file contract before they can safely exchange outputs.

Constraints and exclusions: Do not implement final deliverable generation here. Do not change unrelated SEO blueprint contracts.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves the artifact path model.

## Implementation Scope

- Add files under `.claude/workspaces/seo/data-led-pr-campaign/` if the blueprint umbrella exists or create it as part of this leaf.
- Define artifact templates/contracts for runtime and hard deliverables.
- Reference contracts from the blueprint manifest if that leaf has been implemented.

## Ordered Execution Structure

1. Read approved planning plan and blueprint manifest plan.
2. Inspect existing SEO umbrella folder conventions such as `.claude/workspaces/seo/satellite-network/`.
3. Create only necessary contract/template files.
4. Define runtime handoff names and hard deliverable names.
5. Add verification checklist for placeholder scans, research QA status, and file existence.
6. Update references from the blueprint manifest only if the manifest already exists.
7. Run targeted file existence and placeholder scans.
8. Run `bun run framework:verify` if framework files were added.

## Regression Checklist

- [ ] Existing SEO runtime folders are not modified.
- [ ] The contract does not require a fixed index/ranking output.
- [ ] Hard deliverables are not stored only in `.spec`.
- [ ] The design-system absence branch is explicit and blocking.

## Rollout Notes

This contract is a prerequisite for prompt and deliverable phases. It can be implemented before the skills exist, but the blueprint should mark enforcement as advisory until skills consume the contract.

## Done Means

- Contract files exist.
- The contract names every required runtime and hard deliverable.
- Placeholder and path scans pass.

## Framework Anchors

### Skills

- `.claude/skills/meta-create-blueprint/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- None.

## Doc/Code Tensions

None observed during the implementation grounding pass.

## Addendum Log

- 2026-05-27: Implementation brief seeded.

