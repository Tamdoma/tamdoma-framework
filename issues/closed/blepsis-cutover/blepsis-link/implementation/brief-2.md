# Brief 2 — W1U2: convert every spawned caller to bare `blepsis`

## 1. Goal

Every executable caller spawns `blepsis <op>` directly — no `node`/`process.execPath` runner, no path flag, no `.claude/browser-core` path (plan D4-D7, D10, D12, D13). `blepsis` is a Node ESM CLI already on PATH (`which blepsis` → `~/.local/bin/blepsis`, `blepsis --version` → 0.1.0); calling it as `blepsis` needs no shebang/exec-bit workaround.

Binding strings:
- Install message (use verbatim in every missing-blepsis error): `Install blepsis: \`git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install\` (Node 22+, Chrome-family browser).`
- Env renames: `BROWSER_CORE_RUNTIME_DIR`→`BLEPSIS_RUNTIME_DIR`, `BROWSER_CORE_QUIET`→`BLEPSIS_QUIET`. `CDP_PROFILE_DIR`, `CDP_BROWSER_BINARY`, `CHROME_PATH` stay (blepsis honors them).
- `blepsis` stdout shapes are unchanged: `open_tab` prints `Opened new tab: <id8>  <url>`; `eval` prints the JSON.stringify'd value; stderr error envelope is a JSON line with `code`/`retryable`.

## 2. Numbered acceptance criteria

