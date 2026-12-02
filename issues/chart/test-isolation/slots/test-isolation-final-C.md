# test-isolation final-shape check: slot C

Date: 2026-12-02. Bun 1.4.5. Probes ran in the session scratch folder outside the checkout, with synthetic files and no window. No framework test was run.

Three defects, all in how the leaf must be written. No pick is wrong. Q2, Q4 and `## Lessons` have no defect.

## F1 · Q1: `--no-orphans` changes what an ad-hoc run does at a normal exit

Line: "re-run the same argv with `--isolate --no-orphans` inserted after `test`".

Evidence (probe): a test starts a detached child (`detached: true`, `unref()`) that writes a marker after 3 s. Under the re-exec the marker never appears, so the child was killed when the run ended. Under a typed `bun test --isolate` on the same file the marker appears. `bun test --help` says the same: "`--no-orphans` Exit when the parent process dies, and on exit kill every descendant."

Effect: the same test file can behave differently in an ad-hoc run (re-exec, descendants killed at exit) and in its `package.json` script (typed `--isolate`, descendants kept). That is the order-independence goal broken in a new way, by run form.

Exposure, not verified further: `detached: true` appears in code that bun tests run, in `.claude/hooks/tests/run-with-root-state-guard.test.ts`, `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` and `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`. A child stopped inside its own test is not affected. A child meant to outlive the run is.

What the leaf needs: one observation that each of those three passes under a re-exec'd ad-hoc run, or a recorded statement that none leaves a child alive on purpose.

## F2 · Q1: `indexOf('test')` also matches a script argument in plain `--preload` mode

Line: "Keep it small: `indexOf('test')`, no flag parser".

Evidence (probe): `bun --preload ./pre.ts s.ts test` matched, re-ran, and the script received `["test", "--isolate", "--no-orphans"]`. The script ran twice-removed with two arguments it was never given.

Exposure today: none. The three plain-preload callers pass `-e <code>` or the posttool script path and no literal `test` argument (`temp-project-root.test.ts` "a plain bun --preload process", `verification-gates.test.ts`, `gate-input-sources.test.ts` `GATE_SANDBOX`). `bun --preload ./pre.ts -e ...` did not match in the probe.

What the leaf needs: nothing more than knowing this. The final text is safe for the live callers. It would break a later plain-preload caller whose script takes a `test` argument.

## F3 · Q3 item 1: `worker-response.test.ts` hooks are held to an explicit timeout by another test

Line: "Plain `try/finally` or `try/catch` with the existing shapes."

Evidence (file): `.claude/skills/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts` reads `worker-response.test.ts` and `cache-response.test.ts` and fails when any `afterAll(` lacks an explicit timeout ("afterAll without an explicit timeout").

Effect: a fix for `bootWithStaticBuild` that adds a new bare `afterAll` turns that test red. Disposing the three roots inside the existing `afterAll` (it carries `60_000`) is safe.

## Checked, no defect

- Re-exec placement before `mkdtempSync` with the static `bun:test` import kept: works (probe, parent exits before any hook is registered).
- `BUN_OPTIONS=--isolate` together with the re-exec, which gives the child the flag twice: 1 pass, exit 0 (probe). The follow-up can land before the block is deleted.
- `bun run test` with a `test` script that calls `bun test`: works (probe).
- Q2 cover list: 7 cases in 6 files adds up. The four extra files start children through `node:child_process`, and `repo-paths.test.ts` imports `spawnSync` from `child_process`, so the preload value reaches them.
- Q3 `upload-review-rejection.test.ts`: its top-level `try` disposes the root in the `catch`, so leaving it off the list is right.
- Q3 hook-drain reason: `fixture-dispose.test.ts` header and `cache-response.test.ts` ("took 163 s") say what the final quotes.
