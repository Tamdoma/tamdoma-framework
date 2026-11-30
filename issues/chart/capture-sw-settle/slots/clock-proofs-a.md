# clock-proofs notes (A), 2026-11-29

- Pick: replace the clock with an event order. The page's load handler busy-loops long (20 s), then calls `fetch('/block-ended')`; the server records it. Assert `captureSite` rejected before the server saw `/block-ended`. A capture that waits for the page task sees the beacon first and goes red. Cost: two test edits; the page never finishes its loop because the context closes.
- Rejected: raise 1800 (blind raise, signpost 2a); measure from block start only (still a clock vs load).
- Evidence: door probe 3203 ms > 1800 (better-than-training, measured 2026-11-29); field flip 2026-11-20.
- Pitfall: context close with a busy renderer must not stall the test; removed by checking teardown time is bounded by Playwright's close, not by the loop (leaf checks no hang).
