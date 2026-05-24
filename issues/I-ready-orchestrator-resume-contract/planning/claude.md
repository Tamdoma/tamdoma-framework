# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/global/blueprints/_template.md` for resumed phase startup / compact boundary with reason_blocking_not_owned: owner created by issue P-draft-orchestrator-resume-contract. Promotion criterion: Runtime owner lands when resume-state persistence and compact-boundary validation are wired into the orchestrator hook path. On promotion, make it blocking with enforced_by: hook, blocks_at_kind: hook, and evidence `.claude/hooks/validation/validate-orchestrator-work.ts`. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/global/blueprints/_template.md` and resumed phase startup / compact boundary.
- [ ] Required literals are present: enforced_by: hook, blocks_at_kind: hook, evidence `.claude/hooks/validation/validate-orchestrator-work.ts`, meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-orchestrator-resume-contract and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

Pending independent planning position rebuttal - reset by Refresh Sibling Plans umbrella refresh pass.

## Addendum Log

- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- 2026-05-20 — Initial Claude independent planning position written from `planning/plan.md` and live framework files (`.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/docs/concepts.md`, `.claude/docs/naming-convention.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator/state-and-modes.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/schemas/state-root.schema.yaml`, `.claude/workflow/templates/workspace-state-template.md`, `.claude/skills/admin-design-mini-blueprint/SKILL.md`, `.claude/hooks/{pretool,posttool,userprompt,validation}/`).
