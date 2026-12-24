# Intake: claude-56-pins

## Scope

Move every Opus 5.5 and Sonnet 5.5 pin the framework's skills run on to Opus 5.6 and Sonnet 5.6.

## Provenance

- Operator: door message 2026-12-24 (door t4vv)

## Source: operator door message 2026-12-24

Now that Opus 5.6 and Sonnet 5.6 are out, let's replace the old 5.5 versions of both in the framework for skills across the board. Full autopilot mode. Direct route (should be a simple search and replace, but challenge me on that if needed).

## Agent findings

- 764 tracked files outside issues/ and learnings/ name a 5.5 ID. 98 are live skills. Most of the rest are recordings of real 5.5 runs, which stay.
- A blind replace breaks 3 things: recordings would claim a model that never ran; evidence folder names typed as sonnet-5-5-high (capture-landing.ts, capture-website.ts, capture-research.ts, bench.ts and others) carry no claude- prefix and would be missed; record-design-step.ts prices would be carried over wrong (15/75 and 3/15 against the published 4/20 and 2/10).
- Trial in a scratch clone at 651bbe02ac: live pins moved, tests untouched. contracts:verify passes. The session-recording tests stay green, because each checks its recording against the pin it was recorded at. The new reds are tests that hard-code the live pin, plus the variant-count replay, which compares a 5.5 recording with the live constant.
- Main is red (#1091) because this machine's Bun moved to 1.5.0 and the renderer is approved for 1.4.5 only (RENDERER_RUNTIME_UNTESTED, runtimes.json). Under Bun 1.4.5 test:lane-shared and test:lane-satellite-homepage both exit 0 on the same commit.
