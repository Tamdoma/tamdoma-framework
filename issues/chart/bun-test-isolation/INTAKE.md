# Intake: bun-test-isolation

## Scope

Destination repo: framework (Tamdoma/tamdoma-framework). One outcome: `bun test` runs started from package.json scripts no longer let one test file's global stubs reach another file.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#446
- Operator: 2026-10-27 door pane wA:pMT

## Source: Tamdoma/tamdoma-framework#446

# Test files that leave a stubbed globalThis.fetch break every later file in a shared bun test run

Source: Tamdoma/tamdoma-framework#446
URL: https://github.com/Tamdoma/tamdoma-framework/issues/446

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`bun test ./.claude/skills/dev-build-emdash/test/` (the `test:emdash-conversion` script) is red in a way that depends on file order, not on the code under test. Every failure appears after `launch-sequence.test.ts` runs:
- Local-server tests (`fill-local.test.ts`, `end-offer.test.ts` via `helpers/offer-hub.ts`) poll for about 200s each and fail with "test server never answered" or "offer hub never answered".
- capturePage, emdash-api and cache-header tests fail with "unexpected fetch <url>" or "fetch failed".

The same pattern shows at main `aac40283d` and at the head of leaf `config-helper-require` (head run: 556 pass, 38 fail across 55 files). Because each server test waits about 200s, a full run at base did not finish inside a 40-minute or a 60-minute agent tool timeout. That stalled leaf `config-helper-require` in check.fix for over an hour while its agent tried to collect base evidence.

## Location

- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts:971` (stub install), with its `afterEach` at line 37
- The `test:emdash-conversion` script and the other `bun test` scripts in `package.json`
- Plans and reviews that cite raw `bun test <dir>` commands

## Reproduction

1. At main, run `bun test --timeout=120000 ./.claude/skills/dev-build-emdash/test/`.
2. In the output, `launch-sequence.test.ts:` starts, and soon after the first "unexpected fetch" error appears. In the leaf head log they were at lines 879 and 1142.
3. Run one of the failing files on its own. It does not hit "unexpected fetch". The report on leaf `config-helper-require` says `convert-fit.test.ts`, `write-profile.test.ts` and `emdash-api.test.ts` pass standalone at head.

Minimal probe on Bun 1.4.4: file a.test.ts assigns a throwing `globalThis.fetch`, and file b.test.ts asserts the real fetch.
- `bun test a b` fails.
- `bun test --isolate a b` passes.
- `bunfig.toml` with `[test] isolate = true` still fails.

Frequency: every full-directory run.

## Expected behavior

One test file's global stubs never reach another test file, so a full-directory run reports only real failures and finishes in normal time.

## Urgency

Leaves that touch emdash code cannot get a trustworthy full-suite result. Agents label the red as "known red" or "resource contention" and spend long runs collecting evidence, as on `config-helper-require`. Workaround: run each test file in its own `bun test` process, or pass `--isolate`.

## Suspected cause

Main condition: `bun test` runs all files in one process with shared globals by default. `launch-sequence.test.ts` (around lines 960-976) replaces `globalThis.fetch`, `Bun.spawn` and `Bun.sleep` inside a test and never restores them. Its `afterEach` (line 37) only resets `process.env` and scratch roots. Every later file inherits a fetch that throws "unexpected fetch", and polling helpers catch that error and retry until their deadline.

Contributing conditions:
- 33 test files in the repo assign `globalThis.fetch`, so any one missed restore repeats this.
- 49 of the 53 `bun test` scripts in `package.json` do not pass `--isolate`. `bunfig.toml` cannot set isolation; the probe above shows the key has no effect.
- Plans cite raw `bun test <dir>` commands, so even a fixed script would not travel to them.

View: agent. The reporter confirmed the cause and asked for the systemic fix.

Files read:
- `launch-sequence.test.ts` lines 30-45 and 960-985
- `route-cli.test.ts` and `launch-preflight.test.ts` (both restore fetch in `afterEach`)
- `add-offer.test.ts` and `first-boot.test.ts` (both restore fetch in place)
- `helpers/offer-hub.ts` (`pollOrigin`)
- `package.json`, `bunfig.toml`
- Leaf logs `check-emdash-conversion-1793103583337-2110776.log` and the live base run stderr

Not inspected:
- Whether the remaining head-only failures in the 12-file subset (`write-profile` USAGE, "happy path builds setup and fill seeds", "route-cli launch writes launch.json on stubbed success") have the same cause. They also appear at base.
- The runtime cost of `--isolate` on the full suite.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, for "isolate fetch leak" and "launch-sequence fetch" (limit 10), plus @me reports since 2026-10-25 (limit 40). #421 and #422 are the leaf's own sources and are a different defect.

## Source: operator 2026-10-27 door pane wA:pMT

Ok chart the issue for framework here with slot b consultant on autopilot and manual mode (you fix it, slot b also checks the work). Then when you're done, tell watch-framework tab (watcher) to nudge the config-helper-require into the right direction after the fix.

## Agent findings

- package.json: about 64 scripts run `bun test`; 7 already isolate (hooks:selftest, hooks:parity, test:satellite-content, test:motion-probe, test:playback-probe, test:render-satellite, test:port-parallel); about 35 run a directory or several files without it; about 23 run one file.
- Bun 1.4.4 probe (2026-10-27): a file assigning a throwing `globalThis.fetch` breaks a later file in `bun test a b`; `bun test --isolate a b` passes; `bunfig.toml` `[test] isolate = true` has no effect.
- learnings/LESSONS.md:105 (2026-09-26) already records the shared-process ordering trap and names `--isolate` as the authoritative signal for hooks:selftest.
- `.claude/workflow/scripts/contracts-verify.ts` already reads package.json scripts (`reachableScriptNames`, `collectFrameworkVerifyEvidence`) and runs in `framework:verify:cheap` via `contracts:verify`.
- Plans and reviews citing raw `bun test <dir>` come from akrogon skill guidance (Tamdoma/akrogon), a different destination.