1. `page-measure.mjs` `bc()` spawns `spawn('blepsis', args, {env:{...process.env, BLEPSIS_RUNTIME_DIR, BLEPSIS_QUIET:'1'}})`; `BROWSER_CORE` constant, `process.execPath` and old env names gone; error text names `blepsis` and (for spawn failure) the install message. `BROWSER_UNAVAILABLE`/exit-3 and `closeBrowser` order (`stop` then kill Chrome then rm runtime) unchanged. Comments updated.
2. `teardown-core.ts`: `liveVerify` uses page-measure helpers via `await import(process.env.TAMDOMA_TEARDOWN_PAGE_MEASURE_MODULE ?? '<abs path to page-measure.mjs>')` — `launchIsolatedBrowser` once, `openPage(route.live_url)` per route, `evalOnPage(target, anchorExpr)` per link returning boolean `=== true` → `LIVE_VERIFY_FAILED`, `closePage` and `closeBrowser` in `finally`. `defaultBrowserCoreEntryPoint`, `TAMDOMA_TEARDOWN_BROWSER_CORE_ENTRYPOINT` and `runEntryPoint`'s browser call deleted; `runEntryPoint` stays for deployer/domain/workers connectors.
3. `run-fixtures.ts` (decommission): sets `TAMDOMA_TEARDOWN_PAGE_MEASURE_MODULE` to a new `test/fixtures/peer-skill-mocks/page-measure-mock.ts`; the invocation-shape lane asserts the stub's recorded calls (`openPage`, `evalOnPage`); `browser-core-mock.ts` deleted; `shutdown-proof.ts` env lines updated to the same mock+log names (`TAMDOMA_TEARDOWN_PAGE_MEASURE_MODULE`, `TAMDOMA_TEARDOWN_PAGE_MEASURE_LOG`).
4. `audit-core.ts`: `commandResultAsync(['blepsis','extract_text_style_evidence', pageUrl, '--color-scheme', scheme], 'CONTRAST_BACKGROUND_UNRESOLVED')`; preflight drops `.claude/browser-core` existence check and `AUDIT_SATELLITE_BROWSER_CORE_CONNECTION` env halt; `BROWSER_CORE_CONNECTION_LOST` removed from halt codes and `preflight.ts:4` comment. `run-fixtures.ts` drops that halt case. `audit-io.ts` ENOENT branch: when `cmd[0]==='blepsis'` the thrown detail includes the install message.
5. `run-satellite-live-replay.ts:951` and `run-satellite-update-replay.ts:836`: `Bun.spawn(['blepsis','extract_text_style_evidence', server.origin + route, '--color-scheme', scheme], …)` — same stdout/stderr/exited handling; `consumerRoot` path joins gone from this call.
6. PR scripts: drop `--browser-core <path>` flag + `browserCore` plumbing in `journalist-pitch-draft.mjs`, `press-release-draft.mjs`, `research-article-draft.mjs`, `press-release-deliverables.mjs`; `draft-script-shared.mjs` `sendPromptToBrowserCore` → `sendPromptToBlepsis({target, prompt})` spawning `blepsis type`; `render_pdf` call spawns `blepsis render_pdf <html> --output <pdf> --prefer-css-page-size`; error text names `blepsis` (+ install message on spawn error); `journalist-pitch-deliverables.mjs:265` `consumer: 'pr-browser-core-recording'` → `'pr-blepsis-recording'`; `browser_core_operation` field → `blepsis_operation`. Test `journalist-pitch-scripts.test.mjs:217-228` drops `--browser-core` flag and instead PATH-prepends a dir containing an executable `blepsis` fake (`spawnSync(process.execPath, [DRAFT_SCRIPT, …], {env:{...process.env, PATH: fakeBin + ':' + process.env.PATH}})`).
7. `verify-script-execution.js`: drop `--browser-core-path` flag, `adapterCandidates`, `resolveAdapter`, `NODE_BIN`; `runAdapter(args)` spawns `spawn('blepsis', args, {env:{...process.env, BLEPSIS_QUIET:'1', PATH: adapterPathPrefix + process.env.PATH}})` where `adapterPathPrefix` is `''` normally and `path.join(scriptExecutionGateFixtureRoot(),'bin') + ':'` inside `--self-test`/fixture runs; missing-adapter branch becomes a spawn-ENOENT → `SCRIPT_EXECUTION_ADAPTER_FAILED` whose stderr line includes the install message (report reason keeps `adapterErrorCode` parsing). `--self-test` asserts `lastAdapterInvocation.file === 'blepsis'` and argv[0] is an op name (drop the `node` + browser-core.mjs path assertions). Fixture stub moves to `fixtures/script-execution-gate/bin/blepsis` (executable `.mjs` with `#!/usr/bin/env node`, or a shell wrapper invoking node) — same op behavior.
8. `gate-script-execution.ts`: drop `--browser-core-path` flag, `browserCorePath` field, usage line; `verifyArgs` drops the flag forwarding. `dev-build-emdash/test/gates/script-execution-base-url.test.ts` (:12,:60,:92) passes the fixture stub path via `--browser-core-path` — rewire it the same PATH-injection way: PATH-prepend the `fixtures/script-execution-gate/bin` dir in the spawned env and drop the flag args (its fixture stub now lives at `bin/blepsis`).
9. `route-fidelity.test.ts`, `simple-banner.test.ts`, `spine.test.ts`: `BROWSER_CORE_RUNTIME_DIR`→`BLEPSIS_RUNTIME_DIR` (incl. comment text); `CDP_PROFILE_DIR` stays; the `browser-core-<32 zeros>.sock` length assertion stays (blepsis still names sockets `browser-core-<id>.sock`). `mpa-navigation/run.js`: env rename only; `pkill` user-data-dir logic unchanged.
10. `write-network-link-plan/test/live.ts`: `spawnSync('blepsis', ['--self-check'])`; missing-path case keeps nonzero expectation via a nonexistent PATH override or missing-path arg — keep its semantics, rename messages.
11. `dev-cf-domain-purchase`: `browser_core_available`→`blepsis_available`, `needs_browser_core_install`→`needs_blepsis_install` in `domain-purchase-core.ts`, `data/browser-core-automation.schema.json`→`data/blepsis-automation.schema.json` (filename, `$id`, enum), `test/run-fixtures.ts` fields/messages, `SKILL.md` + `kit/quickref.md` text.
12. Every changed file: zero `browser-core`/`browser_core`/`BROWSER_CORE` strings except literal blepsis socket-name references in comments/assertions (D-allowed: `browser-core-<id>.sock` is a blepsis-internal filename).
13. `bun run <each unit test>` passes: `bun .claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts`, `bun .claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts`, `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, `node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test`, `bun test ./.claude/workspaces/seo/data-led-pr-campaign/tests/journalist-pitch-scripts.test.mjs`, `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`. (Discover each runner's actual invocation from its shebang/package.json script — `test:satellite-network-decommission`, `test:audit-satellite-network`, `test:script-execution-gate`, `test:data-led-pr-campaign`, `test:cf-domain-purchase` exist in package.json; use those.)

## 3. Read-first list

- `page-measure.mjs:253-266` (bc spawn), :277-341 (Chrome lifecycle), :323-327 (closeBrowser)
- `teardown-core.ts:256,:303-306,:704-727`; `link-resolution.ts:226-249` (live_url shape)
- `audit-core.ts:340-341,:1085-1105`; `audit-io.ts:94-106`
- `run-satellite-{live,update}-replay.ts:934-966,:836-851`
- `verify-script-execution.js` whole file; `gate-script-execution.ts:37,51,106`; `mpa-navigation/run.js:199-210`
- `route-fidelity.test.ts:89-180`
- `draft-script-shared.mjs:99-113`; `press-release-deliverables.mjs:404-424,457`; `journalist-pitch-draft.mjs:382,409-415`; `press-release-draft.mjs:286`; `research-article-draft.mjs:445`
- `domain-purchase-core.ts:146,153,362-363`; `run-fixtures.ts:246-255`
- `write-network-link-plan/test/live.ts`
- `/home/ivan/Work/infra/blepsis/scripts/blepsis.mjs` COMMAND_MAP; `ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: every file listed in AC1-11 — `.claude/skills/_shared/libraries/page-measure.mjs`; `admin-satellite-network-decommission/{scripts/teardown-core.ts,test/{run-fixtures.ts,shutdown-proof.ts,fixtures/peer-skill-mocks/*}}`; `test-audit-satellite-network/scripts/{audit-core.ts,audit-io.ts,preflight.ts}` and `test/run-fixtures.ts`; `.claude/workflow/scripts/run-satellite-{live,update}-replay.ts`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/*.mjs` + `tests/journalist-pitch-scripts.test.mjs`; `dev-build-astro/scripts/{verify-script-execution.js,fixtures/script-execution-gate/**}` + `test/mpa-navigation/run.js`; `dev-build-emdash/scripts/gate-script-execution.ts` + `test/{route-fidelity,simple-banner,spine}.test.ts` + `test/gates/script-execution-base-url.test.ts`; `write-network-link-plan/test/live.ts`; `dev-cf-domain-purchase/{libraries/,data/,test/,SKILL.md,kit/}`.

Shared test resource: real `blepsis` + scratch Chrome live runs are A's job — do NOT run live blepsis ops; unit-level proof uses stubs/PATH fakes only.

Interfaces: page-measure exports unchanged. Stub module must export `launchIsolatedBrowser, openPage, evalOnPage, closePage, closeBrowser` (any extras fine) — mock records each call as JSON lines to `TAMDOMA_TEARDOWN_PAGE_MEASURE_LOG`, `evalOnPage` returns `process.env.TAMDOMA_TEARDOWN_BROWSER_EXPECT_PRESENT === '1'`, `openPage` returns a fake target string, `launchIsolatedBrowser` returns a fake browser object.

## 5. Do-not, reasons and exceptions

- Do NOT run real `blepsis` ops, `blepsis launch`, or any Chrome — live proof is A's; the grant's cleanup obligations sit with A.
- Do NOT keep `--browser-core`/`--browser-core-path` flags or add a `--blepsis-path` flag — the design forecloses path flags; tests stub via PATH.
- Do NOT add presence/version checks (`--self-check` gates) in callers — foreclosed; ENOENT/missing blepsis surfaces the install message instead.
- Do NOT touch `browser-policy.ts`, connector docs, blueprint phase names beyond the `consumer` string, or validators — other units own those. `pr-browser-core-recording`→`pr-blepsis-recording` ONLY in `journalist-pitch-deliverables.mjs` (the blueprint side is W1U3's).
- Do NOT weaken or delete assertions without noting the old expectation's contradiction (fixtures asserting node/browser-core.mjs argv contradict D4's spawn contract — cite that).
- Return a mismatch with evidence instead of widening scope; exception: a revised brief from A.
- Restating: no live browser, no path flags, no presence checks, no files outside the owned list, no unexplained assertion removal; conflicts come back as mismatch.

## 6. Ordered steps

1. page-measure.mjs (AC1) — smallest first; run `node --check`.
2. teardown-core + mock + run-fixtures + shutdown-proof (AC2-3) — run the decommission fixture suite.
3. audit-core + audit-io + preflight comment + run-fixtures (AC4) — run audit fixture suite.
4. replay drivers (AC5) — `bun build --no-bundle` or `node --check` equivalent syntax check.
5. PR scripts + test (AC6) — run `test:data-led-pr-campaign`.
6. verify-script-execution + gate + stub (AC7-8) — run `test:script-execution-gate`; confirm `--self-test` passes with stub on injected PATH.
7. emdash tests + mpa-navigation env (AC9) — `bun test` the three test files' env-related cases only if runnable without full browser run; at minimum `node --check`/bun build them. (Full route-fidelity run is A's live proof.)
8. live.ts (AC10).
9. domain-purchase renames (AC11) — run `test:cf-domain-purchase`.
10. Sweep: `git grep -n 'browser-core\|browser_core\|BROWSER_CORE' <owned paths>` → only permitted socket-name literals; `git grep -n 'BROWSER_CORE_' <owned>` → none.
11. Run `test_changed` command; commit (group logically — one or two commits fine). `Test-Change:` trailer per changed test/fixtures file: `.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts`, `shutdown-proof.ts`, `fixtures/peer-skill-mocks/{browser-core-mock.ts deleted,page-measure-mock.ts added}`, `test-audit-satellite-network/test/run-fixtures.ts`, `journalist-pitch-scripts.test.mjs`, `script-execution-gate` fixture files, `dev-build-emdash/test/*`, `dev-cf-domain-purchase/test/run-fixtures.ts`, `write-network-link-plan/test/live.ts` — each naming reason "blepsis cutover: spawn contract D4/D10".

Advisory size: ~25 files, under 110 turns.

## 7. Commands

```
AKROGON_BASE=89714d0ae240fee67b54db5d9d0f5585e83a4a0a && bun run hooks:parity && bun run contracts:verify
```
Plus per-unit test commands from AC13 (package.json script names). Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/blepsis-link-u2` — run `bun install --frozen-lockfile` first.

## 8. Done-when, evidence and report

All ACs hold; per-file tests pass with pasted output; commit ID(s) returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
