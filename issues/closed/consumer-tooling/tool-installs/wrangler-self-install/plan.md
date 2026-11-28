# Plan: wrangler-self-install

## Decisions

- D1: `assertWranglerVersion` in `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` gains a second parameter `install`, a function taking the tool root and returning `{ exitCode: number; output: string }`. Its default `installWranglerTool(root)` is the real install: `rm -rf <root>/node_modules` (rmSync recursive force), `spawnSync(process.execPath, ["install", "--frozen-lockfile", "--cwd", root], { encoding: "utf8" })` with no `env` key so the child inherits the process environment (as the updater's `runInstall` does, so proxy/registry variables reach it), and on `error` or non-zero exit `rmSync` `node_modules` again. `output` is `stdout + stderr` of the install spawn. (Locked decisions 1, 3 and the inheriting-environment correction; `process.execPath` as the Bun binary is locked text.)
- D2: Probe flow: `resolveWrangler({root, expected, env: {PATH}})`; `ok` returns. Any other status while `<root>/package.json` exists prints one line naming the folder and pinned version (`installing wrangler <expected> into <root>`), runs `install(root)`, then re-probes. Second `missing` → `WRANGLER_NOT_INSTALLED`; second `failed` or `mismatch` → `WRANGLER_VERSION_MISMATCH`. Each second-probe halt carries `redact(install.output)`, the second probe's `redact`ed stderr where present, the expected and reported versions, and `bun install --frozen-lockfile --cwd <root>` for a manual offline retry. (Locked decision 1.)
- D3: When `<root>/package.json` is absent the install never runs and nothing is printed; each non-`ok` status maps to today's halt code, with the message naming the missing `<root>/package.json` instead of the install command. `WRANGLER_NOT_INSTALLED` keeps `wrangler_bin` in context; `WRANGLER_VERSION_MISMATCH` keeps `exit_code`/`expected`/`actual` as today. (Locked decision 2.)
- D4: The installer seam stays in-process only: tests pass a recording installer; both preflights (`runPreflight` line ~144, `runShutdownPreflight` line ~179) keep calling `assertWranglerVersion(version)` with no second argument, so the default runs the real install. `run-network.ts` gains no probe call (decision 4 withdrawn). Unchanged: `_shared/libraries/wrangler-bin.ts`, `data/wrangler-version.txt`, `dev-cf-workers-deploy`'s runner, the updater's `runInstall`, `run-satellite-update-replay.ts` (its stub probe stays `ok`, so no install runs there).
- D5: No install lock and no retries on the install (locked decisions 5 and the rejected lock). A failed install removes `node_modules`, so the second probe is `missing` unless a partial `.bin/wrangler` survived — both paths produce a halt carrying the install output.
- D6: Test seam shape: the recording installer is a closure `(root) => { calls.push(root); return { exitCode, output } }` created inside each test; `assertWranglerVersion` accepts the sync function (it may `await` the result, which also accepts async installers). No new helper file; the cases live in `deploy-core.test.ts` beside the existing preflight halt tests.
- D7: `deploy-core.test.ts` edits: import `assertWranglerVersion`; delete the test "the named install command installs the real 4.54.0 pin from another directory" (criterion-1 deletion, signpost 5a); rewrite the three preflight halt tests' message assertions (they assert today's install-command text, which changes under D3 because the fixture tool folder holds no `package.json`); add the criterion-2 and criterion-3 blocks after them.
- D8: `project-wrangler.fixtures.ts` keeps its spine (OLD_BASE `5234db46…` consumer, genesis update, 4c byte-identity, 4d second `--check`, C6 scratch) and replaces the 4a/4b block: before the probe assert `package.json` and `bun.lock` exist and `node_modules` does not under `<consumer>/.claude/tools/pages-wrangler`; run the `bun -e` probe calling `assertWranglerVersion("4.54.0")`; assert exit 0, combined output contains the install line naming the tool folder and `4.54.0`, `node_modules/.bin/wrangler` exists, and `env -i` + wrangler-free PATH `--version` prints `4.54.0` (kept from 4b as the real-pin observation). The hand-run install and the WRANGLER_NOT_INSTALLED/inverse assertions are deleted.

## Read-first paths

- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` (`assertWranglerVersion`, ~line 100; `redact` already imported)
- `.claude/skills/_shared/libraries/wrangler-bin.ts` (`resolveWrangler`, `WranglerProbe` statuses, `wranglerRoot`; unchanged)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` (both call sites; unchanged)
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` (`createFixture` wrangler stubs, `pagesWranglerToolDir`, `withFixtureWranglerRoot`, `pathWithoutWrangler`, `plantDecoy`)
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (preflight halt block ~lines 1774–1855; import line 14)
- `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` (criterion-4 test, line ~175)
- `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` (criterion-1 fixture) and `fixture-harness.ts` (`spawnBun` env deletion, `publishFixtureRelease`, `requirePinned`)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`runInstall` ~line 735 — the shape the runner's installer mirrors minus inherit-stdio/process-exit)
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` (`DeployHalt.context` types)
- `package.json` (`test:cf-pages-deploy` script composition)
- `learnings/LESSONS.md` (spawnSync/main-thread fixture server trap — not applicable, no in-process server; env-pin lesson — `spawnBun` already deletes `CLAUDE_PROJECT_DIR`/`TAMDOMA_WRANGLER_ROOT`)

## Needed interfaces

- `resolveWrangler({root, expected, env})` → `WranglerProbe` (`ok`/`missing`/`failed`/`mismatch`); exists.
- `DeployHalt` with `context: Record<string, string|number|boolean|null>`; exists.
- `Bun.spawn`/`spawnSync` with `process.execPath` as binary, `--cwd` flag form `bun install --frozen-lockfile --cwd <root>`; the locked command form.
- `akrogon run-check --name <label> -- <cmd>` for every kept proof command.

## Units and waves

