# Final-shape check B: fresh-domain-retry, fork retry-shape

Paths are under `.claude/skills/dev-cf-pages-deploy/`.

## Item 1, [new, B D2] body cancel in `checkLiveness`

No issue.

## Item 2, [new, C] stop when a permanent failure is recorded

One issue. The stop point has two right readings.

- I1. "Rounds stop when ... a permanent failure is recorded" does not say whether the round in progress finishes.
  - Evidence: today `checkUrlSmoke` `worker` (`subroutines/validation/url-smoke/index.ts`) never stops early. Every URL is requested and every failure lands in one `URL_SMOKE_FAILED` halt. Eight workers run at once, so a stop inside a round depends on which requests finished first.
  - Consequence of the mid-round reading: the failure list varies between runs and misses other permanent failures. The operator fixes one 404, reruns, and meets the next.
  - Fix: state that the stop is checked between rounds. Round 1 always requests every URL. A permanent failure means no further round runs.
- I2. Follows from the same stop. The transient entries promoted at that point were given no retry, so the halt text lists URLs "answered 500" that would likely have cleared.
  - Evidence: item 2, "remaining retry entries are then promoted to failures with their last status or error".
  - Consequence: on a first deploy inside the fresh-domain window, one real 404 produces a halt that also names many 500s. The status in each line still tells them apart, so this is acceptable if the doc sentence in item 4 says that an early stop reports unretried 5xx replies.

## Outside the marked corrections, one line

The round budget counts rounds, not time. A host that hangs every request for good costs `liveness_check_timeout_seconds` per address per URL in each of 60 rounds, which is hours for one site (`checkUrlSmoke` `request`, 30 s timeout, concurrency 8). Liveness passing just before makes this unlikely. I flag it and do not ask for a change.
