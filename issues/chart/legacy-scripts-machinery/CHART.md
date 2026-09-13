# Chart: legacy-scripts-machinery

## Destination
`issues/.scripts` is gone, no root script, hook test, doc index line or legacy config points at the old issue lifecycle, `framework:verify:core` and `hooks:selftest` run green, and any job the old scripts still performed (index drift audit, quality maintainer, merge docs classification) is either done by akrogon or removed on purpose.

## Decisions So Far
Operator lock carried from ../legacy-lifecycle-residue/decisions/disposition.md: everything moves to akrogon, nothing old is kept. Keep-in-place is foreclosed.

Settled in mapping, both slots agree (2026-09-13, slots/map-merged.md and slots/map-rebuttal-B.md): delete `issues/.scripts`, `issues/config.legacy.yaml`, `pull-init-issues-payload.ts` with its root script and AREA.md line, `.gitattributes:2`, `classify-merge-for-docs-review.ts`, `check-merge-recipe-coverage.ts`, fixture dir `.claude/workflow/fixtures/tamdoma-merge-issue/`, the `docs:*`, `quality:*` and `issues:pull-init-payload` root scripts, the three legacy lines in `framework:verify:core`, and the merged-issue-roots half of `merge-docs-scripts.test.ts`. Rewrite `docs/reference-index.md:12` and `.claude/docs/framework-overview.md:540` to name akrogon and `issues/config.yaml`. `framework:verify:core` is red today (lifecycle self-test exits 1), so acceptance runs after the strip.

## Open Decisions
None. Resolved 2026-09-13: quality-maintainer-gate (1a plus a new root linter), drift-audit (2a, akrogon builds its own), grouping (3a, one issue), root-linter (4a, Biome).

## Not Yet Specified
None. Leaf contracts written 2026-09-13.

## Out Of Scope
- `issues/worktrees/state-authority`: akrogon-managed worktree residue under `worktree_root`, 0 commits ahead of main. Dispatch prunes it.
- `issues/continuity` and `issues/history`: do not point at `.scripts`. B notes the continuity handoff lists old defect seeds (deadman latch, maintainer gate hiding failures, merge skill dropping series reconcile); separate item if the operator wants it.

Handed off 2026-09-13
