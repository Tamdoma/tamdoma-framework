# Review A: pagespeed-lab-pool

Base: `15ff5c808d` (origin/main at implement end). Reviewed head: `ffe3386c9975c80f3c6e73ea0e5b1bf0b33f39c7` (`ffe3386c99` product commit over `13fbf18abb` test commit).

## Verification evidence read

- `implementation/report.md` — base/head, refresh record, byte-for-byte evidence.
- `check-pi-proof-fullfile: 0` (52/52), `check-pi-proof-c1c2: 0`, `check-pi-proof-c3: 0`, `check-pi-proof-c4quota: 0`, `check-pi-proof-c4uniform: 0`, `check-pi-proof-c4labhold: 0`, `check-pi-proof-c4fieldhold: 0`, all on the committed head — each matches the command plan.md names for its criterion.
- `verify leaf ffe3386c9975c80f3c6e73ea0e5b1bf0b33f39c7: green` — receipt present, setup 0, cheap 0.
- Planning-pass red evidence in `check-ps-red-*` logs: natural reds on base and violation-edit reds per condition, consistent with plan.md's table.

## Byte-for-byte check (locked decision)

Verified independently: post-image blob ids `5260100053c02dd818e66af6e343cade80b04ccf` (collect.ts) and `209e669c2c926d0e6cb1a61ed6242db76daf0291` (README.md) equal the patch's index post-images exactly. The test file is the patch's hunks plus the criteria-required cases, which the design's 2026-12-01 correction to Q2 explicitly sanctions. No deviation found.

## Diff review against criteria

1. Pooling: `runPool` workers pull items synchronously in order; `Array.from({length: Math.min(size, items.length)})` caps in-flight items at 6. Per-URL serialization holds because the strategy loop is sequential inside one item. `failed` stops only new pulls — in-flight chains complete — matching the criterion's in-flight semantics.
2. `settleAllOrThrow` drains both passes before rethrowing; the final persist runs after the settle, so no write can happen after collect returns. `persist` is fully synchronous over the shared in-memory object (writeFileSync + renameSync on one tmp path), so concurrent passes cannot interleave a write or drop each other's fields — the design's open question is correctly answered in plan.md and the answer matches the code.
3. Quota: `quotaHit` gates strategy starts mid-round; the round completes; `stopForQuota` runs after the pool drains, marking eligible slots `quota_exhausted` exactly as the serial version did. Reporting path unchanged.
4. Test cases map to the criteria as planned; none mocks the unit under test (the boundary is the real `collect` with a stubbed runtime, as the brief requires); new cases were shown red (natural and violation-edit) per the kept logs; the two edited existing cases match the brief's two named behavior changes with the brief as cited source.
5. Docs: `integrations/pagespeed/README.md` updated and accurate (six at a time, in-turn strategies, 429 behavior, one-collect-per-folder advice — advice only, not the excluded P8 locking). No other documented behavior changed; no AREA.md exists under integrations; `integrations/docs/*` and the one skill mention (doctor/setup only) are unaffected by this diff.

No model-choice content anywhere in the leaf; all criteria are mechanical. No paid or live operations. No grant use.

## Findings

### Nits

- N1: `installTrackedRuntime` in `integrations/tests/pagespeed.test.ts` double-counts an event when a handler returns an `Error` instance rather than throwing: `finish()` runs after `await handler` and again in the `catch` following `throw result`, pushing a duplicate event. Deferred because no current or planned test uses the Error-return path through the tracked runtime (existing usage returns Responses or throws), so no assertion is wrong today and the duplication only affects the auxiliary event log. Promotes to a Fix if a test routed through `installTrackedRuntime` ever returns an `Error` instance and an event-count or ordering assertion misjudges because of it.

## Verdict

`nits`
