# Implementation Brief — fix-merge-skills

## Inherited Intent Snapshot

**Requested change:** Encode the deterministic five-stage merge routine (NORMALIZE → AUDIT → CLASSIFIED MERGE → DETERMINISTIC FINALIZE → RESIDUE SWEEP) into the `merge-issue` / `tamdoma-merge-issue` global user-skills and their framework-native helpers.

**Execution outcome sought:** F1–F5 each resolve deterministically; merged residue never accumulates; shared registries are never blind-overwritten; the audit cannot be misinvoked; the in-repo merge tests and recipe coverage stay green.

**Why this implementation matters now:** The pending 03p merge and the rest of `pr-blueprint-phasing` will repeat the 02p potholes until this lands.

**Constraints and exclusions:** Four `SKILL.md` files stay byte-identical modulo line endings; default-keep on any destructive cleanup; no change to build/seed/consult/implement/check flows; minimal diffs; no broad fallbacks.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger:** Planning synthesis is approved (`P-synth → I-draft`), then both implementation consultant positions + rebuttals complete (`I-draft → I-synth → I-ready`).

## Implementation Scope

Pending implementation-phase consultant work. Decision-bearing scope is fixed by the approved `planning/plan.md`; this brief is the execution contract once planning synthesis is approved.

## Non-Goals

Per `planning/plan.md` Non-Goals.

## Deliverables

Per `planning/plan.md` Deliverables (Workstreams A, B, C).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending implementation-phase consultant work; carry forward `planning/plan.md` Risks.

## Ordered Execution Structure

Pending implementation-phase consultant work. Expected ordering: Workstream A (framework-native scripts + tests + fixtures + reference-index row) before Workstream B (global skill text), with Workstream C (coverage + parity + dry-run) gating completion.

## Review Addendum

Pending review-phase repair items.

## Regression Checklist

Pending implementation-phase consultant work; must include `bun run hooks:typecheck`, `bun run hooks:verify`, recipe coverage, and four-file parity.

## Rollout Notes

Skill edits (Workstream B) are outside this repo's version control and cannot be rolled back by this issue's merge; treat as a reviewed manual change with the parity gate as the safety net.

## Done Means

Per `planning/plan.md` Done Means.

## Addendum Log

- 2026-05-29: Implementation scaffold seeded during issue creation. Awaiting planning synthesis approval before implementation consultant passes.
