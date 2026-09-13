# Map A: legacy-scripts-machinery

Base: main. Live inventory 2026-09-13.

## 1. What still points at issues/.scripts
- Root `package.json`: `docs:audit-drift` (`bun issues/.scripts/audit-reference-index-drift.ts --self-test`), `quality:maintainer` and `quality:maintainer:diff` (`cd issues/.scripts && bun --no-install run ...`), and `framework:verify:core` runs `docs:audit-drift`, `docs:classify-merge` and `bun issues/.scripts/lifecycle.ts --self-test`.
- `.claude/hooks/tests/merge-docs-scripts.test.ts` imports `audit-reference-index-drift` and `classify-merged-issue-roots` from `issues/.scripts` and pins `scripts_dir: 'issues/.scripts'`.
- `.claude/workflow/scripts/classify-merge-for-docs-review.ts:5` imports the `DiffEntry` type from `issues/.scripts/audit-reference-index-drift`.
- `.claude/workflow/scripts/pull-init-issues-payload.ts` pulls `issues/.scripts` from `~/.claude/skills/init-issues` (root script `issues:pull-init-payload`, documented in `.claude/workflow/AREA.md:8`).
- `docs/reference-index.md:12` names `issues/.scripts/lifecycle.ts` as the issues-lifecycle entry.
- `issues/config.legacy.yaml` (`scripts_dir: issues/.scripts`, `grounding.index` at a deleted path, `quality.analyzed_scopes`).
- `issues/.scripts/package.json` declares `bin: akrogon: reconciler/akrogon.ts`, an old in-tree akrogon; the installed `akrogon` resolves to `~/Work/infra/akrogon/src/akrogon.ts`, so nothing depends on the in-tree copy.
- No git hook, CI workflow or husky config references the folder.

## 2. Jobs the folder still performs and who covers them
- J1 Issue lifecycle (lifecycle.ts, worktree, merge-branch, merge-finalize, check-overlap, reconciler): covered by the installed akrogon. Only the self-test in `framework:verify:core` still runs.
- J2 Quality maintainer gate (quality.ts: typecheck, eslint with sonarjs, prettier, dependency-cruiser, jscpd, knip, self-test tiers) over `analyzed_scopes` = the whole framework tree (`.claude/hooks`, `.claude/skills`, `.claude/shared`, `.claude/workspaces`, `.claude/browser-core`, `.claude/workflow`, `.claude/scripts`, `integrations`, `shared`). Not covered by akrogon (its checks are parity, contracts, selftest) and not by root scripts (root has typechecks only: `hooks:typecheck`, `skills:typecheck`, `fingerprint:typecheck`, `ahrefs:typecheck`; no lint, duplication or dead-code step). The dependency-cruiser baseline `.dependency-cruiser-known-violations.json` it reads no longer exists at the repo root.
- J3 Merge docs review (audit-reference-index-drift, classify-merge-for-docs-review, check-merge-recipe-coverage, classify-merged-issue-roots): decided at merge time whether a docs review was needed and whether `docs/reference-index.md` rows drifted. The merge that invoked them was the old merge-finalize; akrogon merges without them. Only self-tests run today.
- J4 Payload refresh (pull-init-issues-payload): re-pulls the old scripts from the init-issues skill payload. Reintroduces the folder if kept.

## 3. Material forks
MF1 Quality maintainer gate: (a) drop with the folder, keeping the root typechecks that already exist; (b) re-home as a root-level quality package (eslint, jscpd, knip, dependency-cruiser configs and their scripts) with no issue-lifecycle coupling. Recommend (a) under the operator lock; the loss is lint, duplication and dead-code checks over framework code, which no other gate runs.
MF2 Merge docs scripts: (a) delete all four plus their root scripts, the hook test and the AREA.md lines; (b) keep classify-merge and recipe coverage as workflow scripts by moving the drift audit and DiffEntry type into `.claude/workflow/scripts`. Recommend (a): nothing invokes them at merge time any more, and akrogon's merge has no docs-review hook to feed.
MF3 Everything else has one answer: delete `issues/.scripts`, `issues/config.legacy.yaml`, `pull-init-issues-payload.ts` and its root script and AREA.md line; strip the three verify:core steps and the `quality:*` and `docs:*` root scripts; rewrite `docs/reference-index.md:12` to point at the installed akrogon; delete `merge-docs-scripts.test.ts`.

## 4. Pitfalls
P1 `framework:verify:core` must stay green after the strip; run it in the leaf.
P2 The hook test lives in `.claude/hooks/tests/`; hook-test-consolidation is closed, so no ownership conflict.
P3 If MF1 (b) is chosen, the dependency-cruiser baseline file must be regenerated; the old one is already gone.

## 5. Split
One issue `legacy-scripts-retirement`, one leaf `retire-issue-scripts`; a second leaf `root-quality-gate` only if MF1 (b).
