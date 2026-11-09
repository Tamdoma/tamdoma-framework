# Brief: scenario-settle-read

## What

`verify-variant-parity.ts` stops reading a scenario's start and end state once after fixed sleeps. After navigation it polls the scenario's observed properties until they match the declared start, replays the record's actions exactly as written, then polls until they match the declared end, all inside one deadline per scenario of 5,000 ms plus the scenario's declared `wait` ms. A state that never matches fails with property, expected, last observed value and elapsed ms. One sentence in the motion-record contract states this read rule for record writers.

## Why

Tamdoma/tamdoma-framework#579: inside `bun run framework:verify`, the `fail-fallback-never-runs` fixture's native scenario read opacity 0 after a fixed 300 ms wait on a busy machine, so the self-test failed and correct leaves bounced out of merge twice (about 30 minutes). The same single read runs in dev-build-astro's post-build gate on real client builds, where a late frame blocks the build the same way.

## Done-criteria

1. A new fixture under `.claude/skills/dev-build-astro/test/variant-parity-fixtures/`, whose dist sets the native end state 1,500 ms after the scroll while its record waits 300 ms, passes in `bun run test:variant-parity`; on the base head the same fixture fails on its native scenario end read, shown in the implementation report.
2. In `bun run test:variant-parity`, `fail-end-state`, `fail-fallback-never-runs` (forced-fallback only), `fail-double-init` and `fail-unresolvable-target` still fail on the fields their `expect.json` names, and the launch-budget, import-safety and CLI failure-output checks still pass.
3. A scenario whose state never matches fails with property, expected value, last observed value and elapsed ms in its check detail and `parity.log` (the `fail-end-state` lines, quoted in the implementation report).
4. `.claude/skills/design-create-components/kit/contracts.md` section `_motion-record.json Schema` states that the checker reads start after load and end after the actions, each as the value the target reaches within the checker's deadline, with actions and wait durations replayed as written.
