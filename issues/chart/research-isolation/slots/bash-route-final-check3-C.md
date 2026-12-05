# Final-shape check: bash-route round 3, slot C

One defect in `bash-route-final-shape-3.md` (`[r3]` lines and done-criteria):

1. **Item 3 (`resolveRepoPathArg` refuses outside paths for every caller) — misses two live workflow drivers that pass outside-consumer paths to `build-providers.ts` and `build-pools.ts`.**
   - Evidence:
     - `.claude/workflow/scripts/run-satellite-live-replay.ts` (`buildResearchOutputs`, `buildOwnershipWhenAbsent`) spawns `build-providers.ts` and `build-pools.ts` against `consumer.root` while passing `--observations`, `--about-titles`, and `--ownership` pointing into `ROOT` (the framework checkout, outside `consumer.root`).
     - `.claude/workflow/scripts/run-satellite-cadence-capture.ts` (`runScript(ctx, BUILD_POOLS_SCRIPT, ['--about-titles', PILOT_ABOUT_TITLES, ...])`) spawns `build-pools.ts` against `ctx.consumer.root` while passing `PILOT_ABOUT_TITLES` inside `ROOT` (outside `ctx.consumer.root`).
   - Fix: include both workflow drivers in Item 3's caller updates — stage those read-only fixture files under `consumer.root/.temp/` before calling the scripts (matching what `run-satellite-live-replay.ts` `buildResearchOutputs` already does for `rankingScratch`).
