# Merged map: legacy-lifecycle-residue

## 1. Seed verification

| report | live tree 2026-09-12 | attribution |
|---|---|---|
| self-test-flake-issue-master-watchdog.md | `issues/.scripts/issue-master-watchdog.ts` and its `issue-master/watchdog/` tree deleted in 9cc65bf3a. No live reference outside `issues/worktrees` and `issues/history`. | (both) |
| reference-index-rows-lost-in-branch-rebuild.md | `.claude/docs/reference-index.md` gone. `docs/reference-index.md` is a 15-line prose index with no per-file rows. The three satellite token test files are on main. `audit-reference-index-drift.ts` reads `grounding.index` and its self-test is green. | (both); test files on main and unmerged `worktree-design-tokens-path` branch noted by (B) |
| stylesheet-invariant-plan-self-description-drift.md | Plan path deleted in f08f60726 ("remove merged issue folder"). The drift was real at 583c70d3a; the later "close plan consistency findings" commit 5fe272ee4 touched only yaml state. | (both); commit-level confirmation (B) |

## 2. Material forks

- **F1 Disposition of the three reports: drop all.** (both) Each named surface is deleted or reshaped. No repair target exists.
- **F2 `issues/.scripts` residue: separate intake, not this chart.** (both) 42 files remain. `package.json` wires `docs:audit-drift`, `docs:classify-merge`, `quality:maintainer`, and `framework:verify:core` runs `bun issues/.scripts/lifecycle.ts --self-test`. `.claude/hooks/tests/test-merge-docs-scripts.ts` imports from it (A). It is live machinery with blast radius on the verify chain, so it needs its own grill: keep, migrate to akrogon, or delete.
- **F3 Stale `docs/reference-index.md` "Issues lifecycle" bullet pointing at `issues/.scripts/lifecycle.ts`: evidence for F2, not a fix here.** (B) The bullet is only wrong if `.scripts` is retired.
- **F4 `issues/config.legacy.yaml` still points `grounding.index` at `.claude/docs/reference-index.md`.** (B) Fold into the F2 intake.

## 3. Practitioner questions and pitfalls

- Chart the `.scripts` residue now as new intake, or defer until akrogon settles? (B)
- Drop needs a written record in CHART.md Out Of Scope so provenance dedupe blocks re-import. (A)
- Pitfall: reading S2 as "restore the index rows". The new index has no rows. (both)
- Pitfall: reading S3 as "three one-line edits". The file is gone; restore has no justification. (B)
- Pitfall: assuming `.scripts` is dead because the lifecycle moved. Deleting files without unwiring package.json breaks the gate. (both)
- Pitfall: deleting the legacy `issues/open/*.md` source files. Shapes keep source files unchanged. (A)
- Collision check: open leaves own hooks tests and skill lanes; F2 would touch package.json scripts, which neither owns. Confirm at F2 intake time. (B)

## 4. Proposed disposition

Drop all three, no handoff. (both) Record the `.scripts` residue (F2 to F4) as one new operator-intake chart, drained on its own turn. (both)
