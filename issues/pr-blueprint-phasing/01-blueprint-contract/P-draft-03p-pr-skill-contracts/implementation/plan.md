# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the approved skill creation or skill-update plan for the PR blueprint.

Execution outcome sought: Framework skills or subroutines exist for PR campaign drafting, research QA, and press release PDF rendering, following skill-shape standards.

Why this implementation matters now: The blueprint cannot run reliably if every phase delegates to generic or mismatched skills.

Constraints and exclusions: Do not broaden existing skills beyond their documented scope. Do not create skills without `kit/quickref.md`, validation checklist, and handoff requirements.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves the skill split.

## Implementation Scope

- Create or update skill folders under `.claude/skills/` as approved.
- Add kit/contracts/templates and subroutines only where needed.
- Update skill registry docs or reference index if required by implementation standards.

## Ordered Execution Structure

1. Re-read `.claude/guides/creating-skills.md`, `.claude/workflow/skill-shape-contract.md`, and `.claude/docs/naming-convention.md`.
2. Inspect existing candidate skills again for reuse.
3. Create approved skill folders using the framework shape.
4. Add `SKILL.md` frontmatter with schema version, output type, workspace, tools, and inputs.
5. Add `kit/quickref.md` and any contracts/templates.
6. Add subroutine files only for phase-specific procedures.
7. Ensure `SKILL.md` dispatch rules obey the plural `subroutines` contract.
8. Run `bun run skills:scan` or `bun run framework:verify`.
9. Update `.claude/docs/reference-index.md` if new framework surfaces require index coverage.

## Regression Checklist

- [ ] Existing `write-content` behavior remains unchanged.
- [ ] Existing pitch workspace skill remains scoped to client pitch presentations.
- [ ] No subroutine spawns another skill.
- [ ] No skill claims multiple unrelated deliverable classes.
- [ ] Every skill has output existence and placeholder checks.

## Rollout Notes

The blueprint should mark phases using these skills as missing/advisory until implementation lands and verification passes.

## Done Means

- Approved skill surfaces exist.
- Skill shape scans pass.
- Reference docs are updated when required.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-draft-pitch-copy/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/naming-convention.md`
- `.claude/docs/llm-context.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `.claude/guides/creating-skills.md`

## Doc/Code Tensions

None observed during the implementation grounding pass.

## Addendum Log

- 2026-05-27: Implementation brief seeded.

