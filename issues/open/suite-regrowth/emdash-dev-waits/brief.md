# Brief: emdash-dev-waits

## What

The EmDash local-dev deadline test in `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` drops the 46 s sleep after its process scan and the port probe that follows it; absence stays proven by the existing scan of the project dir. Other fixed waits in that file shrink to injected short bounds only where the test proves the logic around the bound. The test that crosses Astro's real 30 s background cap keeps its real wait. Expected saving is about 41 to 46 s of `test:emdash-kit`.

## Why

`test:emdash-kit` grew from about 150 s to about 310 s, mostly from two deadline tests added 11-19 (about 160 s together), and it sits in rest-a, the second-slowest core lane (about 475 s). One of them sleeps 46 s after its check already passed. The rest of their time, and of `local-dev.test.ts` and `local-dev-replace.test.ts`, is one fixture install per test plus real `astro dev` starts, with no fixed wait to cut.

## Done-criteria

1. Each test whose wait or assertion boundary changes still fails against the fault it guards: the implementation shows each one red once against that fault, and the report lists each changed test with the behavior it still proves.
2. The test that proves the start survives Astro's 30 s background cap still waits past the real cap.
3. Each shortened default bound keeps a check that fails when the real default value changes.
4. The changed tests' own bun-printed times, run solo in the leaf worktree, are lower after the change than before, both recorded in the implementation report; the solo `bun run test:emdash-kit` time before and after is recorded too.
