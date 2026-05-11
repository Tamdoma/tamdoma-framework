# Implementation Plan — framework-bound-issue-skills

## Inherited Intent Snapshot

- **Requested change**: Execute the copy-and-augment of the six base issue skills into their `tamdoma-*` variants across both `C:/Users/ijura/.codex/skills/` and `C:/Users/ijura/.claude/skills/`, per the synthesized planning plan.
- **Execution outcome sought**: Twelve new skill folders exist (six Codex + six Claude). Each is byte-identical to its corresponding source plus the locked augmentation diff. The base issue skills are untouched. `quick_validate.py` passes on all twelve. Required-term and forbidden-term scans pass. The Codex-vs-Claude byte-equality assertion holds for every variant except where the source base skills already diverge.
- **Why this implementation matters now**: Without the variants installed and validated, the framework's issue lifecycle remains procedurally valid but semantically detached from the framework's own documentation map. Every framework issue worked between now and install risks drifting from the canonical vocabulary the framework documents.
- **Constraints and exclusions**: Copy operations only — no rewrites. No edits to base issue skills. No edits to `.claude/docs/` from this implementation. No new Codex-vs-Claude divergence beyond what already exists. No framework-native `.claude/skills/` repo skills. No `AskUserQuestion` / `request_user_input` / forced-question-loop language.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The augmentation should be one canonical block plus per-variant artifact clauses; resist any urge to introduce a parallel skill-runtime abstraction.
- **Execution trigger**: The synthesized planning `plan.md` is approved, both implementation consultant files contain substantive independent positions plus substantive rebuttal addendums, and the implementation synthesis brief is approved.

## Implementation Scope

Pending — to be populated when the implementation phase opens (`I-draft`).

## Non-Goals

Pending — see seed `## Constraints And Exclusions`.

## Deliverables

Pending — synthesized implementation plan will enumerate exact file paths.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending.

## Ordered Execution Structure

Pending.

## Review Addendum

Pending.

## Regression Checklist

Pending — must verify each base issue skill is unchanged and each Codex-vs-Claude divergence point in the base skills is carried verbatim into the `tamdoma-*` copies.

## Rollout Notes

Pending.

## Done Means

Pending.

## Framework Anchors

To be populated during `I-draft` from the planning plan's anchor list plus any additional surfaces the implementation phase touches.

## Doc/Code Tensions

Pending — to be populated during the implementation grounding pass.

## Addendum Log

- Initial scaffold: created during consult-issue import on 2026-05-11. Implementation phase remains in `I-draft` state pending planning synthesis.
