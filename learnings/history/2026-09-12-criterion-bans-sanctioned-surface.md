# 2026-09-12 handoff-schema-tests: criterion bans the sanctioned harness surface

## Case

Brief criterion 5 and plan D6 required folded test files to import nothing from `harness/` except `resetHookState` and the preload. The merged prune leaf's D5 had already kept `harness/state-fixtures.ts` and `harness/temp-project-root.ts` as the sanctioned fixture surface — 37 base test files import them, including both pre-existing owner files this leaf extended.

## Evidence

`createTempProjectRoot` rebinds `CLAUDE_PROJECT_DIR` (repoRoot) plus the spec root; `resetHookState` + the preload cannot replace it. Satisfying the criterion literally meant duplicating ~50 lines of env-save/restore into ~8 owner files — a maintainability defect to satisfy a wording defect. The implementer kept the imports, disclosed the deviation in the report, and review A recorded it as N1 with a `nits` verdict.

## Learning

When a done-criterion bans an import surface, check whether a merged sibling decision already sanctions part of that surface. Write the ban against the actual target (deleted `test-harness`/`asserts`, new helpers) — a blanket `harness/` ban forces either a criterion miss or duplicated helpers, and costs a review finding either way.