- Wave 1 — U1: `deploy-core.test.ts` edits (D6, D7): import, three rewritten halt assertions, deleted real-install test, new criterion-2 and criterion-3 blocks.
- Wave 1 — U2: `project-wrangler.fixtures.ts` 4a/4b rewrite (D8). Disjoint path from U1; no shared test resource (U2's run spawns subprocesses, U1 runs in-process); no dependency between them.
- Wave 2 — U3: `wrangler-runner.ts` `assertWranglerVersion` + default installer (D1–D5). Prerequisite: U1 and U2 committed red (the test commit lands before product code).

## Done-criteria, verification and condition checks

### Criterion 1 — self-install over the shipped manifest and lock

Observation: real boundary is a consumer checkout after `framework:update` whose `.claude/tools/pages-wrangler` holds `package.json` and `bun.lock` and no `node_modules`. Before: `assertWranglerVersion("4.54.0")` exits non-zero `WRANGLER_NOT_INSTALLED`. After: exit 0, one install line names the folder and `4.54.0`, `node_modules/.bin/wrangler --version` prints `4.54.0` under `env -i`. Catches the product failure — every fresh-clone deploy halting `WRANGLER_NOT_INSTALLED` (#803) — and proves the install ran against the shipped lock (`--frozen-lockfile` cannot deliver a version the lock does not name).

- Test: the rewritten criterion-4a block in `project-wrangler.fixtures.ts`.
- Proof command: `akrogon run-check --name crit1-self-install -- bun .claude/skills/admin-factory-update/test/run-fixtures.ts` from the worktree root (the brief's named runner; runs every `*.fixtures.ts` in sequence, this file included). One direct invocation of the fixture file (`bun .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts`) is the cheap red demonstration at plan time: it executes the same file and fails at the same new assertion.
- Intended red (missing behavior): the rewritten file reaches the 4a probe, the probe exits non-zero `WRANGLER_NOT_INSTALLED`, and the file throws on the `exitCode !== 0` assertion — recorded below under Red demonstrations.
- Size: minutes (the prior file's recorded run ~350 s; the real install adds tens of seconds). Rerun trigger: a change to `wrangler-runner.ts`, `wrangler-bin.ts`, the updater's delivery of `.claude/tools/`, or the shipped `bun.lock`; it is inside `test:factory-update`/`run-fixtures.ts`, so every `framework:verify` reruns it.
- Condition checks: the criterion's conditions — `package.json` present, `bun.lock` present, `node_modules` absent, install of the 4.54.0 pin, preflight passes with no operator step — are asserted inside the fixture itself (D8). A pre-seeded `node_modules` or a missing lock would make the asserted precondition fail rather than pass silently. No separate case needed: each condition is an assertion in the run that produces the result, so a violated condition throws before the pass is reported.

### Criterion 2 — install failure path halts once, carrying the install output

Observation: real boundary is `assertWranglerVersion` itself with the recording installer. Before (all three first-probe states `missing`, `failed`, `mismatch`): today's code halts immediately with no installer contact. After: one installer call each, then the second probe decides the code — `WRANGLER_NOT_INSTALLED` on second `missing`, `WRANGLER_VERSION_MISMATCH` on second `failed`/`mismatch` — and the one thrown halt carries the install output, the expected and reported versions (mismatch), and the manual install command.

- Tests (three new cases in `deploy-core.test.ts`, each binding the fixture root via `withFixtureWranglerRoot`, each writing `package.json` into the fixture tool folder):
  - C2a "install on a missing wrangler runs the installer then halts WRANGLER_NOT_INSTALLED with its output": stub `kind:"none"` + `package.json`; installer returns `{exitCode: 1, output: "install exploded"}`; asserts exactly one call, `code === "WRANGLER_NOT_INSTALLED"`, message contains `"install exploded"`, `wrangler_bin`, and `bun install --frozen-lockfile --cwd ` + tool dir.
  - C2b "install on a version mismatch runs the installer then halts WRANGLER_VERSION_MISMATCH with versions and output": stub `kind:"static", stdout:"wrangler 9.9.9\n"` + `package.json`; installer returns `{exitCode: 1, output: "install exploded"}`; asserts one call, `code === "WRANGLER_VERSION_MISMATCH"`, `context.expected === "4.54.0"`, `context.actual === "9.9.9"`, message contains install output and the manual command.
  - C2c "install on a crashed wrangler runs the installer then halts WRANGLER_VERSION_MISMATCH with probe stderr and output": stub `kind:"static", stdout:"", stderr:"wrangler exploded", exit:3` + `package.json`; installer returns `{exitCode: 1, output: "install exploded"}`; asserts one call, `code === "WRANGLER_VERSION_MISMATCH"`, `context.exit_code === 3`, message contains `"wrangler exploded"`, `"install exploded"` and the manual command.
- Proof command: `akrogon run-check --name crit2-installer-halts -- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (runner exists at base; file is run whole — its other tests must stay green before and after).
- Intended red: all three fail today — `assertWranglerVersion` has no `install` parameter, so the closure is ignored and the thrown halt contains no install output (C2a additionally keeps the old message); recorded below.
- Size: seconds. Rerun trigger: a change to `wrangler-runner.ts` or `wrangler-bin.ts`; the file is inside `test:cf-pages-deploy`, rerun by `framework:verify`.
- Condition checks (each against the criterion's stated conditions):
  - "damaged install (`failed`) and wrong version both reach the installer": C2c and C2b are the cases; shown red today because the parameter is ignored — no installer call is the missing behavior itself, so the red needs no deliberate break.
  - "one halt carrying the install output": the single-call count (`calls` has length 1) plus the output assertions pin exactly one install attempt per call. A loop or a skipped output fails the assertions.
  - "install output and probe stderr both reach the one halt through `redact`": the marker strings are asserted verbatim; a lost `redact` would still pass, which is accepted — `redact` on fixture output is identity, and its own library is tested separately. A real secret in install output is redacted by the shared helper in production; recording it as a limit below.
  - The installer-parameter default cannot be checked without a network install; criterion 1 is the only place the default path is observed, by design ("this is the one real registry install").

### Criterion 3 — no `package.json`: no install call, halt names the missing `package.json`

Observation: same direct-call boundary with a fixture tool folder holding `node_modules/.bin` (created by the fixture) and no `package.json`. Before: `WRANGLER_NOT_INSTALLED` naming the install command. After: `WRANGLER_NOT_INSTALLED` naming `<tool>/package.json`, and the recording installer's call array stays empty — the "makes no install call" condition proven in the same run the halt is thrown, before any installer could have run.

- Test: C3 "a tool folder without package.json makes no install call and halts naming the missing package.json" — stub `kind:"none"`, recording installer, assert `calls.length === 0`, `code === "WRANGLER_NOT_INSTALLED"`, message contains `path.join(pagesWranglerToolDir(fixture.root), "package.json")` and does not contain `bun install`.
- Companion assertion edits (same file, no new cases): "preflight halts WRANGLER_NOT_INSTALLED naming the project-local path" keeps code and `wrangler_bin` assertions but swaps the install-command `toContain` for the `package.json` path and adds `not.toContain("bun install")`; "preflight halts WRANGLER_VERSION_MISMATCH on a wrong local version" and "preflight halts WRANGLER_VERSION_MISMATCH carrying stderr and exit code" do the same swap — their fixture folders also hold no `package.json`.
- Proof command: same `crit2-installer-halts` run (same file, same command).
- Intended red: `calls.length === 0` passes trivially today but the message assertions fail — today's halt names `bun install`, not `package.json`; recorded below.
- Size: seconds. Rerun trigger: same as criterion 2.
- Condition checks: "no install call" is the zero-count assertion — a reachable break (install running without `package.json`) fails it directly. "halts naming the missing `package.json`" is the two message assertions; a halt naming the install command fails `not.toContain`.

### Criterion 4 — hash-identical update makes no wrangler call (kept property)

Observation: `redeploy-reconcile.test.ts` "hash-identical update publishes the snapshot and closes without any wrangler call" asserts `wranglerCalls(fixture, /.+/)` is empty — the fixture's call log records every binary spawn, and a `--version` probe would appear there.

- Test: existing, unchanged.
- Proof command: `akrogon run-check --name crit4-hash-identical -- bun test ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`.
- Intended red: none — this is green today and must stay green; it is run now to record the pre-change state.
- Size: minutes (fixture spawns the network deploy). Rerun trigger: any change to `wrangler-runner.ts`, the preflights, or `run-network.ts`; inside `test:cf-pages-deploy`.
- Condition check: the only reachable break would be `assertWranglerVersion` called (or a wrangler spawn added) on the hash-identical path. Traced reason it cannot break: the leaf edits only `assertWranglerVersion`'s body, whose `ok` status returns without touching anything, and whose callers are the two preflights the hash-identical path never reaches; `run-network.ts` is unchanged and `reconcilePendingSite` calls wrangler unprobed only for sites that owe a deploy, which a hash-identical entry is not.

## Red demonstrations (recorded at plan time, kept output)

- C2a/C2b/C2c + C3 + three rewritten assertions: `check crit2-installer-halts: 1` — 74 pass, exactly the 7 expected fails: each new case shows `calls` empty (installer ignored, parameter absent) or the old `bun install` message where `package.json` is now asserted; the three rewritten halt tests fail on the same message swap. Kept log `implementation/check-crit2-installer-halts-1795517465974-3892929.log`. No other failure in the file.
- Criterion 1: `check crit1-self-install-red: 1` — the fixture's own run reached the rewritten 4a probe and the consumer's `assertWranglerVersion` halted `WRANGLER_NOT_INSTALLED` (no installer on HEAD), thrown at `project-wrangler.fixtures.ts:135` on the `exitCode !== 0` assertion; the consumer's real `WRANGLER_NOT_INSTALLED` text with the install command is in the log. Kept log `implementation/check-crit1-self-install-red-1795517515489-3903966.log`. The demonstration ran the single file directly; the criterion's proof command at verification is the named runner `run-fixtures.ts`.
- Criterion 4: `check crit4-hash-identical: 0` — 39 pass, 0 fail, pre-change baseline green. Kept log `implementation/check-crit4-hash-identical-1795517490922-3900367.log`.

## Docs and agents affected

- No agent or human doc is affected: `dev-cf-pages-deploy/kit/quickref.md` lists `WRANGLER_NOT_INSTALLED`/`WRANGLER_VERSION_MISMATCH` as codes only (unchanged); `.claude/skills/AREA.md`'s resolver line is about `wrangler-bin.ts` (unchanged); `admin-factory-update`'s docs describe `runInstall` (unchanged); `dev-cf-workers-deploy` docs describe its own lane (unchanged).

## Recorded limits (carried from the design)

- A persistent environment defect (wrangler that keeps exiting non-zero) makes every rerun reinstall from Bun's cache; C's dissent is recorded in the design and unanswered.
- No install lock: a hand-started second deploy in the same checkout can remove `node_modules` under a live wrangler; the next run repairs it. C's dissent unanswered.
- `redact` covers the secret patterns it knows; install output containing an unknown secret is a shared-helper concern, out of scope.
- The replay harness `run-satellite-update-replay.ts` depends on its stub probe staying `ok`; a stub regression now triggers a real install in that harness (design B W5 condition).

## Implementation notes

None yet.

- 2026-11-24 (check.repair B). Add a criterion 2 case where the installer returns success and the second probe reports a wrong pin. The brief requires a halt whenever the second probe is non-ok, and the existing cases only return install failure.
