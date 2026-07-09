# Implementation Brief

Parent seed: `issues/open/enforce-browser-core.md`
Issue root: `issues/open/enforce-browser-core/02-enforce-policy/02s-enforce-policy/`

## Inherited Intent Snapshot

- **Requested change**: Extend static scanning to the uncovered surfaces and add one runtime PreToolUse rule so framework browser work outside browser-core is deterministically blocked.
- **Execution outcome sought**: Pending planning synthesis.
- **Why this implementation matters now**: Inherited from the leaf planning brief.
- **Constraints and exclusions**: Inherited operator-locked decisions from the parent seed bind this leaf.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Pending planning synthesis approval (P-synth -> I-draft).

## Implementation Scope

Pending planning synthesis.

## Non-Goals

Inherited from the leaf planning brief.

## Deliverables

Pending implementation planning.

## Complexity Posture

Pending implementation planning.

## Risks

Pending implementation planning.

## Ordered Execution Structure

Pending implementation planning.

## Review Addendum

Pending.

## Regression Checklist

Pending implementation planning; the leaf planning brief's verification and preservation items carry forward.

## Rollout Notes

Rule ships blocking (no warn-first cycle) per operator-locked decision; dependency barrier requires leaf 01 landed before the zero-violations sweep.

## Done Means

Pending implementation planning.

## Grounding Anchors

- `.claude/docs/reference-index.md` - implementation lookup surface for the browser-policy scanner and enforcement engine.
- `.claude/hooks/infrastructure/enforcement/engine.ts` - live rule registration and execution contract checked against the index.

## Doc/Code Tensions

- `.claude/docs/reference-index.md` says `enforcement/engine.ts` loads every rule from `rules/`, but the live loader accepts only IDs present in `RULE_PRIORITIES`; implementation must register `browser-path-policy` there and update the index wording so an unregistered rule cannot be mistaken for active enforcement (Codex implementation grounding pass, 2026-07-09).
- The planning brief's acceptance criteria require blocked invocations to emit "a typed halt naming the canonical replacement", but both live engine-backed adapters block silently: `pretool-task.ts` and `pretool-skill.ts` call bare `exitBlock()` on `!result.allowed`, `exitBlock(message?)` in `hook-logger.ts` prints only when a message is passed, and the engine's `formatResult` is exported but invoked by no adapter. Satisfying the acceptance wording requires the wired adapters (Bash, Skill) to emit the engine's formatted block output on the block path (Claude implementation rebuttal grounding pass, 2026-07-09).

## Addendum Log

- 2026-07-09: Scaffold created at series materialization; awaiting planning synthesis.
- 2026-07-09: Doc/Code tension recorded during Claude's implementation rebuttal pass (silent-block adapter exit vs typed-halt acceptance wording).
