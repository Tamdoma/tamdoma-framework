# Brief 2 — W1-U2 git-ops lock poisoning (plan D2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/flaky-test-fixes-u2`

## 1. Goal

Stop the `gitStageFiles: timeoutMs is honored` test from poisoning sibling tests: its `git add` is killed at 1 ms inside the file's one shared tmp repo and leaves `.git/index.lock` behind, which makes the next `gitCommitOnly` test fail `add failed: index.lock: File exists` (observed in `probe-waits/implementation/selftest-first.log:1905`). Plan decision **D2**.

## 2. Acceptance criteria

1. The timeout test runs against its own tmp git repo (same setup shape as the module repo), not the shared `tmpDir` repo.
2. A stale `.git/index.lock` cannot leak to siblings: the timeout test removes `index.lock` in `finally` if present.
3. All 11 tests in `git-ops.test.ts` pass; the file's suite passes under `bun test --isolate --parallel=8 --timeout=30000 ./.claude/hooks/tests/git-ops.test.ts` (5 consecutive runs, to show the poisoning order no longer matters).
4. No product change to `.claude/hooks/infrastructure/git-ops.ts` — the module's own lock handling is correct; the defect is the test's shared repo.

## 3. Read-first

- `.claude/hooks/tests/git-ops.test.ts` (module `tmpDir`/`setupTmpRepo`, the `timeoutMs` test at ~line 45–80, `gitCommitOnly` tests below it)
- `.claude/hooks/infrastructure/git-ops.ts` (`gitStageFiles`, `gitCommitOnly`) — read only, do not edit
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Failing evidence: `/home/ivan/Work/infra/tamdoma/framework/issues/closed/merge-flow/probe-waits/implementation/selftest-first.log:1905`

## 4. Change list and interfaces

Files this unit owns:
- `.claude/hooks/tests/git-ops.test.ts` — **plan-mandated test edit** (D2): give the `timeoutMs` test a private repo via the existing `setupTmpRepo` pattern (second `mkdtemp`, init, commit) and `finally`-remove `.git/index.lock` inside it. Siblings keep the module-level repo. No assertion changes.

Interfaces kept: `gitStageFiles(repo, files, timeoutMs)` returns `{ timedOut }` shape; `gitCommitOnly(repo, files, msg)` — unchanged, only the test's fixture scoping moves.

## 5. Do-not

- Do not touch `git-ops.ts` (product code); the lock is left by the killed child, not a module bug.
- Do not weaken the timeout assertion or raise the test timeout.
- Do not add retries to `gitCommitOnly` to mask the lock — fix the leak, not the symptom.
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. In `git-ops.test.ts`, refactor the `timeoutMs` test to build a private repo (reuse the existing setup helper shape; name it clearly, e.g. `timeoutDir`).
2. Add `finally { try { rmSync(join(privateRepo, '.git', 'index.lock'), { force: true }) } catch {} }`-equivalent cleanup scoped to that test, plus the private repo's `rmSync(..., {recursive:true, force:true})` if not already covered.
3. `bun test ./.claude/hooks/tests/git-ops.test.ts` — green.
4. `bun test --isolate --parallel=8 --timeout=30000 ./.claude/hooks/tests/git-ops.test.ts` — green, 5 consecutive runs (isolation + parallel is the flaky-mode reproduction).

Advisory size: 1 file, under ~20 turns.

## 7. Commands

Resolved changed-test command (from the worktree root, `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`):

```bash
AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```

Plus the unit lane in criterion 3.

## 8. Done-when / report

Green lane runs; commit carries `Test-Change:` trailer for `git-ops.test.ts` (citing: plan D2, timeout test moved to a private repo + index.lock cleanup; no expectation changed). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
