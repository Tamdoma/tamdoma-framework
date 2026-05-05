# Issue Series Structure

Pattern for breaking one large framework feature into a parallel-batched series of seeded issues that can each be implemented in its own git worktree without colliding with siblings.

This file is a structural reference for `consult-issue` when it converts a seed report into multiple downstream issue folders.

## When to use

Use this pattern when a single seed-issue describes a feature that:

- Spans multiple new skills, subroutines, or blueprint primitives
- Has a clear dependency layering (foundation -> leaves -> integration)
- Has natural parallelism inside each layer (multiple skills that touch disjoint files)
- Would take too long to implement sequentially as one issue

Do not use this pattern for single-skill bug fixes, doc edits, or any change that fits cleanly into one consult-issue cycle.

## Filesystem Layout

```
issues/
  P-draft-<systemic-slug>.md                    # The seed (this is what seed-issue produces)
  <series-slug>/                                # Series folder, one per seed
    01-<phase-slug>/                            # Numbered phase subfolder = one parallel batch
      P-draft-<issue-slug>.md                   # One file = one future consult-issue cycle
      P-draft-<issue-slug>.md
    02-<phase-slug>/
      P-draft-<issue-slug>.md
      ...
    NN-integration/                             # Final batch, usually 1 issue, sequential
      P-draft-<issue-slug>.md
```

Rules:

- Series folder slug matches the seed slug minus the `P-draft-seo-` style prefix when there is one (e.g., seed `P-draft-seo-satellite-network-blueprint.md` -> series folder `satellite-network/`).
- Phase folders are numbered with two digits and a kebab-case phase descriptor.
- Files inside a phase folder are flat `P-draft-*.md` seeds; each becomes its own full issue folder when consult-issue runs on it.
- Two seeds may live as siblings at `issues/` root if they describe separable but related framework features. Each seed produces its own series folder when consulted.

## Parallelization Rules

A phase subfolder defines a parallel batch. Two issues are safe to live in the same batch only if all of the following hold:

- They create or edit disjoint sets of files (no overlap on skill folders, blueprint manifests, shared subroutines, or shared schemas).
- They do not depend on each other's outputs at runtime (the orchestrator integration is the only place where they meet).
- They each have a self-contained acceptance test that does not require the others to exist.

If two candidate issues fail any of those tests, they belong in different phases (sequential), not the same phase.

The integration phase is always last and almost always single-issue. It is where the orchestrator wires together the leaf skills into the actual blueprint phase manifest. It must run sequentially after all upstream batches complete.

## Naming

- Phase folders: `NN-<phase-slug>/` (e.g., `01-foundation/`, `02-skills-content/`, `06-integration/`).
- Phase slugs name the domain of work, not the order (`skills-content`, `skills-build`, `skills-deploy`, `skills-status-and-maintenance`, `integration`). Avoid generic names like `phase-1` or `batch-2`.
- Issue files: `P-draft-<noun-phrase>.md`. The noun phrase names the systemic primitive being introduced (e.g., `P-draft-persona-generator.md`, `P-draft-cf-pages-deployer.md`). Avoid implementation-flavored names like `P-draft-add-typescript-file.md`.

## How seed-issue Feeds consult-issue

1. `seed-issue` produces a single root-level seed at `issues/P-draft-<systemic-slug>.md`.
2. The seed's `Recommended Direction` section embeds the full proposed series breakdown: phase folders, the issues inside each, the parallelization claim for each batch, and the integration issue at the end.
3. Operator runs `consult-issue` against that root seed.
4. `consult-issue` reads the embedded breakdown and produces the series folder + per-phase subfolders + per-issue `P-draft-*.md` seeds. Each downstream seed restates only the minimum context needed for that one piece of work, and references the parent seed for cross-cutting decisions.
5. Operator then runs `consult-issue` independently on each leaf seed (or in parallel via worktrees) to drive the dual-consult planning + implementation cycle for that single piece.

The parent seed is never deleted or replaced once spawned. It remains the canonical record of intent for the whole series.

## Halt and Failure Semantics

Halt-on-failure inside a phase batch is decided per-series in the parent seed. Default: failure of any leaf issue inside a batch does not block the other parallel issues in the same batch from completing, but it does block the series from advancing to the next phase. The integration phase will not start until every upstream issue is in `D-merge-...` state.

## Series Index

Maintain `issues/<series-slug>/SERIES.md` listing every phase, every issue inside it, and the current state prefix (`P-draft`, `I-ready`, `C-ready`, `D-merge`). `consult-issue` writes this file when it spawns the series and updates it as states change.

## Example

Seed: `issues/P-draft-seo-satellite-network-blueprint.md`

Generated series:

```
issues/
  P-draft-seo-satellite-network-blueprint.md
  satellite-network/
    SERIES.md
    01-foundation/
      P-draft-foundation-workspace-and-config.md
    02-skills-content/
      P-draft-persona-generator.md
      P-draft-schema-discovery-by-site-type.md
      P-draft-randomize-page-anatomy.md
      P-draft-authority-link-weaver.md
      P-draft-image-folder-bootstrap-and-helper-prompt.md
      P-draft-design-system-picker-from-pool.md
    03-skills-build/
      P-draft-dom-anonymizer.md
      P-draft-pbn-quality-audit.md
      P-draft-content-weaver.md
    04-skills-deploy/
      P-draft-cf-pages-deployer.md
      P-draft-cf-domain-purchaser.md
    05-skills-status-and-maintenance/
      P-draft-pbn-status-html-report.md
      P-draft-operator-tooling-design-system-bootstrap.md
      P-draft-drip-content-cadence.md
      P-draft-network-tear-down.md
    06-integration/
      P-draft-satellite-network-blueprint-orchestrator.md
```

01-foundation runs first (single issue, sequential). 02-05 are four parallel batches; every issue inside a batch can be opened in its own worktree without conflicting with its siblings. 06-integration runs last, after every issue in 01-05 reaches `D-merge-...`.
