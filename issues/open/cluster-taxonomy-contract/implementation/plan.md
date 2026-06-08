# Implementation Brief

Imported from seed: `issues/open/cluster-taxonomy-contract.md`

## Inherited Intent Snapshot

**Requested change** — Make `cluster_taxonomy` carry one deterministic, documented meaning across every precedence consumer, align the producer default shape with the consumer/verification contract, and rebuild discovery's SERP query from multi-word service-and-location anchor intent.

**Execution outcome sought** — Edited subroutine docs and verification/fixtures such that one declared value resolves identically everywhere, the shipped default is in-contract, and discovery queries preserve multi-word intent.

**Why this implementation matters now** — A live run produced contradictory clustering and returned non-competitor reference domains; the contract and the query-derivation rule are the root cause.

**Constraints and exclusions** — Keep the precedence explicit and total; preserve discovery filtering/dedupe/ranking/cap; keep independent of the separately-seeded SERP endpoint/response defect; no per-target hand-edits; no remediation of the exposing run.

**Complexity posture** — Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger** — Populate this brief only after planning is approved (`P-synth` → `I-draft`) and the three planning forks are resolved.

## Implementation Scope

Pending. Derived from the approved planning decision; do not pre-commit execution detail before planning resolves Forks A, B, and C.

## Non-Goals

- SERP endpoint/response defect (separately seeded).
- Discovery selection/filtering/dedupe/ranking/cap changes.
- One-off remediation of the exposing run; per-target vocabulary authoring.

## Deliverables

Pending planning approval. Expected surfaces: `analysis/anchor-cluster-keywords.md`, `prep/target-resolution.md`, the precedence-consumer docs, `analysis/competitor-discovery.md`, and the canonical-pull verification/fixtures.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning approval.

## Ordered Execution Structure

Pending planning approval.

## Review Addendum

Pending.

## Regression Checklist

Pending planning approval.

## Rollout Notes

Pending planning approval.

## Done Means

Pending planning approval.

## Addendum Log

- 2026-06-08 — Scaffold created during seed import. Held pending planning approval.
