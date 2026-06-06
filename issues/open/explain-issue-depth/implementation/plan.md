# Implementation Brief

Seed: `issues/open/explain-issue-depth.md`
Issue root: `issues/open/explain-issue-depth/`
Inherited from: `planning/plan.md`

## Inherited Intent Snapshot

- **Requested change:** Promote three teaching moves (domain-primitive grounding, required worked example, inline failure annotation) from implicit/optional to required output elements in `explain-issue/SKILL.md`, mirrored across both the Claude and Codex copies.
- **Execution outcome sought:** Both byte-identical copies of `SKILL.md` carry the three rules as mandatory contract elements, integrated into existing sections.
- **Why this implementation matters now:** The endorsed `consent-lifecycle-gap` explanation delivered all three moves by improvisation; the contract must guarantee them so the quality is the floor, not a lucky ceiling.
- **Constraints and exclusions:** Surgical, additive only; preserve existing structure, section order, tone, and output shape; no new top-level sections; do not duplicate existing guidance; edit both copies in lockstep and verify byte-parity.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Planning is approved and synthesized into an agreed placement table; both implementation consultant positions plus rebuttals exist and are synthesized into an `I-ready` execution plan.

## Implementation Scope

To be detailed during the implementation planning phase, after planning is approved. Expected surfaces:

- `~/.claude/skills/explain-issue/SKILL.md` — add the three additive rules to the sections agreed in planning synthesis.
- `~/.codex/skills/explain-issue/SKILL.md` — receive the identical change.

## Non-Goals

- Structural rewrite, section reordering, or output-shape change.
- New top-level sections.
- Parity-guard tooling.
- Editing `agents/openai.yaml`.

## Deliverables

- Edited `SKILL.md` in both agent homes, byte-identical.
- Recorded byte-parity verification (empty `diff`).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- Silent drift between the two copies if edits are applied independently rather than copied.
- Accidental duplication of existing guidance (e.g. the jargon rule) inflating the contract.
- Wording that changes behavior beyond the three intended moves (scope creep into output shape).

## Ordered Execution Structure

Pending implementation planning. Will be populated from the approved placement table in `planning/plan.md`.

## Review Addendum

Pending implementation phase.

## Regression Checklist

- [ ] No existing section removed or reordered.
- [ ] No new top-level section added.
- [ ] No existing rule duplicated.
- [ ] Both copies byte-identical (empty `diff`).

## Rollout Notes

Low risk: documentation-only contract edit to two skill definition files. No runtime code path changes.

## Done Means

Both byte-identical copies of `SKILL.md` carry the three mandatory teaching-move rules inside existing sections, structure unchanged, parity verified.

## Addendum Log

- 2026-06-06: Implementation brief scaffolded during seed import. Awaiting planning approval before implementation planning begins.
