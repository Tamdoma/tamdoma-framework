# Design: selftest-no-copies

## Binding decisions, verbatim

### CPU, not caps (operator, 2026-10-14)
"No caps at all" / "I dont want any slowdowns." / "The solution is to never allow the tests to take up so much CPU, thats crazy."
Reason: the host has no CPU cap (akrogon.slice CPUQuota infinity) and three concurrent verifies drove load past 60, turning timing-sensitive tests red. The fix is less work per test run.
Foreclosed: a verify lock, a run permit, CPU quotas, longer timeouts, fewer parallel lanes.

### Old tests are suspect (operator, 2026-10-14)
"Keep in mind, these tests were done a long time ago with older LLMs, I'm sure their architecture is bad, ninefficient and not very useful." / "I agree with all these, but we need to go even deeper"
Reason: much of the CPU is tests re-running other tests, copying whole trees, rebuilding the same fixture, or driving a browser where a file read proves the same thing.
Rule that follows: delete before rewriting, rewrite before adding. Keep every assertion that catches a real regression nothing else catches.

### No blueprint test level, no selector (D9, operator "Ok, lets go with all your recommendations", 2026-10-14)
Consultants B, D and E all measured that blueprints do not partition the code (the three website blueprints share one 22-23 skill set, 41-44% of source is shared, 62-66% of recent commits touch shared code, 237 cross-skill import lines with cycles). A selector was tried and removed (946 s median against 500 s for the full run).
Foreclosed: a blueprint-level suite, a changed-path test selector, a periodic main run.

### Leaf runs cheap, merge runs the full verify once (D10, same approval)
Framework issues/config.yaml: `checks: {cheap: bun run framework:verify:cheap}`, `merge_checks: {verify: bun run framework:verify}`, `merge_covers: [cheap]`. A leaf proves its own criteria with its own lanes through `akrogon run-check`. Merge runs the full verify once on the final tree.

### Cuts approved (D11, same approval)
C1 render-satellite, C2 hooks selftest, C3 fixture installs, C4 compiled-schema reuse, C5 deploy gate-wiring captures; A1 tests that re-run other tests, A2 review-round proof and replay harnesses, A3 browser matrices, A4 tests of the test runner, A5 prose-wording tests. A6 (deleting skills no blueprint uses) is a separate operator decision and is excluded from every leaf.

### Evidence
Baseline numbers in each brief come from one sequential per-lane run on framework main 65c6a36e0, idle host, 2026-10-14 (bash `time`, CPU-s = user + sys). Shell time misses detached children (workerd, reaped browsers), so lanes with detached children use wall time. Per-file hooks times come from the junit report of the hooks:selftest command (`bun test --timeout=30000 --isolate --parallel=8 --reporter=junit --reporter-outfile=<path> ./.claude/hooks/tests`), summed per file. A "selftest timings run" in a brief means that command.

## Standing design

Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. How it applies here:
- The product is the test code and the cost of running it. A test change is proven by the behavior it still catches, not by its existence.
- Delete before rewriting. For each deletion, name the remaining test that still catches the same bug. If nothing catches it, say why the coverage was worthless. Judge the deletions as one batch.
- A rewritten test shows one deliberate break turning it red, reverted after. A product fix (for example a skipped encode or a cached validator) shows its test failing before and passing after.
- Keep real boundaries: real browser, real process, real ffmpeg or real build. Use each one once, where it is the only place the failure shows. Do not mock what the deleted test exercised for real.
- No new machinery. Do not add a runner, pool, cache service, lock or selector. Use the existing helpers and plain module-level reuse.
- Prove cost with a before and after run of the same command at whatever load the host has, recorded in the report with the command, the 1-minute load and the numbers. A complete green run under its cap passes. A run over its cap is rerun once and the better complete run is judged; still over is red, with both runs recorded. Shell `time` misses detached children, so lanes that spawn workerd or reaped browsers are judged by wall time.
- Leaf checks run `cheap`. A leaf changing hooks tests also runs `hooks:selftest` through `akrogon run-check`. The merge runs the full verify once.

## Leaf architecture
Owned: `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts`, `driver-failure-mode.test.ts`, `recorder-proof-isolation.test.ts`, `batch-size-fit.test.ts`, `slot-render-fit.test.ts`, and any other hooks test that does a whole-tree `.claude` copy.

`driver-failure-mode.test.ts` and `recorder-proof-isolation.test.ts` belong wholly to this leaf, so each file has one owner. This leaf also cuts their other costs: one real driver per failure mode in driver-failure-mode (D scope F9), and no child test reruns in recorder-proof-isolation (the selftest-reruns rule).

Interface: a fixture builds a temp root holding either:
- the minimal file closure its subject reads, or
- symlinks to read-only checkout paths, with real copies only for the files the test writes.

`linkOrSandboxClaude`-style helpers already exist in the hooks tests (E load R3). Reuse them, don't add a new one.

Evidence:
- B cpu F2b: "Keep real paging, oversize refusals, child failure propagation, cleanup and evidence retention. Do not test those through an entire framework clone."
- E load R3: about 110-140 CPU-s per verify, mostly sys.

Excluded:
- hook product code.
- `video-intake-optimizer` (video-fixtures owns it).
- Tests that re-run other tests (selftest-reruns owns them).
- Replay harnesses (hook-replays owns them).
