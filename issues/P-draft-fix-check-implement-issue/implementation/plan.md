# Implementation Plan — fix-check-implement-issue

> Skeleton only. The implementation phase will be filled in after planning synthesis is approved and the consult flow advances the issue to `I-draft-fix-check-implement-issue`.

## Inherited Intent Snapshot

- **Requested change:** Pending. Carry forward from the synthesized `planning/plan.md` once approved.
- **Execution outcome sought:** Pending.
- **Why this implementation matters now:** Pending.
- **Constraints and exclusions:** Pending. Inherit the planning constraints: no new mental models, phases, file roles, state prefixes, sections, or required artifacts; rule wording must not name any specific framework, stack, or repo; surrounding rules must not be rewritten beyond the minimal insertion; do not change `consult-issue`, `seed-issue`, or `merge-issue`; preserve preexisting Codex-only reviewer identity fields in `check-issue`'s Review Addendum format.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The issue itself is about complexity-minimal authorship — the implementation must model the discipline it is trying to encode.
- **Execution trigger:** Pending.

## Implementation Scope

Pending. Will list the four `SKILL.md` files in scope and the exact sections each rule lands in.

## Non-Goals

Pending. Inherit from `planning/plan.md`.

## Deliverables

Pending. Will include:

- updated `C:\Users\ijura\.claude\skills\implement-issue\SKILL.md`
- updated `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md`
- updated `C:\Users\ijura\.claude\skills\check-issue\SKILL.md`
- updated `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`

## Risks

Pending. Anticipated:

- wording drift between the Claude and Codex copies of each skill
- accidental rewrite of surrounding rules beyond the minimal insertion
- carve-out wording that becomes a loophole (any new code can be argued as "fitting nothing")
- carve-out wording that is too strict and chills legitimate new work

## Ordered Execution Structure

Pending.

## Review Addendum

_None yet. `check-issue` will create or refresh this section on the first review pass._

## Regression Checklist

Pending. Will include:

- no new section, heading, state prefix, or required artifact in any of the four skill files
- no rewrites of `## Execution Workflow`, `## Editing Standard`, `## Mandatory QA Reviewer Pass`, `## Verification Standard`, `## Review Contract`, `## Review Standard` beyond the minimal insertion
- no host-codebase-specific examples or stack names baked into the rule wording
- equivalent rule wording across Claude and Codex copies of each skill (preserving preexisting Codex-only reviewer identity fields in `check-issue`)
- no edits to `consult-issue`, `seed-issue`, or `merge-issue`

## Rollout Notes

Pending. Skill source lives under each user's home directory (`~/.claude/skills/` and `~/.codex/skills/`); changes take effect on the next session that loads the skill.

## Done Means

Pending. Will require all acceptance criteria from `planning/plan.md` to be verifiable in the four updated skill files.

## Addendum Log

- 2026-05-09 — Implementation plan skeleton seeded. To be filled in after planning synthesis is approved.
