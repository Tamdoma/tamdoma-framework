# Implementation Brief — Markdown Leak Walker Coverage

Seed: `issues/open/P-draft-leak-walker-coverage.md`
Planning brief: `issues/open/leak-walker-coverage/planning/plan.md`

> Implementation phase not yet started. This brief is a seeded scaffold; it is filled in after planning is synthesized and approved (`P-synth -> I-draft`). The inherited intent below is carried from planning so the eventual execution plan stays anchored.

## Inherited Intent Snapshot

- **Requested change:** Add `table-leak` and `image-leak` rules to the walker's `LEAK_PATTERNS`, plus negative/positive fixtures in both consumer corpora and a contract-doc update.
- **Execution outcome sought:** Raw table markdown and external-URL image markdown fail the `markdown-leak-dist` gate; rendered tables/images do not.
- **Why this implementation matters now:** Production HTML shipped unrendered table and image markdown past a gate that claims to prove the opposite.
- **Constraints and exclusions:** Framework-only; no consumer `md()` edits; no markdown library; no `!<a>` fragment detection; no parser min-feature-set doc; no blockquote/HR/nested-list patterns.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Both new rules follow the existing `LEAK_PATTERNS` shape and the line-anchored `gm` style already used by `heading-leak`.
- **Execution trigger:** Filled after planning synthesis and approval.

## Implementation Scope

(To be detailed at `I-draft`. Inherited targets: `markdown-leak-walker/index.js`, both consumer `fixtures/markdown-leak/{fail,pass}` corpora, `markdown-leak-walker.md`.)

## Non-Goals

Inherited from planning `## Non-Goals`.

## Deliverables

Inherited from planning `## Deliverables`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

(To be detailed at `I-draft`.)

## Ordered Execution Structure

(To be detailed at `I-draft`.)

## Review Addendum

(Pending implementation review.)

## Regression Checklist

(To be detailed at `I-draft` — minimum: every pre-existing fixture still passes; both consumer self-tests green; separator pattern does not false-positive on breadcrumb/prose.)

## Rollout Notes

(To be detailed at `I-draft`.)

## Done Means

Inherited from planning `## Done Means`.

## Addendum Log

- 2026-06-30 — Seeded scaffold created during planning materialization from `issues/open/P-draft-leak-walker-coverage.md`.
