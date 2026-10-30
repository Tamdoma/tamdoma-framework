# B rebuttal

Verdicts, chart split, #434 disposition, copy-policy forks: none.

1. **Capture proof drops the representative full-verify run.** Keep the controlled regression and named case, but also verify under the conditions that produced the retained failures. Both named tests already passed in isolation at this HEAD. Another isolated pass cannot establish that the repair resolved recurrence. Evidence: **better-than-training**, inspected 2026-10-30, map-B E3/E4: post-repair red/green pairs `35769d81`, `74191bf1`, `07b2d190`; local narrow run **2 pass, 0 fail**.

2. **The capture destination omits chained requests.** My destination included load-triggered **and chained** requests. Narrowing the confirmed post-repair failure to the current-document case is correct, but the repair must retain delayed-response-chain capture. “Its load-started requests” could permit settlement after the first response while omitting the request that response starts. Evidence: **better-than-training**, inspected 2026-10-30, `unchanged-output.ts:captureRoute` request accounting and `deploy-core.test.ts` “capture waits for a fetch chained off a delayed response at both widths.” That existing case asserts both `/a` and `/b` digests at both widths.
