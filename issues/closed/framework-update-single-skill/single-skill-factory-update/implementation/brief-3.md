# Brief 3: fixture harness + release-publisher + per-stage fixtures

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/single-skill-factory-update`

Prerequisite: briefs 1–2 landed — `run-factory-update.ts` exists with the stage contract, modules moved, forwards in place.

## 1. Goal

Build the disposable-consumer fixture harness, `release-publisher.ts`, per-stage fixture files, and the `run-fixtures.ts` runner (plan D9, notes N2/N3). Criteria 2 and 3 (partial — composed cases are brief 4).

## 2. Numbered acceptance criteria

1. `test/fixture-harness.ts` exports helpers to build a disposable consumer repo under `os.tmpdir()`: `git init`, minimal `package.json` (deps `js-yaml`, `typescript`, `ajv` — the runner's transitive runtime deps), `bun.lock` via one `bun install` at setup, the three tsconfigs, `.gitignore` containing `.spec/` and a fixture-chosen ignored path, `.claude/` content (see N2 below), optional tracked `issues/` files, optional `.spec/workspaces/<name>/orchestrator/state.md` files. Also `runRunner(consumerDir, args)` spawning `bun <abs path to worktree run-factory-update.ts> <args>` with `cwd` = consumer dir, returning `{ exitCode, stdout, stderr, json }`.
2. `test/release-publisher.ts` replicates `.github/workflows/release-branch.yml` exactly: `GIT_INDEX_FILE=<temp>`, `git read-tree <main_sha>^{tree}`, `git rm -rq --cached --ignore-unmatch -- issues`, `git write-tree`, `git commit-tree <tree> -p <prev_release> -p <main_sha>` (prev omitted when absent), update `refs/heads/release`. Export `publishRelease(frameworkRepoDir)` returning the release SHA.
3. Harness builds the "framework" side as a second repo: framework-main holds the consumer-facing file set — copy from the live worktree: `.claude/skills/admin-factory-update/` (whole folder), `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts`, `.claude/skills/admin-schema-sync/SKILL.md`, `.claude/skills/admin-apply-framework-update/SKILL.md`, `.claude/hooks/infrastructure/`, `.claude/hooks/types/`, `.claude/skills/_shared/libraries/repo-paths/`, `.claude/workflow/orchestrator.md`, plus fixture-authored `.claude/schemas/` and `.claude/workspaces/<pkg>/blueprints/<bp>.md` files the scenario needs. Consumer clones/copies framework-main's older revision, adds `tamdomasource` remote pointing at the framework repo (local path), fetches so `tamdomasource/release` resolves.
4. Per-stage fixture files, each executable via `bun <file>` with plain asserts + `passed` counter (copy style from `delta-scan.fixtures.ts`):
   - `remotes.fixtures.ts`: origin pointing at canonical framework repo + no tamdomasource → renamed; origin canonical + tamdomasource present → removed; tamdomasource missing → added; push URL forced to `no_push://tamdomasource` every run; origin absent + no flag → halt `origin`; `--origin <url>` sets it; `--origin` with canonical URL rejected; `--no-origin` proceeds.
   - `resolve.fixtures.ts`: missing `release` ref → halt `release-missing` naming the push instruction; upstream ancestor + report → `noop` with no commit; ancestor + no report → report-only path.
   - `preflight.fixtures.ts`: unstaged edit to a protected root → halt `dirty`; unstaged edit to tracked `issues/` file → halt `dirty`; staged edit under `.claude/` → halt `dirty`; mutable overlap (unstaged `.claude/` edit that is also upstream-changed) → `mutable-overlap`; committed-only overlap → `at-risk` halt once, proceeds on `--confirm-at-risk <pre>:<upstream>`; remote moved after analysis → merges the analyzed SHA only; no merge base → `not-determined` halt.
   - `merge-candidate.fixtures.ts`: clean update produces paused-then-committed merge; incoming tracked path colliding with an ignored local file → `ignored-collision` halt, local bytes preserved; consumer `issues/` tree byte-identical post-update with no upstream additions; consumer with no tracked `issues/` and one with only untracked `issues/` files update cleanly.
   - `gates.fixtures.ts`: unbumped schema change → `unbumped-schema` halt, `--confirm-unbumped` proceeds; minor bump → `minor-schema` halt, `--confirm-minor` proceeds; major bump → `major-schema` halt, `--major-decisions <json>` proceeds; two successive halts answered by two reruns with the remote moving between them — paused merge pins the upstream SHA.
   - `reconcile-runner.fixtures.ts`: live workspace + stale ref → `reconcile-blocked`, no write, no commit; workspace going live between plan and apply → `changed-under-us`; completed workspace untouched; dormant + renamed skill + renumbered blueprint → body renames + rebuilt remaining-phases + frontmatter diff limited to the four allowed fields; ambiguous rename → MANUAL ATTENTION, no write for that workspace, update still completes.
   - `apply-commit-report.fixtures.ts`: failing commit (fixture sabotage, e.g. a `pre-commit` hook exiting 1) → `commit-failed`, runtime writes restored, merge paused; report-write failure after successful commit (make the log dir a file) → `committed-report-failed`, rerun writes only the missing report, no second commit.
