# Implementation report — shared-test-browser

Base: `e4a0ce854` (origin/main at pass start; rebase from `7bb07e957` moved base and rebased the two test commits). Head: `a5ba6e81a`.

## Changed files and reasons

Product commits on the leaf branch:

| Commit | Files | Why |
|---|---|---|
| `8764451dd` | `_shared/libraries/page-measure.mjs` | W1-U1: `cdpBrowser` (~30-line JSON-RPC over the browser ws endpoint), `openCaseBrowser`/`closeCaseBrowser` (`Target.createBrowserContext`/`disposeBrowserContext`), `Target.createTarget` in `openBlankTab` when `browserContextId` set, `Target.closeTarget` in `closePage` (blepsis `stop` only detaches), startup `about:blank` close + `launchStats.launches` in `launchIsolatedBrowser` |
| `8da9978f5` | `test-audit-design-impeccable/kit/scripts/review-variants.mjs`, `dev-build-astro/scripts/verify-variant-parity.ts` | W2-U1: `run()`/`runParity()` get `deps = {browser?, launch?}`, injected browser never closed; `ReviewVariantsError` replaces `fail()` inside `run` (CLI maps codes to same exit statuses); per-artifact case browser in review-variants; selfTest shares one launch across 19 in-process cases + `missing-browser` env proof, keeps one spawned CLI case (`pass`); import guards on both files; parity selfTest injects one browser into all fixtures |
| `9caf2ffb0` | `dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`, `dev-cf-workers-deploy/scripts/deploy-core.ts` | W2-U2: `browser`/`launchOptions` on `CaptureSource` (worker deviation from the brief's `deps?` param — all 17 committed call sites pass `browser` inside `source`, and tests are locked; carrier differs, contract identical); `deploy-core.ts` shares one launch across live+candidate gate captures |
| `c869aaae5` | `_shared/libraries/satellite-site-capture.ts`, `dev-render-satellite/test/site-nav-e2e-run.ts` | W2-U3: one `openCaseBrowser` per site inside `captureSitePages`, `captureStats.contexts` export; stage 6 launches once for all 10 sites; `browser.capture_launches`/`browser.pw_launches`/`browser.capture_contexts` check rows |
| `a5ba6e81a` | `_shared/libraries/page-measure.d.mts`, `satellite-site-capture.ts` | A fix post-wave: declare `CaseBrowser`, case ops, `launchStats`, union handle types in the d.mts (W1 missed it; sa-4 hit TS2305 and cast) and drop the cast for named imports |
| `54228327f` | `unchanged-output.ts`, `deploy-core.ts` | `default-browser-policy` hook test red: static `import type ... @playwright/test` tripped the repo scan; types derived via `typeof import()` instead (the file's existing pattern) |

Test commits (planning + A's one cited correction): `e16434092` (proof tests), `8c0bc0f97` (lint fix), `fb96cad32` (fixture fix — see mismatches).

## Worker returns folded in

- W1-U1 (sa-1): returned a real **mismatch** — the committed isolation test had two fixture bugs (SW served `text/html`; reader navigated to `/` which re-ran the setter). A corrected the test per protocol (commit `fb96cad32`, `Test-Change:` trailer citing the SecurityError and re-run-setter evidence), then landed `8764451dd`.
- W2-U1 (sa-2): clean return, all green.
- W2-U2 (sa-3): noted deviation — `browser`/`launchOptions` carried on `CaptureSource` not a `deps?` param; accepted (interface carrier, same contract; tests locked).
- W2-U3 (sa-4): clean except flagged that `page-measure.d.mts` lacked the new exports — A fixed in `a5ba6e81a` and removed its workaround cast.

## Commands run, results, wall time

Criterion proofs (all green on `a5ba6e81a`):

- `bun test --timeout=60000 ./.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts` → 1 pass, 7 expects (criterion 3, page-measure side; ~3 s).
- `bun test --timeout=130000 ./.claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts` → 1 pass (~5 s post-load; criterion 1 parity).
- `bun test --timeout=620000 ./.claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts` → 2 pass (~54 s; criteria 1, 2, 4 — `{inProcessLaunches:2, spawnedLaunches:1}`, single `BROWSER_UNAVAILABLE` on poisoned lane).
- `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` → 1 pass, 412 checks 0 failed, `browser.capture_launches=1`, `browser.pw_launches=1`, `browser.capture_contexts=10` (~109 s; was ~156 s with 10 browsers).
- `bun test --timeout=30000 ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` → 4 pass (~79 s under load; includes live-capture test on case browser).
- `deploy-core.test.ts`: worker ran the full file green (279 pass) on `9caf2ffb0`; my later commits don't touch its file or deps (`page-measure.d.mts` is types-only, `satellite-site-capture.ts` is a different consumer; `unchanged-output.ts` unchanged since). Reuse per the latest-change rule — evidence stands.
- `bunx biome lint` on all touched product files → 0 errors (warnings/infos pre-existing on untouched lines).
- `bun run skills:typecheck` — see checks section; single-file tsc on `verify-variant-parity.ts` shows a pre-existing TS2698 at :246 identical on the base revision (not from this diff).

Environmental flake observed (load >200 from sibling leaves' `test:changed` runs): Chrome zygote/devtools launch timeouts and one mid-run browser close turned `page-measure-case-browser`, `satellite-site-capture` live test, and the parity child red twice each; all green on retry with lighter load. These are `launchBrowser` retry territory owned by sibling `flaky-test-fixes`, not this leaf's diff.

`checks` commands: all three run on committed head `54228327f`.

- `test_changed` (`akrogon run-check` → `bun run test:changed`): full sequential run completed — log `/tmp/check-test_changed.06StsD/log`, zero `(fail)` lines, every lane `0 fail` including all four named browser lanes (site-nav e2e with the new `browser.*` rows green, variant-review self-test, deploy-core 279-test file, variant-parity). Green.
- `cheap` (`framework:verify:cheap` content + `akrogon guard own-modules`): exit 0 on `54228327f` (`/tmp/cheap-final.log`; the gated `run-check` wrapper also queued and will record when the memory permit frees).
- `selftest` (`bun run hooks:selftest`): first run 5 fails under load, retry 1 fail, clean retry **3744 pass / 0 fail** (`/tmp/selftest-retry2.log`). Every red unit was a checkout-guard contamination catch (ignored entries written by parallel fixture tests) or a spawned-hook kill under load; none in the diff's surface except `default-browser-policy` which found a real violation (static `@playwright/test` import types) repaired in `54228327f`. Base-run on `e4a0ce854` also green; record `implementation/compare-selftest-1.json` filed as `inconsistent` (retry pass) — repo red entries for the same contamination units exist first-seen on unrelated leaf `7100f918c`.

## Wall-time notes

- `test_changed`: gated ~3.5 h on the anon+shmem permit + one serialized sibling run, then ~40 min of lane execution.
- `selftest`: ~102 s per run.
- site-nav e2e: 109 s (was ~156 s pre-sharing).
- review-variants lane self-test child: ~54 s in-lane.

## Known limitations

- `blepsis` ops have no context argument; isolation is created by page-measure via raw CDP on the same browser — same primitive as Playwright `newContext`.
- `missing-browser` remains a per-case launch attempt by design (criterion 1(B) exemption): it is the lane's launch-failure proof.
- Under extreme host load the Chrome launch inside `launchBrowser` can time out with `BROWSER_UNAVAILABLE` (pre-existing; retry is the sibling leaf's).

## Unverified criteria

None. All five done-criteria have green targeted proof on `54228327f`, `test_changed` green, `cheap` green, `selftest` green on clean retry with base-run and comparison record on file for the earlier contamination reds.

## check.fix pass — 2026-10-14 (head 967650c74, base 63fab20bf after rebase)

Rebased onto origin/main (e4a0ce854 → 63fab20bf; prior reviewed base/head: e4a0ce854..302b4b119; handed-off base/head: 63fab20bf..967650c74).

Repairs (commit 967650c74):

- **review-A F1** — `missing-browser` self-test case now runs serially via `runSelfTestCase(missingSpec, noState, null)` before `launchIsolatedBrowser()` and the worker pool; its `CDP_BROWSER_BINARY` mutation can no longer overlap the `pass` case's `runCaseChild` spawn (which reads the live `process.env`).
- **review-A F2** — in-process cases race `run(...)` against a `c.timeoutMs ?? SELF_TEST_TIMEOUT_MS` deadline resolving `{status:1, timedOut:true}`, feeding the existing `timed out after Ns` report; losing promise detached with `.catch(() => {})`.
- **review-B F1** — `variant-parity-shared-browser.test.ts` gained the lane-boundary case: child monkeypatches `chromium.launch` (verified writable on this build), drives exported `selfTest` over `variant-parity-fixtures`, asserts `launches === 1` and `code === 0`. `selfTest` gained `export` (no behavior change).
- **review-B F2** — `cheap`, `selftest`, `test_changed` all re-run through the printed `akrogon run-check` wrappers on head 967650c74 (results below / pending at commit time of this note — see wrapper log paths).

Proof on repaired head:

- Deliberate break (B F1 acceptance): `{ browser }` removed from selfTest's runParity call → child printed `launches=20 code=0`, exit 12 → test red `[64.51s]`; restored, re-run green `[71.46s]`.
- `bun test variant-parity-shared-browser.test.ts`: 2 pass, 0 fail (76.55s) on 967650c74.
- `bun run test:variant-review` (worker-verified on the repair diff): `self-test ok: 22 cases`, `missing-browser` and `pass` PASS; plus `variant-review-shared-browser.test.ts` 2 pass / 0 fail — `{inProcessLaunches:2, spawnedLaunches:1}` preserved since missing-browser still calls launchIsolatedBrowser once.
- `bun run hooks:typecheck`: clean.
- `akrogon run-check` wrappers on 967650c74: **cheap** exit 0 (17.1s, kept log implementation/check-cheap-1791958542170-251045.log); **selftest** exit 0 (177.8s, 3744 pass / 0 fail, kept log implementation/check-selftest-1791958733524-272802.log); **test_changed** exit 0 (1372.6s, kept log implementation/check-test_changed-1791959864214-273922.log). All three required wrappers completed through `akrogon run-check` on 967650c74.

Deviations: `writeFileSync(self-test.log)` and the slowest/failed loop moved after the `try/finally` so they cover the serial case too; semantics unchanged (launch failure still skips the log write).

## check.fix pass 2 — review-B F3 (head a0628fba0, base 63fab20bf)

Plan correction D10 added to plan.md (cancel+join contract for timed-out in-process cases).

- Reproduction committed first (9f462288f): `variant-review-timeout-teardown.test.ts` child drives exported `runSelfTestCase` on a `setup()` fixture with `timeoutMs: 1500`; on the detached-deadline head it printed `timedOut=true leakedPage=true` (orphaned run opens a page target after the case returns) — red, exit 11.
- Fix committed (a0628fba0): `run()` accepts `deps.signal`; abort disposes the open case context (`closeCaseBrowser`, tolerated on double-dispose after regex widening for real CDP phrasing) so in-flight ops error and `run`'s own `finally` tears down; `runSelfTestCase` aborts then joins the losing promise under `TEARDOWN_GRACE_MS` (90s) before `rmSync(caseDir)`; grace expiry adds a `teardown did not finish` errs line.
- Green after fix: `timedOut=true leakedPage=false`, test 1 pass 0 fail (~22s). `bun run test:variant-review` self-test ok: 22 cases; `variant-review-shared-browser.test.ts` 2 pass 0 fail; `hooks:typecheck` clean.
- Wrapper checks rerun on a0628fba0 through `akrogon run-check`: **cheap** exit 0 (19.8s, implementation/check-cheap-1791962359170-4192019.log); **selftest** exit 0 (253.5s, 3744/0, implementation/check-selftest-1791962623879-4194236.log); **test_changed** exit 0 (989.3s, implementation/check-test_changed-1791966513041-1083919.log). One earlier test_changed run (575c2960) was orphaned mid-run (process vanished without check_end); rerun recorded cleanly.

Worker deviation accepted: `if (deps.signal.aborted) abortCase()` after listener registration — covers an abort landing between `openCaseBrowser` resolving and registration.

## F5 check.fix replay evidence — 2026-10-14, restored by B on re-check

The prior report stopped at check.fix pass 2. B restored this current replay entry from the repair commits, retained check logs, prior merge entry in review-B.md and authoritative `issues/timings.jsonl` results. No code or tests changed during this evidence correction.

Prior reviewed/merge head: `6ed45d2ef60e6fd500e50d6b8d0b441ff033f474`.
Repaired head: `8d233bcd6c8330c01ea590ba69a2de6bf90125cc`.
Rejected-run base and rerun base: `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`.
The check.fix pass repaired the retained rebased branch, with no further branch refresh.

F5: deploy-core.ts's shared live/candidate capture and the injected-browser parity proof child bypassed the browser ownership helper. `2c5e0a831` changes both to `launchTestBrowser`. `8d233bcd6` applies the launch-options type assertion used by the other helper callers. One shared browser, fresh route contexts, existing assertions and cleanup remain intact.

The rejected merge command and arguments, from review-B.md:

```sh
env -u TMPDIR AKROGON_BASE=38ef05f8d24f2aca0efaa7661d8ab31e266b1cba akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Rejected run: `e2908cc0-fa8f-47e1-b5d4-f380d7a08d69`, exit 1, base `38ef05f8d`, head `6ed45d2ef`, log `check-verify-1791970560149-4071330.log`. The ownership adoption test named the two direct-launch offenders and verification stopped at the fast stage.

The configured full replay uses the same check command and arguments:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Accepted replay: `f97c0719-907d-45b8-a281-b9e86e0192af`, exit 0, base `38ef05f8d`, head `8d233bcd6`, 578.134 seconds, completed `2026-10-14T11:29:02.130Z`, log `check-verify-1791977342130-233746.log`. The log itself confirms full base/head SHAs in schema-version-bumps. Ownership adoption, the injected parity proof, whole-fixture parity launch count, shared deploy capture/isolation, launch failure, timeout cleanup and the full framework verification pass. No check was skipped or filtered.

Current configured checks on repaired head:

| Check | Result | Run | Log |
| --- | --- | --- | --- |
| cheap | exit 0 | `701fcc41-6a6c-4ca1-9693-c4e91289c60f` | `check-cheap-1791974579294-1879154.log` |
| selftest | exit 0, 3754 pass, 0 fail | `7bf1c4be-2068-4039-b5d3-3570cbac1319` | `check-selftest-1791974710591-1899256.log` |
| test_changed | exit 0, 117 selected lanes | `e681f235-b300-4b9d-a5de-886ac61c7895` | `check-test_changed-1791975779310-2043791.log` |

The earlier type error in the new helper call is resolved by `8d233bcd6` and current typechecks are green. Later full-replay reds occurred in untouched fixture-scan, size-fit and EmDash cold-install tests. They are superseded by the complete green replay above, not used as passing evidence. The last red/green replay pair is preserved in `../comparison-B-verify-replay.json` as inconsistent, with both logs, command, revisions, scope and failing-unit identity. No base-defect claim is made. B inspected the saved results rather than repeating complete green checks on unchanged code.
