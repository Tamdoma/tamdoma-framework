# Design: verify-false-reds

## Binding decisions, verbatim

From issues/chart/verify-signal/forks/signposts.md `## Taken`, session direction:

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.

The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Excluded: issues/chart/verify-signal/forks/verify-load.md `## Taken` belongs to verify-half-cores.

Standing design: /home/ivan/.akrogon/releases/fdd4bc4dddcc77491e8312a003b1ee9ecae6b791/skills/chart-issues/assets/standing-design.md. Here: each criterion is a fixed bug, shown red on the base and green after as a recorded run. No new kept test. The stillness test keeps its property and loses its race.

## Leaf architecture

- Owned: `runPlainBunTest` in `.claude/hooks/tests/harness/test-run-isolation-helpers.ts`; the case "full-window stillness catches off-target writes" in `.claude/hooks/tests/stop-excluded-worker.test.ts`; `the default evidence root in the seven capture drivers under `.claude/hooks/tests/fixtures/client-voice-spine/scripts/`, with its one home in their `capture-shared.ts` (B); the sentences that state that default in the drivers' own comments, `recordings/README.md` and `website/README.md`.
- `runPlainBunTest` spreads `process.env`; the child gets that environment without `CLAUDECODE`. The helper owns the assumption because its callers parse Bun's output.
- Stillness: the write must land inside the window however late the stop command starts. The writer keeps writing until the test kills it, after `runStop` returns; `runStop` already takes `bunArgs`, so a preload makes the late start (C). The test must not gain a longer sleep or a wider window as its answer. `confirmStill` in `.claude/workflow/scripts/stop-excluded-worker.ts` is product code and does not change.
- Capture: without `--evidence-root`, the evidence root is `AKROGON_EVIDENCE` when akrogon sets it, created by the capture, and a temp folder otherwise. akrogon sets the variable and leaves the folder to the command (its docs/reference/checks.md). A root taken from `AKROGON_EVIDENCE` counts as caller-named, so in `capture-website.ts` `cleanup` never demands its absence (C). All seven drivers hold the same line, so one helper in `capture-shared.ts` replaces them.
- Criterion 3's free failure: a stub `claude` first on PATH that exits 1 is one way. The case must get as far as `failureDir`.
- Not here: #1037 and #1038 (chart consumer-install), including the folder-name-with-spaces failures. #1036 and #1040 are closed with no change.
