# Brief: retire-issue-scripts

## What
Delete `issues/.scripts/` (including its `node_modules`, `bun.lock` and `quality/`), `issues/config.legacy.yaml`, `.claude/workflow/scripts/pull-init-issues-payload.ts`, `.claude/workflow/scripts/classify-merge-for-docs-review.ts`, `.claude/workflow/scripts/check-merge-recipe-coverage.ts`, `.claude/workflow/fixtures/tamdoma-merge-issue/` and `.claude/hooks/tests/merge-docs-scripts.test.ts` (with its `.claude/hooks/checksums.json` entry). Remove root scripts `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, `issues:pull-init-payload`, `quality:maintainer`, `quality:maintainer:diff`, and the `docs:audit-drift`, `docs:classify-merge`, `bun issues/.scripts/lifecycle.ts --self-test` and `docs:check-merge-recipe-coverage` steps from `framework:verify:core`. Remove `.gitattributes:2`. Rewrite `docs/reference-index.md:12`, `.claude/docs/framework-overview.md:540` and `.claude/workflow/AREA.md` lines 6, 8 and 24 so they describe the installed `akrogon` command and `issues/config.yaml` instead of the old scripts. Outcome: no file outside `issues/chart/`, `issues/closed/` and `issues/history/` mentions `issues/.scripts`, and `framework:verify:core` and `hooks:selftest` exit 0.

## Why
The folder was the pre-akrogon issue lifecycle. Akrogon replaced every lifecycle job. Every real command in the folder now fails on config parse, its self-test exits 1 and turns `framework:verify:core` red on main, and its in-tree `bin: akrogon` points at a missing file. The operator lock is that nothing old stays.

## Operator inputs
None.

## Done-criteria
1. `ls issues/.scripts issues/config.legacy.yaml` reports no such file.
2. `grep -rn "issues/.scripts" --exclude-dir=node_modules --exclude-dir=.git . | grep -v "^./issues/chart/\|^./issues/closed/\|^./issues/history/"` prints nothing.
3. `bun run framework:verify:core` exits 0.
4. `bun run hooks:selftest` exits 0 and `.claude/hooks/checksums.json` no longer lists `merge-docs-scripts.test.ts`.
5. Root `package.json` has no `docs:*`, `quality:*` or `issues:pull-init-payload` scripts and `framework:verify:core` contains no `issues/.scripts` step.
6. `docs/reference-index.md`, `.claude/docs/framework-overview.md` and `.claude/workflow/AREA.md` name `akrogon` and `issues/config.yaml` where they named `lifecycle.ts`, `issues/.scripts` or the payload pull, with no other doc rows changed.
