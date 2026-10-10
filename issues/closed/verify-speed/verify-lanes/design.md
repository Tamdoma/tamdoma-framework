# Design: verify-lanes

## Binding decisions, verbatim
From `issues/chart/verify-speed/forks/verify-shape.md`, Taken round 3, operator 2026-10-08: "1a | 2a | 3a | 4a |"
- 3a: `framework:verify:core` itself becomes `bun run --parallel --no-exit-on-error` over five lanes: render-satellite, variant-review, cf-workers-deploy, audit-satellite-network one each, and "rest" = today's core list minus those 4, `--sequential --no-exit-on-error`, same order (emdash-kit install → unit → e2e kept). Alias test asserts the lanes' union equals the core set, each script once. Done: one recorded full `framework:verify` with per-script times and host load, plus an overlap check of shared write paths. A suite failing only beside another is fixed in that suite.
Taken round 4, operator 2026-10-08: "1b | 2a | 3 - fix it now immediately | 4a"
- 2a: the lanes leaf records wall time, lane times, per-script times, host load, revision, Bun version and exit status beside the 31 min serial baseline; no pass/fail ceiling; a run near the baseline is reported as speed not met.
- 4a: nothing new printed; the lanes leaf stores its raw log and a sorted ranking; a leaf that raises a heavy suite's time pastes the sorted `Done in` lines into its plan under the 4a review rule.
Carries: verify-gate gate-composition 2c (full verify every merge) and 3b (package.json aliases, no executable inventory); reporting-main-run 1a reason (every failure shown, non-zero exit), only its `--sequential` mechanism reopened; bun-spawnsync-stall Taken 1a 2a (`hooks:selftest` not changed here); LESSONS.md `--isolate` authoritative.
Excluded here: 2a batching (manifest-deterministic), 4a pile rules (verify-pile-rules), round 4 1b inner concurrency (hot-suite-concurrency), round 4 3 (akrogon).

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation: criteria 1-3 are proven by `.claude/hooks/tests/verify-aliases.test.ts` under `hooks:selftest`, a blocking check, with a fail-first break (drop a script from rest, or add one to two lanes, and see red). Criterion 4 is the one live whole run; it is evidence, not a gate, and is not retried for a better number. No vanity timing test.

## Leaf architecture
- Owned: `package.json` scripts `framework:verify:core` and new `framework:verify:rest`; `.claude/hooks/tests/verify-aliases.test.ts` (add the once-per-lane and heavy-suites-direct assertions; the existing base-closure test at lines 99-110 stays and already proves nothing is dropped); the report's run record and overlap list.
- Literal shape: `"framework:verify:core": "bun run --parallel --no-exit-on-error test:render-satellite test:variant-review test:cf-workers-deploy test:audit-satellite-network framework:verify:rest"`; `framework:verify:rest` = `bun run --sequential --no-exit-on-error` + today's core names minus the four, same order.
- Consumers that must keep working: `contracts-verify.ts:845` `reachableScriptNames` (follows `bun run` tokens, skips flags) and `run-test-changed.ts:34-42` `isCompositionAlias` (accepts `--parallel`).
- Probe P1 (A, 2026-10-08, Bun 1.4.2) in the fork: nested `--parallel` over `--sequential` lanes ran concurrently, kept running after failures, labelled every line, exited with the first failure's code.
- Known hazards from the map: `test-audit-satellite-network` fixed `.temp` root is used by one script only; variant-review cases have unique `outDir`; mojibake scanner reads markdown only and skips `node_modules`.
- Parallel sibling: verify-pile-rules removes four names from the core list and changes the base-closure test to test-file coverage. Whichever lands second rebases on the other and keeps its change: the four names stay out of rest, and the lane assertions run beside the coverage assertion (B).
- Exclusions: no lane count derived from CPUs, no runner script, no timing gate, no change to `framework:verify:fast` or `hooks:selftest`.
