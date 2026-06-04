# Implementation Brief — merge-divergence-tolerance

Seed: `issues/open/merge-divergence-tolerance.md`
Inherits: `issues/open/merge-divergence-tolerance/planning/plan.md` (decision context)

> This brief is a seeded scaffold. It is filled in after planning is synthesized and approved (`P-synth` → `I-draft`). The ordered execution steps below mirror the planning checklist and are refined once the three planning forks are resolved.

## Inherited Intent Snapshot

**Requested change.** Teach `merge-issue` to absorb benign path-disjoint divergence — disjoint concurrent `main` commits, and a branch carrying its own `issues/open/<slug>/` artifact snapshot — instead of hard-stopping.

**Execution outcome sought.** NORMALIZE re-baselines on disjoint `main` movement and stops only on run-write-set overlap; `merge-branch.ts` reconciles the issue's own folder delta to the control root instead of throwing; new behavior is fixture- and coverage-gated; control-root authority is preserved.

**Why this implementation matters now.** Pending planning approval; the live behavior dead-locks routine multi-issue merges.

**Constraints and exclusions.** Preserve control-root authority, the run-write-set overlap stop line, the merge file-class rules, FINALIZE folder removal, and the foreign-dirt tolerance. No consumer-app changes.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger.** Implementation begins after `plan.md` synthesis is approved and `state.yaml` advances to `I-ready`.

## Implementation Scope

Pending planning approval. Expected surfaces: `~/.claude/skills/merge-issue/SKILL.md` (NORMALIZE), `issues/.scripts/merge-branch.ts` (+ `--self-test`), `.claude/workflow/fixtures/tamdoma-merge-issue/` (new fixtures), `.claude/workflow/scripts/check-merge-recipe-coverage.ts` (new `KNOWN_COVERAGE` tokens), and — only if Fork 3 resolves to "defect" — a scoped edit to `implement-issue`/`check-issue` plus an `llm-context.md` boundary clarification.

## Non-Goals

Inherited from planning: no control-root weakening, no overlapping-divergence tolerance, no content-conflict rule changes, no FINALIZE change, no consumer-app changes.

## Deliverables

Pending — derived from the synthesized planning decision.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning approval.

## Ordered Execution Structure

Pending planning approval (mirrors planning Workstreams A–D once forks are resolved).

## Review Addendum

Pending implementation review.

## Regression Checklist

- [ ] `bun issues/.scripts/merge-branch.ts --self-test` passes with the reconcile assertion.
- [ ] `bun .claude/workflow/scripts/check-merge-recipe-coverage.ts --self-test` passes.
- [ ] Recipe coverage over `.claude/workflow/fixtures/tamdoma-merge-issue/` passes against the reworked `SKILL.md`.
- [ ] `bun run hooks:typecheck` clean.
- [ ] Foreign-dirt tolerance, file-class conflict handling, and FINALIZE removal unchanged (existing fixtures still pass).

## Rollout Notes

Pending planning approval.

## Done Means

Pending planning approval.

## Addendum Log

- 2026-06-04 — Seeded scaffold created during import. Awaiting planning synthesis before population.
