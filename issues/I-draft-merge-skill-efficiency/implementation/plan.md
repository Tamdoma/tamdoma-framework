# Implementation Brief — Merge Skill Efficiency Refactor

This file becomes execution-grade only after the planning phase reaches synthesis. While the planning phase is at `P-draft` or `P-synth`, this file carries only the inherited intent and a placeholder structure.

## Inherited Intent Snapshot

- **Requested change**: Refactor the four installed copies of `merge-issue` and `tamdoma-merge-issue` for efficiency, DRY, precision, and determinism without changing the merge outcome.
- **Execution outcome sought**: One canonical author-time source per skill, runtime mirrors materialized by an install script, parity enforced by a checksum verifier wired into `framework:verify`, shared Tamdoma anchor baked at install time, base SKILL.md reshaped fast-path-first with named edge-case recipes, dead support scripts removed, and a durable regression fixture capturing the `spawn-lane-mandate` (2026-05-25) friction transcript.
- **Why this implementation matters now**: A real merge run burned operator time and context tokens on edge cases the skill text did not cover. Each single-line fix today requires four manually-synchronized edits across `.claude` and `.codex` runtimes for base and variant.
- **Constraints and exclusions**:
  - No functional change to the happy-path merge outcome.
  - No new skill capabilities (no new HALT codes, override tokens, audit dimensions, broadcast surfaces).
  - No edits to consumer-project files; the install/parity script and any new canonical author-time location are the only repo additions.
  - Coordinate landing order with `P-synth-merge-audit-remediation`; recommended remediation-first.
  - Single-issue path (not series); planning brief justifies that choice against the seed's four-pass layout.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: prefer copy + checksum over symlinks, prefer install-time bake over runtime include, prefer removing dead scripts over re-purposing them.
- **Execution trigger**: Planning synthesis is approved by the operator; the synthesis brief records the resolved forks (canonical-install scheme, shared-anchor mechanism, determinism boundary, pass ordering, D6 correction, coordination order with `merge-audit-remediation`).

## Implementation Scope

To be expanded after planning synthesis. Should mirror the four workstreams (A: parity install, B: shared anchor extraction, C: internal DRY + reshape, D: determinism scripts + recipes) plus the cross-cutting hygiene work (E: dead-code removal and remaining-script triage, F: cross-reference fixes, G: coordination with remediation).

## Non-Goals

To be inherited from `planning/plan.md` after synthesis.

## Deliverables

To be enumerated from the synthesized planning checklist after synthesis. Each deliverable maps back to one or more seed defect IDs (A1–A11, B1–B3, C1–C8, D1–D8, E1–E7, F1–F4, G1–G4, H1–H3) so traceability is intact.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

To be expanded after planning synthesis.

## Ordered Execution Structure

To be filled from the synthesized planning ordering after synthesis. Preliminary order from Claude's planning position: Workstream A → B → C → D, with `merge-audit-remediation` landing first.

## Review Addendum

To be populated by `check-issue` after implementation.

## Regression Checklist

To be expanded after planning synthesis. Preliminary items:

- The four runtime SKILL.md files match the canonical sha256 after install.
- `bin/check-skill-parity` exits non-zero on induced drift.
- `scripts/audit-reference-index-drift.ts --dry-run` on a sample commit range returns the expected JSON structure.
- `scripts/classify-merge-for-docs-review.ts --dry-run` on a sample commit range returns the expected JSON structure.
- A clean FF merge on a fixture worktree produces a ≤ 6-line happy-path report.
- The 8 named edge-case recipes (D1–D8) are present in the runtime base SKILL.md.
- `clean-temp-done.ts` and `rename-temp-done.ts` are absent from all install trees.
- The Tamdoma overlay's runtime SKILL.md contains the baked framework-anchor block.

## Rollout Notes

To be added if rollout risk is non-trivial after synthesis. The refactor lands as one PR per workstream; intermediate states are reviewable.

## Done Means

- All workstreams in the synthesized planning brief have landed.
- `framework:verify` passes with the new parity + audit + classifier + skill-shape scripts.
- The `spawn-lane-mandate` transcript fixture replays cleanly against the new skill text — every operator tool call from that session is either pre-named in a recipe or is the skill's prescribed sequence.
- No defect ID from the seed (A1–A11 through H1–H3) is open without an explicit "deferred to follow-up" record in the addendum log.

## Addendum Log

- 2026-05-25 — Placeholder file created during issue scaffolding by `tamdoma-consult-issue`. Awaits planning synthesis before becoming execution-grade.

## Framework Anchors

### Skills

- `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md`
- `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md`
- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md`
- `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/naming-convention.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/scripts/contracts-verify.ts`

### Principles

- `.claude/skills/_principles/principles-meta.md`

### Root Artifacts

- `issues/P-draft-merge-skill-efficiency.md`
- `issues/P-synth-merge-audit-remediation/planning/plan.md`
- `package.json`

## Doc/Code Tensions

To be inherited from `planning/plan.md` after synthesis.
