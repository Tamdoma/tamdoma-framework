# Implementation report: single-skill-factory-update

Base: `819b4bc6f29fd3080161a20baa854c0e7fc02811` — Head: `7e1add8db` (two commits on the leaf branch).

## Repair round 1 (check.fix)

Before: `281c060bf` — after: `7e1add8db`. Two findings repaired:

- **A-F1** (`major-schema` rerun dead end): `checkResumeBinding` now accepts `--major-decisions` as satisfying the paused-merge binding — it carries a path, not a pair, so it cannot mismatch, and the paused merge itself pins `pre:upstream`. The printed rerun works verbatim. `gates.fixtures.ts` updated: decisions-only resume now asserts exit 0 + `done` (was asserting the dead end).
- **B-F1** (`--check` verdict names): `SKILL.md` and `commands.md` now document `VERIFIED_CLEAR | LOCAL_DIVERGENCE | AT_RISK | NOT_DETERMINED` (was the nonexistent `SAFE`).

Verification after repair: `run-fixtures.ts` all 14 files pass; `hooks:parity` 17/0; `contracts:verify` ok; `skills:typecheck` clean; `skills:scan` compliant=82 failures=0.

## Changed files and reasons

**Runner + modules** (`.claude/skills/admin-factory-update/scripts/`):
- `run-factory-update.ts` (new, ~920 lines): stages 1–7 per design — remotes repair, fetch/resolve `tamdomasource/release`, dirty preflight + risk scan, paused merge with unmerged-path partition, `issues/` `--no-overlay` restore, protected-root connector + lockfile, candidate-tree gates (delta scan, schema version check, set-wide reconciliation plan), hash-revalidated apply with snapshot restore, single commit, legacy-log migration + exclusive-create report. Modes: `--check`, resume bound to `HEAD:MERGE_HEAD` pairs, `--resume-paused-merge` compat, report-only. Exit 0/2/3/1 with one JSON result.
- `risk-scan.ts`, `root-artifact-merge.ts`, `delta-scan.ts`, `schema-version-check.ts`, `schema-producer-gate.ts`, `analyze-schema-versions.ts`, `reconcile.ts` — moved via `git mv` from the four retired skills; `root-artifact-merge.ts` exports `runRootArtifactMerge(cwd, …)`; `reconcile.ts` extended with `buildRenameMapFromDiff`, `buildPhaseRenames`, `rebuildRemainingPhases`, `applyFrontmatterFields`, `planReconciliation`, `applyReconciliationPlan`, `finalizeReconcileLog`; log identity re-rooted to `admin-factory-update`; all git spawns take `cwd`.
- `run-delta-scan.ts` — thin CLI over `delta-scan.ts` (kept as the old-chain forward).
- B repair: `ignoredCollisionPaths` pre-check in stage 4a — `git merge --no-overwrite-ignore` silently overwrites ignored files (worker-verified), so incoming-vs-ignored intersection halts `ignored-collision` before merge.

**Forwards**: `admin-fetchmerge/scripts/run-root-artifact-merge.ts` (execs runner `--resume-paused-merge`); `admin-schema-sync/SKILL.md` and `admin-apply-framework-update/SKILL.md` (script-lane forwards, `forward_to`/`remove_after: one release`, no-op print step). Deleted: `admin-pre-update-check/` entirely, `admin-fetchmerge/SKILL.md` + `test/`, `admin-schema-sync/scripts/` + `test/`, `admin-apply-framework-update/scripts/` + `test/`.

**Tests** (`admin-factory-update/test/`): five moved fixture files renamed `*.fixtures.ts`; new `fixture-harness.ts` (disposable consumer+framework pairs in tmpdir, local-path `tamdomasource` remote, offline bun install), `release-publisher.ts` (replicates `release-branch.yml` read-tree/rm-issues/commit-tree), eight per-stage fixture files, `composed.fixtures.ts` (clean/repeat/inherited-issues/schema-decline/live-workspace, three verbatim old-chain replays, committed-report-failed rerun, spec-tree byte snapshots on every halt), `run-fixtures.ts` glob runner.

**Config/tests/docs**: `package.json` (five scripts → `test:factory-update`, `test:schema-version-bumps` repointed, `skills:typecheck` + `framework:verify:core` updated); `contracts-verify.ts` `SCRIPT_LANE_SKILLS` (removed `admin-fetchmerge`/`admin-pre-update-check`, added `admin-apply-framework-update` forward); `write-lane-reachability.test.ts`, `validate-handoff-schema.test.ts`, `engine.test.ts` repointed; `orchestrator.md`, `commands.md`, `getting-started.md`, `llm-context.md`, `architecture.md` carry deleted names only in the transition note; `context-loading-coverage.md` regenerated.

## Commands run

- `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` — all 14 fixture files passed (moved 5 + new 9; ~500 assertions total).
- `AKROGON_BASE=819b4bc… bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- `bun run hooks:selftest` — 1498 pass, 0 fail, 101 files.
- `bun run skills:typecheck` — clean. `bun run skills:scan` — compliant=82, failures=0. `bun run hooks:verify-libraries` — PASS, coverage regenerated. `bun run test:schema-version-bumps` — valid gate JSON.
- `bun …/run-factory-update.ts --check` in worktree — `NOT_DETERMINED` (no release ref), no writes.
- Wall times on fixture consumer (criterion 8): structural update `done` in **189ms**; clean no-op repeat `noop` in **116ms**.

## Forward removal condition (criterion 8)

After clinique-la-roya and the seeds reporter's checkout have each completed one update through `/admin-factory-update`, the operator files the follow-up deleting `admin-fetchmerge/`, `admin-schema-sync/`, `admin-apply-framework-update/` folders and their `SCRIPT_LANE_SKILLS`/coverage entries.

## Known limitations

- R11 residual (design-held): an old-chain operator can hand-commit past a non-zero forward exit; compat mode gates before the old commit but cannot force the human step. Accepted for one release.
- Blueprint lookup scans `.claude/workspaces/*/blueprints/<name>.md` first-match; same name in two packages picks by directory order.
- Remaining-phases parser reads `| Phase | Notes |` tables and `- name` lists only; other formats parse empty (annotations dropped, phantoms hidden).
- `applyFrontmatterFields` writes updated lines LF; a CRLF state file mixes endings (YAML still parses).
- `finalizeReconcileLog` renders the old bucket sections; file hashes/phase renames are not yet rendered into the log body.
- `bun.lock regenerated once` is asserted indirectly (exists + resolves deps + exactly one merge commit), not by invocation counter.
- Replay consumers seed the old tree as overlays on the live file set rather than a pure old checkout — faithful for merge behavior, not a byte-exact old release.

## Unverified criteria

None. All eight done-criteria have green evidence above; the criterion-4 replays assert the forward contract via frontmatter + exit codes (a bash fixture cannot invoke a Skill tool step, per N3).

## Worker returns

Five sequential workers (moves+reconcile, runner+forwards, harness+stage fixtures, composed fixtures, config/docs) each returned filled section-8 reports; one mismatch (ignored-collision unreachable) was repaired by B with a pre-merge intersection check plus fixture coverage.
