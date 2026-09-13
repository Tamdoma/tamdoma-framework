# Merged map: legacy-scripts-machinery

Live checks 2026-09-13 on main. Tags: (A), (B), (both).

## Findings
- F1 (both) References to `issues/.scripts` outside the folder: root `package.json` (`docs:audit-drift`, `quality:maintainer`, `quality:maintainer:diff`, `issues:pull-init-payload`, three steps inside `framework:verify:core`), `.claude/hooks/tests/merge-docs-scripts.test.ts` (runtime imports, listed in `checksums.json`, run by `hooks:selftest`), `.claude/workflow/scripts/classify-merge-for-docs-review.ts:5` (type-only `DiffEntry` import), `.claude/workflow/scripts/pull-init-issues-payload.ts` (re-pulls the folder from the init-issues skill payload), `docs/reference-index.md:12`, `.claude/docs/framework-overview.md:540`, `.claude/workflow/AREA.md:8`, `.gitattributes:2` (B found), `issues/config.legacy.yaml:2,40`. No git hook, CI workflow or husky reference.
- F2 (B, A confirmed) `framework:verify:core` is red on main today: `bun issues/.scripts/lifecycle.ts --self-test` exits 1 ("expected recursive-yaml-alias to classify as malformed, got unsupported-future").
- F3 (B, A confirmed) Every real run of the old scripts fails on config parse: `issues/config.yaml` is akrogon format and `.scripts` `readConfig` demands `issues_root`. `docs:audit-drift HEAD~1 HEAD` exits 1, `quality:maintainer` exits 1. Only the fixture-fed self-tests still pass.
- F4 (both) The lifecycle jobs (worktree, merge, status, park, reconcile) are covered by the installed akrogon; the in-tree `bin: akrogon` points at a file that does not exist.
- F5 (both) Three jobs have no akrogon or root-script equivalent: the reference-index drift audit, the merge docs classifier plus merge-recipe coverage check, and the quality maintainer gate (eslint, prettier, dependency-cruiser, jscpd, knip over the whole `.claude` and `integrations` tree). Root scripts only typecheck. All three ran at old merge-finalize time; akrogon's merge has no hook that calls them.
- F6 (A) `.claude/workflow/scripts/check-merge-recipe-coverage.ts` and `classify-merge-for-docs-review.ts` live outside `.scripts` and are green, but their only remaining caller is `framework:verify:core` self-test lines. Fixture `drift-ambiguity.transcript.md` under `.claude/workflow/fixtures/tamdoma-merge-issue/` belongs to them.
- F7 (B) `issues/worktrees/state-authority` is a leftover worktree, 0 commits ahead of main. A: `issues/config.yaml:3` sets `worktree_root: issues/worktrees`, so it is akrogon-managed and dispatch's to prune. Out of scope here.
- F8 (B) `issues/continuity/` (handoff doc, debt.yaml, delegations.yaml, REBOOT-RESTORE.md) and `issues/history/` have no live readers except `.scripts` code. A: they are not scripts machinery and the intake destination does not name them. Out of scope; noted to the operator as a possible separate item.
- F9 (B) Root `devDependencies` are only bun types, js-yaml types, node types and typescript. Nothing at root depends on packages installed under `issues/.scripts/node_modules`.

## Material forks
- MF1 (both) Quality maintainer gate: drop with the folder (A, B recommend) or re-home as a root quality package with eslint, jscpd, knip and dependency-cruiser configs. Loss when dropped: no lint, duplication or dead-code check over framework code. It is already broken.
- MF2 (fork) Reference-index drift audit: drop (A) or re-home the two source files into `.claude/workflow/scripts`, rewrite its config read, and wire it into `framework:verify` as a real check (B). B's reason: it is the only guard that `docs/reference-index.md` rows cover changed paths and akrogon's grounding index is that file. A's reason: nothing calls it at merge time any more and a real drift check belongs in akrogon's check list, not in a re-homed legacy script.
- MF3 (fork) Merge docs classifier and recipe coverage: delete both scripts, the fixture, the hook test and the two verify:core lines (A) or keep them in place with `DiffEntry` declared locally and the hook test re-pointed (B).
- MF4 (both) Hook test `merge-docs-scripts.test.ts` follows MF2 and MF3: deleted if both drop, moved and re-pointed otherwise.
- MF5 (both) Grouping: one issue, or one issue plus a separate re-home issue if MF1 or MF2 choose re-home.

## One-answer items (both)
Delete `issues/.scripts`, `issues/config.legacy.yaml`, `pull-init-issues-payload.ts` with its root script and AREA.md line, the `.gitattributes` line, `bun issues/.scripts/lifecycle.ts --self-test` from verify:core, the `quality:*` root scripts. Rewrite `docs/reference-index.md:12` and `framework-overview.md:540` to name the installed akrogon and `issues/config.yaml`. Leaf must leave `framework:verify:core` and `hooks:selftest` green.

## Pitfalls
- P1 (both) verify:core is red now, so the leaf's acceptance must run it after the strip, not before.
- P2 (B) hook-test-consolidation is closed, so no ownership conflict on the hook test.
- P3 (B) `check-merge-recipe-coverage.ts` reads the installed merge-issue skill; if kept, its fixtures track that skill.
- P4 (B) continuity handoff doc lists old defect seeds (deadman latch, maintainer gate hides failures); out of scope here, operator may want a separate item.
