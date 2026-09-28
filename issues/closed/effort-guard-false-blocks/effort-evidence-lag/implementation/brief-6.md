# Brief 6: live runner reconciles the scratch root before receipts

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-evidence-lag-u6`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/plan.md` (D9)
Design: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/design.md` (run-effort-guard-live.ts)

## 1. Goal

Make the live-run script reconcile the scratch consumer before writing receipts, so a verified run whose child transcript lagged is reconciled rather than failed (plan D9).

## 2. Numbered acceptance criteria

1. After the four `claude -p` runs and before writing receipts, the script spawns the scratch copy of `effort-evidence-reconcile.ts` with `cwd` set to the scratch root.
2. A reconcile failure (nonzero exit or spawn error) is logged to stdout and does not fail the runner; the checker stays authoritative.
3. Receipts shape, run list, and console output (plus the new reconcile log line) are otherwise unchanged; `check-effort-guard-live.ts` is untouched.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/run-effort-guard-live.ts` (`main` at the end; env scrubbing in `runClaude`)
- `.claude/workflow/scripts/shared-utils.ts` (`defaultRoot`)
- Copy this pattern: `runClaude`'s env scrub (`CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `CLAUDE_CODE_EFFORT_LEVEL` deleted) for the reconcile spawn env.

## 4. Change list and needed interfaces

Owned paths (no other files): `.claude/workflow/scripts/run-effort-guard-live.ts`. No prerequisites. No shared test resources. B proves the behavior with the real live run after all units land.

Edits: in `main`, between the run loop and the receipts write, `spawnSync('bun', [path.join(scratch, '.claude', 'hooks', 'scripts', 'effort-evidence-reconcile.ts')], { cwd: scratch, env: scrubbed, timeout: 60000, encoding: 'utf8' })`; print `reconcile: <stdout one line or exit code>`; continue regardless of outcome. Import `spawnSync` from `child_process`. No test file changes: the change is a ~10-line glue step whose proof is B's live run.

## 5. Do-not, reasons and exceptions

- Do not touch `check-effort-guard-live.ts`, the run list, receipt fields, or the consumer build: D9 scopes this to the reconcile spawn. Exception is a revised brief from B.
- Do not fail the runner when reconcile fails: the checker decides pass/fail, and a reconcile crash must stay visible as a log line, not a runner exit.
- Do not run the live script here: it needs the operator's `claude` login and takes many minutes; B runs it once at the end.
- Do not regenerate `checksums.json`: B does that last after all units land (and this file is outside the hook tree).
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: the exclusions hold because the checker owns the verdict and the live run belongs to B; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; edit the runner per section 4 (criteria 1-3).
2. Verify with a single-file typecheck plus a `git diff` review showing only the reconcile spawn added (criterion 3 has no test by the ponytail rule for glue this small; B's live run is its proof).
3. Run the section-7 commands; paste results in the report.

Advisory size: about 1 file and under 6 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order (`bun install` first, then targeted checks, then the regression net):

```bash
bun install
bunx tsc --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler --types bun .claude/workflow/scripts/run-effort-guard-live.ts
git diff --stat
export AKROGON_BASE=fa6c347b1a36444e4028c8ff7c7aff413db8b30b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately; do not substitute it here. (The tsc line must report no errors in the edited file; pre-existing errors in other files are reported, not fixed.)

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted command results. No end-to-end artifact is owed by this brief; B's live run exercises the change.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