5. `run-fixtures.ts` spawns each `*.fixtures.ts` file in the test dir in sequence (glob at runtime so brief 4's `composed.fixtures.ts` joins automatically), propagates failure, prints per-file pass lines.
6. `check-mode.fixtures.ts`: `--check` prints typed verdict, no fetch/repair/write — `git status --porcelain`, `git for-each-ref`, `git config --list --local` byte-identical before/after; absent release ref → NOT_DETERMINED.
7. `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` exits 0. `bun run hooks:parity && bun run contracts:verify` pass with `AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811`.

## 3. Read-first list

- `.github/workflows/release-branch.yml` — the publisher's exact command sequence.
- `.claude/skills/admin-factory-update/test/*.fixtures.ts` (moved in brief 1) — assert style.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — the CLI contract under test (halt keys, flags, exit codes).
- `issues/open/framework-update-single-skill/single-skill-factory-update/design.md` and `plan.md` Implementation notes (registered checkout) — stage contract + N2 file list.
- Lesson: fixture scripts spawned via PATH need `chmod 0o755` after writeFile.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- New files under `.claude/skills/admin-factory-update/test/`: `fixture-harness.ts`, `release-publisher.ts`, `remotes.fixtures.ts`, `resolve.fixtures.ts`, `preflight.fixtures.ts`, `check-mode.fixtures.ts`, `merge-candidate.fixtures.ts`, `gates.fixtures.ts`, `reconcile-runner.fixtures.ts`, `apply-commit-report.fixtures.ts`, `run-fixtures.ts`.
- Harness interface (suggested, adjust as needed): `makeConsumer({ issues?: "tracked"|"untracked"|"none", workspaces?: WorkspaceFixture[], ignoredPaths?: string[] })`, `makeFrameworkMain({ skillTree: "old"|"new", extraFiles? })`, `publishRelease(dir)`, `runRunner(cwd, args)`, `git(cwd, args)`.
- Runner path resolution: `new URL("../scripts/run-factory-update.ts", import.meta.url).pathname` — always the worktree's runner, never the consumer's copy.

## 5. Do-not, reasons and exceptions

- Do not run fixtures against the live worktree or registered checkout — a prior leaf destroyed a worktree running hooks with cwd=live; every git mutation happens in `os.tmpdir()` repos.
- Do not modify `run-factory-update.ts` or the modules — a defect found is a mismatch return to B with the failing evidence, not a local patch.
- Do not write `composed.fixtures.ts` — brief 4.
- Do not touch `package.json` — brief 5 wires `test:factory-update`.
- Do not require network: `bun install` at consumer setup resolves only `js-yaml`/`typescript`/`ajv` from the local bun cache; if a dep is uncached the fixture fails loudly — acceptable, do not add fallbacks.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. `fixture-harness.ts` + `release-publisher.ts`; smoke-test by hand: build one consumer+framework pair, publish release, run `--check`. (criteria 1–3)
2. `remotes.fixtures.ts`, `resolve.fixtures.ts`, `check-mode.fixtures.ts`. (criteria 4, 6)
3. `preflight.fixtures.ts`, `merge-candidate.fixtures.ts`. (criterion 4)
4. `gates.fixtures.ts`, `reconcile-runner.fixtures.ts`, `apply-commit-report.fixtures.ts`. (criterion 4)
5. `run-fixtures.ts`; run the whole suite green; run `test_changed`. (criteria 5, 7)

Advisory size: ~11 new files, under 80 turns.

## 7. Commands

```bash
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/run-fixtures.ts
```

## 8. Done-when, evidence and report

Every fixture file passes via `run-fixtures.ts`; `test_changed` green; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
