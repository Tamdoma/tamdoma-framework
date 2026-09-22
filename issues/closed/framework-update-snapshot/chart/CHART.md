# Chart: framework-update-snapshot

## Destination
One deterministic command replaces framework-owned machinery in a consumer with a pinned release, never reads or writes the spec tree or workspace folders, leaves one commit naming the release SHA, and is measured against explicit time targets. Operator hierarchy: simplicity and clarity, cost, speed, quality.

## Forks taken
- [Mechanism](forks/mechanism.md): git-backed owned snapshot at current paths, no merge, no plugin (2026-09-21, Q1A).
- [Ownership](forks/ownership.md): release = main minus issues/, everything shipped including akrogon.yaml (seed-issue routing), CLAUDE.md, README.md, learnings/, .github/; muse-audit.md deleted upstream (2026-09-21).
- [Spec boundary](forks/spec-boundary.md): the update never reads or writes the spec tree, no reports, no reconciliation (2026-09-21, Q5A).
- [Measurement](forks/measurement.md): local replay of a real consumer at its pre-update commit, hashes outside the write set, hyperfine targets, improvement loop inside the leaf (2026-09-21, Q7A).

- [Local edits](forks/local-edits.md): stop-and-list, seed-issue pointer, `--overwrite` records the loss, installed-release marker (2026-09-21, Q3A).
- [Gates](forks/gates.md): zero prompts, six deterministic exits, never stash or clean (2026-09-21, Q4A).
- [Transition](forks/transition.md): each consumer runs its current updater one last time, forwards stay one more release, no bootstrap (2026-09-21, Q6A).

## Forks open

## Fog

## Off route
- Plugin or package distribution of the machinery: fails "functionality stays" today (namespaced skills, two-key plugin settings, 48 skill scripts and 36 hook files addressing project-root paths). Later horizon.
- Copier, cruft, PR-sync, subtree, submodule: different ownership contracts (consumer-editable scaffolding or bidirectional component), see slots/research-B.md.
- A separate workspace migration or doctor command: distinct destination.

Handed off 2026-09-21
