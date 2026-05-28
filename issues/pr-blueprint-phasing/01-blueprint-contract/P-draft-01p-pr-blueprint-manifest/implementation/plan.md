# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the SEO-workspace `data-led-pr-campaign` blueprint manifest after planning approval.

Execution outcome sought: A valid pure-manifest blueprint with checkpointed ChatGPT PR workflow phases, hard deliverable paths, and visible Phase Contracts.

Why this implementation matters now: The workflow cannot become repeatable until it has a durable blueprint entrypoint that the orchestrator can select.

Constraints and exclusions: Do not implement prompt templates, skills, browser packs, or PDF rendering in this leaf. Do not hard-code a client.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start only after planning synthesis approves the final phase list and target manifest path.

## Implementation Scope

- Create `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- Reference, but do not embed, future umbrella artifacts under `.claude/workspaces/seo/data-led-pr-campaign/`.
- Define phases, handoffs, checkpoints, constraints, skill sufficiency, and Phase Contracts.

## Ordered Execution Structure

1. Re-read the approved planning plan and sibling contract issues.
2. Read the SEO workspace manifest and existing SEO blueprint examples.
3. Draft frontmatter with valid schema fields.
4. Write concise phase narratives with dispatch behavior.
5. Add handoff criteria and user checkpoint descriptions.
6. Add Phase Contracts for blocking, advisory, and no-blocking surfaces.
7. Add skill sufficiency analysis with missing skills from `pr-skill-contracts`.
8. Run `bun run contracts:verify`.
9. Run any available blueprint schema validation or `framework:verify` subset.
10. Fix only findings related to this blueprint.

## Regression Checklist

- [ ] Existing SEO blueprints remain unchanged.
- [ ] No prompt library is placed inside `.claude/workspaces/seo/blueprints/`.
- [ ] No client-specific data appears in the manifest.
- [ ] The manifest stays frontmatter plus prose only.
- [ ] The blueprint references `seo/deliverables/pr/` as hard output root.
- [ ] The workflow cannot proceed from research to final copy without research QA approval in the stated contracts.

## Rollout Notes

The blueprint should remain not-ready for real runs until sibling leaves implement artifact contracts, prompt templates, browser recording, and verification.

## Done Means

- Manifest exists at the target path.
- Verification commands pass or report only unrelated pre-existing findings.
- The implementation log names any remaining advisory contracts.

## Framework Anchors

### Skills

- `.claude/skills/meta-create-blueprint/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `.claude/schemas/blueprint.schema.yaml`

## Doc/Code Tensions

None observed during the implementation grounding pass beyond the planning note that `issue-series-structure.md` is absent.

## Addendum Log

- 2026-05-27: Implementation brief seeded during series materialization.

