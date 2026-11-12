# Delivery-lag proof for the capture settle repair (F9/F10)

## What was delayed and how

The delay was injected as a temporary source edit — not a preload — wrapping
the four `page.on` listener registrations in `unchanged-output.ts`
`captureRoute` with `setTimeout(() => handler(req), 300)`. Every other line
of the capture path (route interception `handle`/`invoke`, `digests`,
`pending`, the settle loop, the test assertions) is byte-identical to the
respective checked-out source. Within the delayed stream, listener order is
preserved; only delivery to the in-process accounting is shifted 300 ms,
which exceeds the 100 ms `settleQuietWindowMs` real-time boundary exactly
the way the observed merge failures exceeded it under whole-suite load.

This simulates the observed merge trace property — `captureSite` returned
while a page-started request's `requestWillBeSent`/`requestfinished` events
were still undelivered — at a chosen magnitude, not by replaying the merge's
actual (unbounded, environmental) schedule. The merge reds
(`check-verify-1794409407651-1316306.log`,
`check-verify-1794410304536-2737134.log`) are the observed evidence; the lag
runs are a deterministic reproduction of that relative ordering.

## Red run — pre-repair source

Source state: `git checkout 265e8c6370 -- .claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`
(rejected head `265e8c6370c1bb3538c32c9d3f0f73e8b3c2b36e`, base
`5450d748cfe3`), then this patch to the listener block:

```diff
-  page.on("request", onRequest);
-  page.on("requestfinished", onFinished);
-  page.on("requestfailed", onFailed);
+  page.on("request", (r) => setTimeout(() => onRequest(r), 300)); // BREAK: delayed delivery
+  page.on("requestfinished", (r) => setTimeout(() => onFinished(r), 300));
+  page.on("requestfailed", (r) => setTimeout(() => onFailed(r), 300));
```

Test file unchanged (the checked-out test file is the repair head's, which
contains both the pre-existing rejected test and the new boundary test; the
boundary test's expectations are contract assertions, not mocks).

Exact commands (each run through `akrogon run-check`; the trailing `cp`
restores the repaired source after the run):

- `check-merge-capture-lag-red-1794411888773-1366856.log` —
  `akrogon run-check --name merge-capture-lag-red -- bash -c "./node_modules/.bin/bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'inside its own load handler'; code=$?; <restore>; exit $code"` — red: expected sha256, received undefined.
- `check-merge-capture-lag-red2-1794412126487-1635630.log` —
  same shape with `-t 'inside its own load handler' -t 'previous document loads during goto'`; the rejected test runs and fails with the identical merge-red signature: `Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53" Received: undefined`, `+295ms captureSite returned`.

## Green runs — repaired source (`74d321a1248d73f79a9601e29cc5088fc8c198d9`)

Source state: repaired `unchanged-output.ts` (init-script counters +
`__captureLoadDone`), with the same 300 ms delay applied to the repaired
listener block (four listeners including `onScriptRequest`):

```diff
-  page.on("request", onRequest);
-  page.on("request", onScriptRequest);
-  page.on("requestfinished", onFinished);
-  page.on("requestfailed", onFailed);
+  page.on("request", (r) => setTimeout(() => onRequest(r), 300)); // BREAK
+  page.on("request", (r) => setTimeout(() => onScriptRequest(r), 300));
+  page.on("requestfinished", (r) => setTimeout(() => onFinished(r), 300));
+  page.on("requestfailed", (r) => setTimeout(() => onFailed(r), 300));
```

- `check-merge-capture-lag-green2-1794412464429-1984305.log` — same test
  invocation as lag-red2; the rejected `previous document loads during goto`
  test passes (1493 ms — the delayed events arrive, pending registers, the
  record lands, settle completes past the delay).
- `check-merge-capture-lag-boundary-1794412490747-2010785.log` — same delay,
  `-t 'inside its own load handler'`; passes (1322 ms).

## Earlier iteration (superseded but same mechanism)

- `check-merge-capture-lag-hold3-1794412094253-1602115.log` — the same delay
  patch under an intermediate counter-only version of the fix (no
  `__captureLoadDone`); the boundary test passed because that fixture's
  fetch runs inside the parent document's dispatch. The rejected goto test
  still failed under the same delay at that stage
  (`check-merge-capture-lag-green-1794412134550-1643726.log`), which is what
  identified the load-dispatch completion gap that `__captureLoadDone`
  covers in the final repair.

## Equivalence and limits

- The red and green runs differ only in `unchanged-output.ts` source
  (pre-repair vs repaired); identical test file, identical delay patch
  modulo the extra repaired listener, identical runner and browser.
- The 300 ms patch does not weaken assertions: the recorded-response lookup
  and sha256 comparisons are the unmodified test body.
- Residual known hole stated in-source: a previous document's delayed
  script-request event can inflate `seenScriptRequests` by one after a
  commit; the prune decrement and clamp bound it to a narrow masking window.
