# Seeded Framework Issue

## User Intent Snapshot

The operator wants the issue-series contract in `issue-series-structure.md` to be honored when a seeded issue is too large for one normal consult cycle. A root seed should be able to describe a complex issue series, and both general `consult-issue` and framework-specific `tamdoma-consult-issue` should materialize that series into phase subfolders and leaf seed reports.

## Observed Symptom

`issue-series-structure.md` defines a complex issue-series pattern where `consult-issue` converts one root seed into `issues/<series-slug>/`, numbered phase subfolders, per-leaf `P-draft-*.md` seed files, and `SERIES.md`.

The current seed and consult skill behavior does not expose that path. The seed skills write one root `issues/P-draft-<systemic-slug>.md` report, and the consult skills import that report as one canonical issue folder. There is no durable branch that detects a complex seed-series breakdown and creates the series folder shape.

## Expected Behavior

When a root seed report describes a complex issue series, `consult-issue` should create the issue-series folder structure instead of converting the parent seed into a single full issue folder.

The same behavior should exist in both variants:

- general `consult-issue`, for non-framework coding work
- `tamdoma-consult-issue`, for Tamdoma framework work with framework grounding

The seed skills should remain single-root-report writers, but they should know how to author a complex seed report whose `## Recommended Direction` contains the deterministic series breakdown that consult can consume.

## Violated Framework Intent

The framework uses issue lifecycle skills as a controlled planning and implementation lane for framework changes. The framework overview describes work as ordered phases handled by specialized skills, and the architecture doc names `issues/` as the mutable working surface for the consult/implement/check/merge lifecycle (`.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`).

`issue-series-structure.md` extends that lifecycle for oversized work by defining a parent seed plus parallelizable leaf seeds. The live consult behavior does not yet implement that documented shape, so complex framework work collapses back into one oversized issue.

## Why This Is Framework-Owned

This is framework-owned because the missing behavior is inside the issue lifecycle skills and their seed-import contract, not inside a consumer application.

The fix does not require app-specific files. It requires the global standard and Tamdoma issue skills to agree on a deterministic seed-series authoring and import contract.

## Broken Systemic Contract

The broken contract is:

1. `seed-issue` may describe one systemic framework problem as a root seed.
2. For complex issues, that root seed may contain a full issue-series breakdown.
3. `consult-issue` should consume that breakdown and create the series folder plus leaf seed files.
4. Each leaf seed should then be consultable as its own normal issue cycle, including parallel worktree use where sibling leaves do not touch overlapping files.

Today, step 3 is missing, and step 2 is not explicit enough in the seed skills to produce deterministic input for step 3.

## Scope Of The Framework Problem

In scope:

- Add a complex-series authoring rule to standard `seed-issue`.
- Add the same complex-series authoring rule to `tamdoma-seed-issue`.
- Add a complex-series import branch to standard `consult-issue`.
- Add the same complex-series import branch to `tamdoma-consult-issue`.
- Use only the relevant `issue-series-structure.md` contract: when to use a complex issue, how the series folder and numbered phase subfolders should look, how phase subfolders define parallel batches, and how the parent seed hands the breakdown to consult.
- Preserve the normal single-issue import path for ordinary seeds.

Out of scope:

- Implementing a new issue runner.
- Spawning subagents.
- Changing implement/check/merge semantics for normal issue folders.
- Moving the issue lifecycle out of `issues/`.
- Replacing the dual-consult process.

## Recommended Direction

Update the seed skills so a seed writer can mark a report as a complex issue series when the problem spans multiple disjoint implementation leaves. The seed still writes exactly one root-level `issues/P-draft-<systemic-slug>.md` file. For complex seeds, `## Recommended Direction` must include a structured issue-series breakdown:

- `Series slug`
- ordered phase folders using `NN-<phase-slug>/`
- leaf seed filenames inside each phase folder
- a per-phase parallelization claim
- any dependency barrier before the next phase
- a final integration phase when needed

Update the consult skills so the portable seed import flow branches after reading the root seed:

- If no issue-series breakdown exists, keep the current single-issue import behavior.
- If a valid issue-series breakdown exists, create `issues/<series-slug>/`.
- Create each numbered phase subfolder.
- Write one flat `P-draft-*.md` leaf seed file per listed leaf.
- Write `issues/<series-slug>/SERIES.md`.
- Preserve the parent root seed as the canonical intent record.
- Do not create a full `planning/` and `implementation/` issue folder for the parent seed.

Each generated leaf seed should restate only the context needed for that one leaf and reference the parent seed for cross-cutting decisions. The leaf seed then follows the existing consult import path when the operator runs `consult-issue` or `tamdoma-consult-issue` against it.

## Acceptance Criteria

- Standard `seed-issue` documents when and how to author a complex issue-series seed.
- `tamdoma-seed-issue` carries the same behavior while preserving framework grounding sections.
- Standard `consult-issue` detects a valid complex seed-series breakdown during portable seed import.
- `tamdoma-consult-issue` detects the same breakdown and applies Tamdoma framework grounding before writing series artifacts.
- Normal root seed imports still produce the current single canonical issue folder.
- Complex root seed imports produce:
  - `issues/<series-slug>/SERIES.md`
  - `issues/<series-slug>/NN-<phase-slug>/`
  - flat `P-draft-*.md` leaf seeds inside each phase subfolder
- Sibling leaf seeds are placed in the same phase only when their declared file/surface ownership is disjoint, they do not depend on each other's runtime outputs, and each has an independent acceptance test.
- The final integration phase is last when the series needs a wiring step.
- The parent seed is preserved and is not replaced by a full issue folder.
- Verification includes at least one fixture or dry-run review of a complex seed import and one ordinary seed import.

## Constraints And Exclusions

- Use `issue-series-structure.md` only for the complex issue decision and folder-shape contract.
- Do not import unrelated guidance from that file into implement/check/merge.
- Keep the seed output as one root report; the fan-out happens in consult import.
- Keep the standard and Tamdoma variants behaviorally aligned.
- Do not make ordinary single-issue seeds more verbose.
- Do not require user confirmation for every leaf when the seed already contains a deterministic breakdown.

## Sanitized Evidence Summary

The local framework root contains `issue-series-structure.md`, which says this file is a structural reference for `consult-issue` when converting a seed report into multiple downstream issue folders. Its layout describes a parent root seed plus `issues/<series-slug>/`, numbered phase folders, flat leaf `P-draft-*.md` seeds, and `SERIES.md`.

Inspection of the current standard and Tamdoma seed skills showed that they write exactly one root seed report and do not describe complex-series authoring. Inspection of the current standard and Tamdoma consult skills showed that portable seed import creates one normal issue folder and does not contain a series-materialization branch.

## Framework Context Anchors

### Skills

- global `seed-issue`
- global `tamdoma-seed-issue`
- global `consult-issue`
- global `tamdoma-consult-issue`

### Documentation

- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`

### Workflow

- None consulted.

### Principles

- None consulted.

### Root Artifacts

- `issue-series-structure.md`

## Doc/Code Tensions

- `issue-series-structure.md` states that `consult-issue` converts a complex seed report into a series folder with phase subfolders and leaf seed reports, but the current standard and Tamdoma consult skills only define single-issue portable seed import.
- `issue-series-structure.md` expects the seed's recommended direction to embed a full proposed series breakdown, but the current standard and Tamdoma seed skills do not define that authoring lane.
