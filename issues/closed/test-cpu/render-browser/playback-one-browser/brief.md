# Brief: playback-one-browser

## What
The playback probe cases share one browser and one static server per file instead of launching a browser per case.

`playback-probe.test.ts:40,119,220,234` launch a fresh Chrome per case and `:147` launches another. The missing-binary run at `playback-launch-failure.test.ts:30` runs every case although one proves the failure (E load table, row 153).

## Why
`test:playback-probe` takes 46 s wall and 18.9 CPU-s on an idle host for four fixture probes.

## Done-criteria
1. Each playback case gets its own fresh browser context, so no page state crosses cases.
2. The re-entry callback regression case (`playback-probe.test.ts:76-97`) still turns red on its original bug, shown by reintroducing it, reverted after.
3. A missing or wrong browser binary still fails with the launch-failure error, proven by one probe launch, with no rerun of the other cases.
4. `playback-probe.test.ts` launches one browser per run instead of one per case, shown by the launch count in the report. Its remaining wall time is bounded media waits inside `runPlaybackProbe` and has no cap (measured 40.1 s of 44.1 s at implement, 2026-10-14).
