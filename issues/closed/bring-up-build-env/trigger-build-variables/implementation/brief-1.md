# Worker brief 1 — repair F1 and F2 (trigger-build-variables check.fix)

## 1. Goal

Repair the two proven product defects handed to slot A in the leaf's `review-B.md` (check.repair entry, 2026-12-01), per plan decisions F1-D1 and F2-D1 recorded in the leaf `plan.md` Implementation notes dated 2026-12-01. Both repairs are small, mechanical, and already have red reproduction tests committed on the lane head you were created at.

## 2. Numbered acceptance criteria

1. **F1 — rollback gate covers retry-exhausted rejections.** In `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, `setTriggerBuildVariableEntries` re-halts any `DeployHalt` thrown by the shared `request()` wrapper's rate-limit or quota pre-mapping (codes `CF_API_RATE_LIMIT_EXCEEDED`, `CF_ACCOUNT_QUOTA_EXHAUSTED`) as `BUILDS_TRIGGER_FAILED` at phase `connectors/builds-wiring`, preserving the original halt's message and context. All other callers of `request()` keep today's rate-limit and quota semantics. The reproduction test `trigger build variables > confirmed emdash go-live restores deleted DNS records and starts no build when the variables PATCH exhausts 429 retries` in `deploy-core.test.ts` passes; it asserts the `BUILDS_TRIGGER_FAILED` halt, more than one PATCH attempt (retries ran), the deleted DNS record recreated after its deletion, and no build POST.
2. **F2 — every schema-accepted declared name reaches the triggers.** In `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `readBuildEnvValues` builds its accumulator with define semantics (e.g. `Object.fromEntries`) instead of plain-object assignment, so the schema-accepted name `__proto__` becomes a real own key. Behavior for all other names and the `MISSING_ENV` halt is unchanged. The reproduction test `trigger build variables > bring_up sends the schema-accepted __proto__ build_env name as a secret on both triggers` passes; it asserts the `__proto__` own key with `{value: "proto-build-value", is_secret: true}` in both the production and preview PATCH bodies.
3. The full existing criterion suite stays green: every other test in the `trigger build variables` describe and the EmDash read-back/rejection tests pass unchanged.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (read first)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` lines 100-215 — the `request()` wrapper's error mapping (`haltCodeForPhase`, `haltRestFailure`, the `CfTransportError` catch with quota/rate-limit pre-mapping) and `setTriggerBuildVariableEntries`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` lines 3038-3052 — `readBuildEnvValues` and the accumulator; also line 1638 `shouldRestoreAfter` for context (do not edit it).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the two reproduction tests at the end of the `trigger build variables` describe (do not edit any test).

## 4. Change list and needed interfaces

You own exactly two files, no others:

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — wrap the two `request()` calls inside `setTriggerBuildVariableEntries` so a caught `DeployHalt` with code `CF_API_RATE_LIMIT_EXCEEDED` or `CF_ACCOUNT_QUOTA_EXHAUSTED` re-halts as `BUILDS_TRIGGER_FAILED` with the same message and context; rethrow anything else unchanged. `DeployHalt` is already imported in this file (check the import block). `halt` is in scope in the module. Small diff, no new abstraction.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — rewrite the `readBuildEnvValues` accumulator so keys are defined, not assigned. The existing file already uses `Object.fromEntries(Object.entries(x).map(...))` patterns elsewhere; mirror that style.

Wave/commit records: single wave, single unit, no prerequisite chunks, no shared test resource with any concurrent worker (you are the only one). Worker worktree creation commit: `2e9a97c0f7` (`test(build-env): reproduction tests for F1 rate-limit rollback and F2 proto key`).

## 5. Do-not, reasons and exceptions

- Write or edit no test file: the reproduction tests are A's and already red-proof committed; a red or wrong test is a mismatch returned to A with evidence, never a test fix. Exception: none.
- Do not change the `request()` wrapper's rate-limit/quota mapping for other callers — other phases depend on `CF_API_RATE_LIMIT_EXCEEDED` propagating, and the scope is the trigger-variables setter only. Exception: none.
- Do not add `__proto__` to any schema refusal list: criterion 1's accepted-name rule is locked and B's finding requires the accepted key to be carried. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 2e9a97c0f7` and make the unit's returned commit once, so the cherry-pick carries all the work.
- Run commands unattended: write no command that waits on a human, write no poll or sleep loop, run a slow command once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; an undeclared value you need is a mismatch. No human answers your commands.
- Stop no process by command-line pattern (`pkill -f`, `killall`): use `akrogon stop-run <run-id>` for a run you started, or return it as stuck.

These exclusions exist because lane state, tests and process state are shared across workers; the only exceptions are the ones stated.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (dependency install before tests).
2. Read the two production sites and the two reproduction tests. Confirm both reproductions are red on your creation commit if you wish (they are; A ran them red at `check-fix-repro-red` and `check-fix-repro-red-proto`).
3. Edit `deploy-core.ts` `readBuildEnvValues` (criterion 2). Run the proto reproduction test — expect green.
4. Edit `cf-rest.ts` `setTriggerBuildVariableEntries` (criterion 1). Run the 429 reproduction test — expect green.
5. Run the whole `trigger build variables` describe plus the EmDash dry-run test (commands below) — expect all green.
6. Commit once with message `fix(build-env): repair trigger rollback gate and proto-key accumulation`; the commit must carry no `Test-Change` trailer (you change no test file).
7. Fill the report lines below and return with your commit id.

Advisory size: 2 files, under 30 turns.

## 7. Commands

Targeted tests (run from the worktree root, note the `./` prefix):

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "exhausts 429 retries"`
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "__proto__ build_env name"`
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "trigger build variables"`
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "emdash dry-run bring_up"`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Run no other suite; A runs the full proofs and checks.

## 8. Done-when, evidence and report

Both reproduction tests green, the full describe green, no other file touched, one commit on top of `2e9a97c0f7`. Return the commit id and paste the run-check citation lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
