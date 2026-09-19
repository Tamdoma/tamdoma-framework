# Brief 2: run-factory-update.ts + forwards + SKILL.md + deletions

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/single-skill-factory-update`

Prerequisite: brief 1 landed — modules live at `.claude/skills/admin-factory-update/scripts/` under their new names (`risk-scan.ts`, `root-artifact-merge.ts`, `delta-scan.ts`, `schema-version-check.ts`, `schema-producer-gate.ts`, `analyze-schema-versions.ts`, `reconcile.ts`) and `reconcile.ts` exports `planReconciliation`, `applyReconciliationPlan`, `finalizeReconcileLog`, `buildRenameMapFromDiff`, `runRootArtifactMerge` exists in `root-artifact-merge.ts`.

## 1. Goal

Write the single entry script `run-factory-update.ts` implementing the design's stage contract (plan D1, D3–D6), the three forwards (D8), the rewritten `SKILL.md` (D13), and delete the old skill files down to the forward set (criterion 1).

## 2. Numbered acceptance criteria

1. `run-factory-update.ts` CLI: `[--check] [--resume-paused-merge] [--confirm-at-risk|--confirm-unbumped|--confirm-minor <pre>:<upstream>] [--major-decisions <json-path>] [--origin <url>|--no-origin]`. Stdout: one JSON `{ stage, outcome: "done"|"noop"|"halt"|"committed-report-failed", halt?: { kind, key, evidence, recovery }, report? }`. Exit 0 done/noop, 2 halt, 3 committed-report-failed, 1 error with structured stderr.
2. Stages in order (all git via `execFileSync` with explicit `cwd = process.cwd()`):
   - 1 remotes: old fetchmerge step-1 repair verbatim (canonical identity `https://github.com/Tamdoma/tamdoma-framework` / `git@github.com:Tamdoma/tamdoma-framework`, optional `.git`/trailing-slash equivalent; origin→tamdomasource rename or remove; add if missing; `set-url --push tamdomasource no_push://tamdomasource` every run; origin absent + no flag → halt `origin`; `--origin <url>` sets it rejecting canonical identity; `--no-origin` skips; existing origin → `git config branch.<branch>.remote origin` + `branch.<branch>.merge refs/heads/<branch>`).
   - 2 `git fetch tamdomasource`, resolve `tamdomasource/release` → `upstream_sha`; missing → halt `release-missing` naming the push instruction. `upstream_sha` ancestor of HEAD + report exists for `<pre12>-<upstream12>` → `noop`; ancestor + no report → report-only mode.
   - 3 preflight: for `.claude/**`, the five protected roots (`package.json`, `bun.lock`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`), tracked `issues/**` — require no staged and no unstaged diff vs HEAD → halt `dirty` naming paths. Risk scan `runRiskScan(cwd, HEAD, upstream_sha)`: NOT_DETERMINED → halt `not-determined`; mutable overlap (staged/unstaged/untracked at-risk) → halt `mutable-overlap`; committed-only AT_RISK → halt `at-risk` unless `--confirm-at-risk` matches this exact `pre:upstream` pair.
   - 4a `git merge <upstream_sha> --allow-unrelated-histories --no-overwrite-ignore -X theirs --no-commit --no-ff`; git's ignored-file collision error → halt `ignored-collision` before overwrite. Partition `git diff --name-only --diff-filter=U`: `.spec/**` and `issues/**` → `checkout --ours`; the five protected roots → connector-owned (no checkout); everything else → `checkout --theirs`; stage resolved non-protected paths.
   - 4b `git checkout --no-overlay <pre_merge_sha> -- issues` only when `pre_merge_sha` or the index has `issues/` entries; `runRootArtifactMerge(cwd, pre, upstream)`; `git add` the five protected roots + every partition-resolved path; assert `git diff --name-only --diff-filter=U` empty → else halt `unresolved`; assert candidate diff vs `pre_merge_sha` touches nothing under `.spec/` → else halt `spec-tree-drift`; `candidate_tree = git write-tree`.
   - 5 gates on `pre_merge_sha` vs `candidate_tree`: `classifyDelta`; `runVersionCheck(cwd, pre, candidate_tree)` → unbumped → halt `unbumped-schema` unless `--confirm-unbumped` matches; minor → halt `minor-schema` unless `--confirm-minor`; major → halt `major-schema` unless `--major-decisions <json-path>` given (read and embed its content in the report). `planReconciliation(cwd, pre, candidate_tree, <cwd>/.spec/workspaces)` → any blocker → halt `reconcile-blocked` with the set-wide list, no write.
   - 6 apply: revalidate `HEAD == pre_merge_sha`, `git write-tree == candidate_tree`, every planned state file's sha256 unchanged → else halt `changed-under-us`, no write. Snapshot every file the plan touches (in-memory bytes); `applyReconciliationPlan`; any failure → restore snapshot, halt `apply-failed`.
   - 7 `git commit --no-edit`; failure → restore snapshot, halt `commit-failed` (merge stays paused, recovery `git merge --abort`). Then legacy-log migration + `finalizeReconcileLog` + exclusive-create report at `/.spec/administration/logs/admin-factory-update/<date>-<pre12>-<upstream12>.md`; any failure here → `committed-report-failed` (exit 3, recovery = rerun the script).
3. `--check`: stage-3 risk scan only, HEAD vs `refs/remotes/tamdomasource/release` as fetched; absent ref → NOT_DETERMINED verdict; performs no fetch, remote repair, ref or file write.
4. Resume: `MERGE_HEAD` exists → every answer flag's `<pre>:<upstream>` must equal `HEAD:MERGE_HEAD`; matching → skip stages 1–4, continue at 4b with given answers; `MERGE_HEAD` with no flags or mismatch → halt `paused-merge` (recovery `git merge --abort`). Every halt prints the full rerun command carrying all answer flags accumulated so far plus the new one.
5. `--resume-paused-merge` (compat): requires `MERGE_HEAD`; runs stages 4a–6 + report write; does NOT commit (the old chain's own commit follows). Halts behave as normal mode.
6. Report-only: HEAD is a merge commit whose second parent is the release SHA and no report exists for `<pre12>-<upstream12>` → regenerate report from `HEAD^1:HEAD` + the on-disk reconcile log; no merge, no commit.
7. Forwards: `admin-fetchmerge/scripts/run-root-artifact-merge.ts` = thin exec of `run-factory-update.ts --resume-paused-merge` (spawn `bun`, forward argv[4..], propagate exit code; resolve the runner path relative to the forward's own location `../admin-factory-update/scripts/run-factory-update.ts`). `admin-factory-update/scripts/run-delta-scan.ts` stays the thin CLI over `delta-scan.ts` (already done in brief 1). `admin-schema-sync/SKILL.md` and `admin-apply-framework-update/SKILL.md` rewritten as forwards: frontmatter `name`, `version: "1.0.0"`, `description` (200–600 chars), `argument-kind: positional`, `lane: script`, `user-invocable: true`, `forward_to: admin-factory-update`, `remove_after: one release`; body = one step printing that gates and runtime writes already ran inside the merge step and naming the report path for current HEAD; exits 0; never invokes the runner.
8. Deletions: `admin-pre-update-check/` folder removed entirely; `admin-fetchmerge/` keeps only `scripts/run-root-artifact-merge.ts` (delete SKILL.md, test/); `admin-schema-sync/` and `admin-apply-framework-update/` keep only `SKILL.md` (delete scripts/, test/).
9. `admin-factory-update/SKILL.md` rewritten: `lane: script`, documents the one command, the five prompts with halt keys and rerun flags, `--check`, recovery per outcome, the `reconcile.ts` rehearsal entry (handoff-v1 CLI with `dry_run`), and that the forwards exist for one release. Names no other admin update skill as a step.
10. `bun run hooks:parity && bun run contracts:verify` pass with `AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811`. `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts --check` runs in this worktree and prints a typed verdict (release ref may be absent → NOT_DETERMINED is fine).

## 3. Read-first list

- `.claude/skills/admin-fetchmerge/SKILL.md` — stage 1/2/4 prose being coded verbatim (remote repair rules, partition rules, commit boundary).
- `.claude/skills/admin-factory-update/scripts/{risk-scan,root-artifact-merge,delta-scan,schema-version-check,reconcile}.ts` — the exports you call; read their signatures, do not reimplement.
- `.claude/skills/admin-schema-sync/SKILL.md` — version-tier semantics (patch auto / minor confirm / major decisions) the gates encode.
- Design "Entry script contract" section in `issues/open/framework-update-single-skill/single-skill-factory-update/design.md` (registered checkout) — binding stage list.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- New: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (~600-800 lines; one function per stage, a `halt(kind, key, evidence, recovery)` helper producing the typed result, a `git(args)` execFileSync wrapper throwing `GitCommandError`-style structured errors).
- Rewrite: `admin-factory-update/SKILL.md`, `admin-schema-sync/SKILL.md`, `admin-apply-framework-update/SKILL.md`, `admin-fetchmerge/scripts/run-root-artifact-merge.ts`.
- Delete per criterion 8.
- Imports available: `runRiskScan(cwd, localRef, upstreamRef)` → `RiskScanResult`; `runRootArtifactMerge(cwd, localRef, upstreamRef)` → typed result; `classifyDelta(paths)`; `runVersionCheck(cwd, pre, post)` → `SchemaVersionAnalysis & {merge_range}`; `planReconciliation`, `applyReconciliationPlan`, `finalizeReconcileLog` from `reconcile.ts`.

## 5. Do-not, reasons and exceptions

- Do not modify the moved modules' logic — brief 1 owns them; exception: a missing export the runner needs is a mismatch return to B, not a local patch.
- Do not touch `package.json`, docs, hook tests, `contracts-verify.ts` — brief 5.
- Do not persist anything between runs — the design forbids it; all resume state comes from git (`MERGE_HEAD`, `HEAD`) and answer flags.
- Do not fetch in `--check`, resume, or report-only modes — the design binds reruns to the already-fetched/paused state.
- Do not write under `issues/` in the worktree — leaf artifacts live in the registered checkout only.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B.

## 6. Ordered steps

1. Write `run-factory-update.ts` skeleton: arg parsing, result/halt helpers, git wrapper, stage functions 1→7. (criteria 1, 2)
2. Wire modes: `--check`, resume binding, `--resume-paused-merge`, report-only. (criteria 3–6)
3. Write the three forwards and rewrite the two forward SKILL.md files. (criterion 7)
4. Rewrite `admin-factory-update/SKILL.md`. (criterion 9)
5. Delete old files per criterion 8; verify folder contents match the design's forward set exactly.
6. Smoke: `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts --check` in the worktree; run `test_changed`. (criterion 10)

Advisory size: ~8 files, under 50 turns.

## 7. Commands

```bash
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Runner compiles and `--check` prints a typed verdict; forwards and deletions match the design's file list; `test_changed` green; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
