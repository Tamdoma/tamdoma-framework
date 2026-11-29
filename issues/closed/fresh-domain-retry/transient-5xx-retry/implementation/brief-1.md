# Sub-brief U1: liveness transient retry

## 1. Goal

`checkLiveness` rides out transient 5xx answers through its existing backoff budget instead of halting on the first one (the #913 defect), while every permanent failure halts exactly as today. Plan decisions D1 and D2 of `plan.md`. The exported predicate `isTransientStatus` lands here because U2 (later wave) imports it.

## 2. Numbered acceptance criteria

The tests for these criteria are already committed on the leaf branch, red-first, in `.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts`. You write and edit no test. After your change, running the file must show every test passing, in particular these four, verbatim assertions copied here:

1. `liveness retries a transient 5xx through backoff until success`: pinned answers 500, 503, then a good 200 — result passes with `livenessCheck.attempts === 3`, exactly 3 pinned calls total (two settled addresses exist, so a 4th or 5th call would mean a 5xx failed over to another address), and waits exactly `[7000, 7000]` with `liveness_check_backoff_seconds: 7`.
2. `a lasting 500 halts LIVENESS_HTTP_ERROR with status_code after exactly the configured attempts`: 500 on every attempt — `DeployHalt` with `code === "LIVENESS_HTTP_ERROR"`, `context.status_code === 500`, exactly 3 pinned calls with `liveness_check_attempts: 3`, waits exactly `[7000, 7000]` (no wait after the final attempt).
3. `a 404 halts LIVENESS_HTTP_ERROR on attempt 1 with no backoff`: exactly 1 pinned call, zero waits, `status_code` 404.
4. `a non-html 200 halts LIVENESS_HTTP_ERROR on attempt 1 with no backoff`: exactly 1 pinned call, zero waits.

Every pre-existing test in the same file must stay green unchanged — including `liveness honors configured attempts across addresses` (a budget spent on thrown requests still ends in `LIVENESS_CHECK_FAILED`) and the redirect-hop failover test. If a planned test stays red once your implementation is correct per these criteria, return a mismatch instead of editing it.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` — the file you change. Read the whole attempt loop and the redirect-hop inner loop first.
- `.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts` — the committed red-first tests and the existing conventions.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` — `halt`/`DeployHalt`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (edit nothing else):

1. `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts`:
   - Export `isTransientStatus(status: number): boolean` — exactly `status >= 500 && status <= 599`. U2's url-smoke will import this; the export name is the contract.
   - In `checkLiveness`'s attempt loop: after the redirect chain yields a non-null `response`, before the existing `response.status !== 200` halt, when `isTransientStatus(response.status)` and `attempt < attempts`: `await response.body?.cancel()`, then `await sleep(backoffSeconds * 1000)`, then continue the attempt loop. On the last attempt (`attempt === attempts`) fall through so the existing `LIVENESS_HTTP_ERROR` halt fires unchanged with `status_code`.
   - Change nothing else: redirect-hop failover stays exactly as it is (a non-error response already ends address failover; a 5xx never fails over because of this, no new guard needed), thrown requests keep the existing catch that retries and finally halts `LIVENESS_CHECK_FAILED`, `LivenessInput`/`LivenessDeps`/`LivenessResult` types unchanged, the module-header comment contract list gains one accurate line about the transient retry.
2. `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness.md`: the `# Liveness` prose states the retry rule — a status 500-599 answer retries through the existing backoff/attempt budget and only the last attempt halts `LIVENESS_HTTP_ERROR` with `status_code`; 4xx, a 200 without `text/html` and a missing title still halt on the attempt they occur; a budget spent on thrown requests keeps `LIVENESS_CHECK_FAILED`. Keep the frontmatter byte-identical; edit only the prose after the frontmatter.

Interfaces you consume: `deps.pinned`, `deps.sleep`, `config.infrastructure.liveness_check_attempts` / `liveness_check_backoff_seconds` — all already present in the file. No new config key, no new dependency.

Prerequisites: none. No other unit's output is consumed. Worker worktree created at commit `4c7c590210` (the leaf lane HEAD at wave creation).

## 5. Do-not, reasons and exceptions

- Do not edit any test file: planned tests belong to the planner; a red planned test is a mismatch return, not a repair. Exception: none.
- Do not change the redirect-hop loop, the settle logic, `resolveLivenessAddresses` or any halt code text beyond what section 4 says: sibling consumers (`deploy-core.ts`, `shutdown-core.ts`, redeploy-reconcile tests) depend on their exact behavior. Exception: a revised brief from A authorizing it.
- Do not retry 4xx or non-HTML 200 responses: they are real defects, and the negative-case tests above fail if you do. Exception: none.
- Do not fail over to another settled address on a 5xx: the brief's criterion 1 asserts exactly 3 pinned calls. Exception: none.
- Do not run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 4c7c590210` and make the unit's one returned commit. Exception: none.
- Do not write commands that wait on a human; no poll or sleep loops — run a slow command once in the foreground with the timeout above its expected run time and wait on its exit. Re-express a harness-denied command inside the same identity (a simpler single command or your own read/edit tools); if no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is undeclared is a mismatch, not something to work around. There is no exception: no human answers your commands.
- Do not stop processes by command-line pattern (`pkill -f`, `killall`, `pgrep | xargs kill`): the pattern matches other leaves' runs on this host. There is no exception.

Restated: the reasons above are why each exclusion exists, and the only exceptions are the ones stated inline.

## 6. Ordered steps

1. Read the files in section 3 (criterion context).
2. Edit `liveness/index.ts` per section 4 (criteria 1-4).
3. Run the targeted test command in section 7. Iterate until green (criteria 1-4 plus the pre-existing tests).
4. Edit `liveness.md` prose per section 4.
5. Lint check: `bunx biome lint .claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` — no new errors.
6. Commit your chunk as ONE commit on the detached HEAD, conventional style `fix(dev-cf-pages-deploy): ...`. Your changed files are not test files, so no `Test-Change:` trailer applies.

Advisory size: 2 files, under 15 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Install deps first (the worktree is fresh):

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
```

Targeted test command (run from the worktree root):

```
akrogon run-check --name u1-liveness -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts
```

Cite the printed `check u1-liveness: <exit> <path>` line in your report. Run nothing else: no `akrogon verify`, no wider suites — those belong to A.

## 8. Done-when, evidence and report

Done when the targeted command exits 0 with all tests in the file passing, both owned files carry the section-4 changes, and one commit on the detached HEAD holds the whole chunk. Return the commit ID plus the report below, citing the kept check line, with at most a short excerpt of output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
