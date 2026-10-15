# Design: hook-replays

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
Owned:
- `.claude/hooks/tests/phase-advance-replays.test.ts`
- `.claude/hooks/tests/subagent-stop-completion.test.ts`
- `.claude/hooks/tests/capture-failure-mode.test.ts`
- `.claude/hooks/tests/client-voice-spine.test.ts`
- `.claude/hooks/tests/composition-spine.test.ts`
- `.claude/hooks/tests/media-intake-spine.test.ts`
- the `*-proof.test.ts` and `*-replay.test.ts` files in `.claude/hooks/tests/`
- the fixture folders those files read

`prereq-fails.test.ts` belongs to selftest-reruns. `driver-failure-mode.test.ts` belongs to selftest-no-copies.

Interface:
- The handlers are not exported today (B review H5). `.claude/hooks/index.ts:319` exports only `preWriteValidation`, `verifyDeliverables` and `generateExpectedPaths`. The advance-phase decision function is private (`.claude/workflow/scripts/advance-phase.ts:682`). `subagentstop-skill` reads stdin in a private `main` (`:41`) and calls it unconditionally (`:99`).
- Allowed product change, the minimum needed for an in-process call:
  - export the existing advance-phase decision function
  - in `subagentstop-skill.ts`, move the body of `main` (stop resolution and holding at `:54-67`, completion at `:80-92`) into an exported handler that takes the parsed input and returns its outcome. `main` keeps reading stdin and calling `exitAllow` (which exits, `hook-logger.ts:247-248`) and runs only under `if (import.meta.main)`.
  - No behavior change and no other layer. Each entrypoint keeps one spawned run (criterion 2).

Evidence:
- D scope F9: "capture-failure-mode.test.ts:1-8 says the seven drivers share one failure path, so one driver proves it."
  - L3 (`112fef44a`) already moved default mode to one driver. Do not count that again.
- E scope F4 class 2: "Replace with <10 direct unit tests of advance-phase.ts and subagent-stop.ts."
- D cpu F2: spawn startup alone is about 24 CPU-s. The larger cost is real drivers and fixture setup.

Standing rule applied: a fixture that guards a real past regression stays. Delete a replay only after naming the test that catches the same bug.

Excluded:
- whole-tree copies (selftest-no-copies)
- video (video-fixtures)
- tests that re-run other test files (selftest-reruns)
- hook product behavior
