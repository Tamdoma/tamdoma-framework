# Brief 1: U1 consumer revision and trust lock

## 1. Goal
Plan decisions D2 and D4 of pilot-trials. `createReplayConsumer` archives a named revision instead of always HEAD, and `acceptConsumerTrust` keeps every entry when many processes write `~/.claude.json` at once (criterion 3, unit part).

## 2. Numbered acceptance criteria
1. `createReplayConsumer(evidenceDir, { root, env, claudeJsonPath, revision })` with `revision` set archives that revision (`git archive <revision>`) from the source root. `ReplayConsumer.revision` is the resolved full sha (`git rev-parse <revision>`). Default stays `HEAD`. The dirty-tree refusal stays.
2. `acceptConsumerTrust(root, store?)` holds an O_EXCL lock file `<store>.tamdoma-trust.lock` around read, modify and write, with a bounded wait and a stale-pid break, and writes the store through a temp file in the same dir plus `fs.renameSync`. 8 processes × 25 concurrent writes keep all 200 entries plus the pre-existing one.
3. Planned tests (written by A, do not edit): `.claude/hooks/tests/satellite-replay-consumer.test.ts` cases "a named revision materializes that revision, not HEAD" and "concurrent trust writers from separate processes keep every entry" turn green. The 7 existing cases stay green.

## 3. Read-first list
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (whole file, 231 lines; `acceptConsumerTrust` at line 98, `createReplayConsumer` at 120)
- Pattern to copy: `acquireLock` in `.claude/hooks/infrastructure/hook-state-core.ts` around line 537 (O_EXCL `flag: 'wx'`, pid in file, stale break), also `.claude/hooks/infrastructure/session-lease.ts` around line 127.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- The test file above, last two cases.

## 4. Change list and needed interfaces
- Owns only `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`.
- `ReplayConsumerOptions` gains `revision?: string`.
- Lock: bounded wait (for example up to 10 s total, short sleeps via `Atomics.wait` on a SharedArrayBuffer since the function is sync), stale break when the pid in the lock file is not alive (`process.kill(pid, 0)` throws ESRCH). On timeout throw a specific Error naming the lock path. Release in `finally`.
- Prereqs: none. Shared test resource: none (tests use temp stores).

## 5. Do-not, reasons and exceptions
- Do not edit any test file. A wrong or still-red planned test is a mismatch you return with evidence. Exception: none.
- Do not change other exported behavior (seeding, trap log, env strip). Other leaves and tests depend on it. Exception: none.
- No broad try/catch, no silent fallback. Only ENOENT on the store read may mean "empty store" if the current code already does so.
- Do not run `akrogon verify` or full suites. A owns those.
- Return a mismatch instead of changing an interface. Exception: a revised brief from A.
Reasons restated: tests are locked after planning, other callers rely on current behavior, and A owns whole-suite proof.

## 6. Ordered steps
1. Install deps in your worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Add `revision` to `createReplayConsumer` (criterion 1).
3. Add lock plus temp-and-rename to `acceptConsumerTrust` (criterion 2).
4. Run the test command, then `bun run hooks:typecheck`. Commit.
Advisory size: 1 file, under 12 turns.

## 7. Commands
- `akrogon run-check --name u1-consumer -- bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report
All 9 cases green, typecheck green. One commit on your detached HEAD with message `feat(satellite-replay-consumer): named revision and locked trust write`, no co-author line, no Test-Change trailer (you change no test). Return the commit sha and cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
