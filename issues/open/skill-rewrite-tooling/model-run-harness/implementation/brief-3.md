# Sub-brief 3: consumer lock module

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/model-run-harness-u3

## 1. Goal

Plan.md D6: one shared pid lock at `.temp/proof-34b/consumer.lock` (sibling of CONSUMER_ROOT), backing criterion 5's refusal and dead-pid rules.

## 2. Acceptance criteria

1. `acquireConsumerLock(lockPath = LOCK_PATH)` writes `{pid, started_at}` atomically (`openSync` with `'wx'`); returns a handle with `release()` (and named `releaseConsumerLock` export acceptable as equivalent).
2. A live recorded pid → `ConsumerLockHeldError` naming the pid/path, thrown immediately (no wait, no age expiry). `kill(pid,0)` EPERM counts as live — never reclaimed.
3. A dead pid (ESRCH) → serialized reclamation: `rename(lock, lock + '.stale-' + ownPid)`; only the rename winner unlinks and retries the `'wx'` create; losers retry the read. Two concurrent acquirers can never both own the lock.
4. Release unlinks only when the recorded pid is the caller's; a foreign live owner's file survives release.
5. `LOCK_PATH` = `dirname(CONSUMER_ROOT) + '/consumer.lock'` — i.e. `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer.lock`, shared by every worktree, outside the deleted consumer folder.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-rewrite-tooling/model-run-harness/plan.md` D6.
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (`CONSUMER_ROOT` import).
- `issues/open/skill-rewrite-tooling/model-run-harness/rebuttal-A.md` F1, `rebuttal-B.md` correction 3 (stale-reclaim race).
- This skill folder's `ponytail.md`.
- Lessons: `mkdtempSync` scratch dirs; `./` test paths.

## 4. Change list and interfaces

Owns:
- `.claude/workflow/scripts/lib/consumer-lock.ts` (new)
- `.claude/hooks/tests/consumer-lock.test.ts` (new)

Exports: `LOCK_PATH: string`, `ConsumerLockHeldError extends Error` (fields: pid, path), `acquireConsumerLock(lockPath?): ConsumerLock` where `ConsumerLock = { path: string; release(): void }`.

Implementation shape (minimal): try `openSync(lock,'wx')` → write record, close, return handle. On EEXIST: read record; `kill(pid,0)` — ESRCH means dead → `rename(lock, stale-)`; on rename success unlink stale and loop to `'wx'`; on rename ENOENT (winner took it) loop to `'wx'`; EPERM or any other kill error → throw `ConsumerLockHeldError`. Loop bounded (~8 retries) then throw `ConsumerLockHeldError` with the observed pid. Release: read file, unlink only if pid === process.pid.

## 5. Do-not, reasons and exceptions

- Do NOT reuse hook-state locking (`release-session-lease.ts` waits/expires by age — incompatible).
- Do NOT queue or wait; refusal is immediate.
- Do NOT write inside the consumer dir (it is deleted on rebuild); LOCK_PATH is its sibling.
- Anything needing a different contract is a mismatch: return evidence, do not change scope.

## 6. Ordered steps

1. Write `consumer-lock.ts`.
2. Test file: (a) acquire→second acquire from a real `bun -e` child process → ConsumerLockHeldError with our pid; (b) lock file with `pid: <spawned sleep pid>` → held error; kill the sleeper → dead-pid reclaim acquires; (c) lock file with `pid: <huge nonexistent pid>` → reclaim; (d) release on foreign live owner file is a no-op (file remains); (e) concurrent take: spawn 8 `bun -e` acquirers on a stale-pid lock → exactly one owns (lock content pid matches one child; the rest report held); (f) release removes file.
3. Deliberate break evidence: plain `existsSync`+unlink reclaim without rename → a race test goes red (assert ownership singleton under contention).
4. Run changed-test command; keep evidence.

Advisory size: ~2 files, under 40 turns. Child-process tests use `Bun.spawnSync(['bun','-e',script])`; keep sleeps ≤100 ms.

## 7. Commands

`AKROGON_BASE=e79e424daec082fc27a9aa2ea42dae0e704064d5 bun run test_changed` plus targeted `bun test ./.claude/hooks/tests/consumer-lock.test.ts`.

## 8. Done-when, evidence and report

All criteria proven with pasted results. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
