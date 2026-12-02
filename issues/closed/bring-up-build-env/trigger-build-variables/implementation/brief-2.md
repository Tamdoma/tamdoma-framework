# Worker brief 2 — repair F7 (trigger-build-variables check.fix round 2)

## 1. Goal

Repair the regression handed to slot A in the leaf's `review-B.md` (check.repair round-2 entry, 2026-12-01), per corrected plan decision F1-D1' recorded in the leaf `plan.md` Implementation notes dated 2026-12-01 (round 2). The F1 repair's catch sat at the shared setter boundary and rewrote the recorded halt code for legacy callers. Move the classification to the EmDash-only call path. Red reproduction tests are already committed on the lane head you were created at.

## 2. Numbered acceptance criteria

1. **Legacy codes preserved.** In `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, `setTriggerBuildVariableEntries` no longer re-halts: the try/catch added in commit `6b0d35f043` is removed so the function returns to its pre-F1 shape (two bare `request()` calls with `failureCode` `"BUILDS_TRIGGER_FAILED"`). Every caller of the setter — the two-argument `setTriggerBuildVariables`, the static `setTriggerBuildEnvironment` — again surfaces `CF_API_RATE_LIMIT_EXCEEDED`/`CF_ACCOUNT_QUOTA_EXHAUSTED` exactly as before the leaf. The three reproduction tests in `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` pass: PATCH-429, PATCH-quota, and read-back-GET-429 each assert the legacy code.
2. **Cutover classification kept.** In `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `assertEmdashTriggerVars` wraps its `client.setTriggerBuildVariableEntries(...)` call in a try/catch: a caught `DeployHalt` with code `CF_API_RATE_LIMIT_EXCEEDED` or `CF_ACCOUNT_QUOTA_EXHAUSTED` re-halts as `BUILDS_TRIGGER_FAILED` at phase `connectors/builds-wiring` with the original halt's message and context; anything else rethrows unchanged. This helper serves exactly the EmDash bring-up and go-live PATCHes, so criterion 4's rollback contract holds there and nowhere else changes. `DeployHalt` and `halt` are already in scope in this file (verify the imports; `DeployHalt` is used elsewhere in the file).
3. The deploy-core 429 cutover reproduction stays green: `trigger build variables > confirmed emdash go-live restores deleted DNS records and starts no build when the variables PATCH exhausts 429 retries` passes unchanged, and the whole `trigger build variables` describe passes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (read first)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` lines 187-225 — the current setter with the catch to remove.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` lines 3019-3036 — `assertEmdashTriggerVars`, the repair site; confirm its only callers are the EmDash bring-up and EmDash go-live paths (grep `assertEmdashTriggerVars` in the file — expect exactly two call sites, both EmDash).
- The three reproduction tests at the end of the `cf-rest` cluster in `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (do not edit any test).

## 4. Change list and needed interfaces

You own exactly two files, no others:

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — remove the try/catch inside `setTriggerBuildVariableEntries`, restoring the plain two-request body. If the `DeployHalt` import becomes unused, remove it only if it is unused by the rest of the file (check first — it is used elsewhere in the file, e.g. `deleteBuildTrigger`).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — add the try/catch inside `assertEmdashTriggerVars` around the `client.setTriggerBuildVariableEntries` call.

Wave/commit records: single wave, single unit, no prerequisite chunks, no shared test resource (you are the only worker). Worker worktree creation commit: `64cdf6d628` (`test(build-env): reproduction tests for F7 legacy halt-code regression`).

## 5. Do-not, reasons and exceptions

- Write or edit no test file: the reproduction tests are A's; a red or wrong test is a mismatch returned to A with evidence, never a test fix. Exception: none.
- Do not leave the catch in both places and do not re-introduce any classification inside `cf-rest.ts`: the shared setter boundary is exactly what broke legacy callers. Exception: none.
- Do not touch `shouldRestoreAfter` or any rollback code: F1's proof already passes and the rollback gate is correct once the right code reaches it. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 64cdf6d628` and make the unit's returned commit once, so the cherry-pick carries all the work.
- Run commands unattended: write no command that waits on a human, write no poll or sleep loop, run a slow command once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; an undeclared value you need is a mismatch. No human answers your commands.
- Stop no process by command-line pattern (`pkill -f`, `killall`): use `akrogon stop-run <run-id>` for a run you started, or return it as stuck.

These exclusions exist because lane state, tests and process state are shared across workers; the only exceptions are the ones stated.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Verify `assertEmdashTriggerVars` has exactly two call sites, both EmDash paths (criterion 2's scope guard). If a static path calls it, return a mismatch with the evidence instead of proceeding.
3. Remove the setter catch in `cf-rest.ts` (criterion 1). Run the three emdash-profile reproduction tests — expect green.
4. Add the catch in `assertEmdashTriggerVars` (criterion 2). Run the deploy-core 429 cutover test — expect green.
5. Run the full `trigger build variables` describe and the full emdash-profile cf-rest cluster (commands below) — expect all green.
6. Commit once with message `fix(build-env): scope the rollback classification to the emdash trigger path`; no `Test-Change` trailer (you change no test file).
7. Fill the report lines below and return with your commit id.

Advisory size: 2 files, under 25 turns.

## 7. Commands

Targeted tests (run from the worktree root, note the `./` prefix):

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts -t "CF_API_RATE_LIMIT_EXCEEDED"`
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts -t "CF_ACCOUNT_QUOTA_EXHAUSTED"`
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "exhausts 429 retries"`
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "trigger build variables"`
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts -t "cf-rest"`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Run no other suite; A runs the full proofs and checks.

## 8. Done-when, evidence and report

All five targeted commands green, no other file touched, one commit on top of `64cdf6d628`. Return the commit id and paste the run-check citation lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
