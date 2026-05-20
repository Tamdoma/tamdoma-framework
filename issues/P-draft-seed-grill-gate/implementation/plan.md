# Implementation Plan — Seed Grill Gate

## Inherited Intent Snapshot

- **Requested change**: Add `## Seed Grill Gate` plus a single `## Workflow` step insertion to all four global seed-issue variants (`~/.claude/skills/seed-issue/SKILL.md`, `~/.claude/skills/tamdoma-seed-issue/SKILL.md`, `~/.codex/skills/seed-issue/SKILL.md`, `~/.codex/skills/tamdoma-seed-issue/SKILL.md`).
- **Execution outcome sought**: All four files carry structurally identical gate text, an inserted "Seed grill pass" step between current step 2 and current step 3 of `## Workflow`, renumbered subsequent steps, and zero edits to any other section. The companion consult-issue surface remains untouched.
- **Why this implementation matters now**: Pending planning synthesis approval. This plan exists as a scaffold awaiting `I-draft`.
- **Constraints and exclusions**: Inherited verbatim from `planning/plan.md` `## Non-Goals`. Do not modify `## Report Structure`, `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Sanitization Rules`, `## Handoff To Consult Issue`, `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format`. Do not touch any consult-issue file or `issue-series-structure.md`. Do not introduce a new section or file for grill capture.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The implementation is conceptually one new section plus one workflow step insertion per file; do not stack additional prose.
- **Execution trigger**: Implementation begins when the issue root advances to `I-ready-seed-grill-gate` (planning synthesis approved + implementation synthesis complete).

## Implementation Scope

Pending. Will be inherited from `planning/plan.md` `## Scope` and refined during implementation synthesis.

## Non-Goals

Pending. Will be inherited from `planning/plan.md` `## Non-Goals`.

## Deliverables

Pending. Anticipated: four edited SKILL.md files matching the per-file edit shape.

## Complexity Posture

Pending. Default: minimal-diff parallel edit across four files.

## Risks

Pending. Anticipated risks for implementation synthesis to weigh:

- Drift in `### Forbidden-pattern guard` wording across the four files.
- Hidden cross-references inside the four files to current `## Workflow` step numbers (3–6) that would silently break when the steps renumber to 4–7.
- Tamdoma-variant docs-grounding text drift if the edit accidentally touches `## Framework Context Anchor` or sibling tamdoma-only sections.

## Ordered Execution Structure

Pending implementation synthesis.

## Review Addendum

Pending checking-phase findings.

## Regression Checklist

Pending implementation synthesis.

## Rollout Notes

Pending implementation synthesis.

## Done Means

Pending implementation synthesis. Anticipated:

- All four target SKILL.md files saved with the gate and workflow amendment.
- Verification checklist from `planning/plan.md` Workstream C passes.
- No consult-issue file or `issue-series-structure.md` modified.

## Addendum Log

- Scaffold created during planning import. Awaiting planning synthesis approval and implementation-phase entry.
