# Brief: deploy-core-waits

## What

`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` stops paying costs that prove nothing: the join-prep failure-path test (about 128 s in 7 of 7 logs while its twin takes 0.3 s) is traced to its cause and fixed at the cause; the "capture defaults its settle bound to the current 30 s" test stops paying a real 30 s wait, with the default kept as a named export in `scripts/libraries/unchanged-output.ts` read by `captureRoute` and checked by value, while the existing short-bound test keeps the timeout path. A per-test timeout override is removed only on a test this leaf shortens.

## Why

`test:cf-workers-deploy` grew from about 150 s to about 290 s; one test added 11-13 (`f54bb4c100`) takes about 128 s and one waits a real 30 s. 33 of the file's 45 300000 ms overrides predate the regrowth and protect real-browser tests under load, so they stay.

## Done-criteria

1. The join-prep failure-path test no longer pays the traced cost, and the report names the cause. A product-code cause gets a test that is red before the fix and green after. A test-side change is shown red once against the fault the test guards. If the trace finds work the test needs, the test stays unchanged and the report says so.
2. A check fails when the named default settle bound changes from 30 s, and the short-bound test still fails when the timeout path breaks. The report states that the default is no longer exercised by a real wait.
3. The report lists each changed test with the behavior it still proves.
4. The changed tests' own bun-printed times, run solo in the leaf worktree, are lower after the change than before, both recorded in the implementation report; the solo `bun run test:cf-workers-deploy` time before and after is recorded too.
5. No per-test timeout override is removed except on a test this leaf shortens.
