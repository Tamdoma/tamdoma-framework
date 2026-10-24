# Review freshness and verdict

## Question

Q1. How should a review's freshness and its pass/fail verdict relate, so a failed review whose recorded hashes no longer match the files on disk is reported stale? Options seen so far: (a) freshness becomes hash-only (`fresh | missing | stale`), the `failed` member leaves `ReviewFreshness`, and every caller reads `result` for the verdict; (b) keep the four-member union and move the hash comparison before the `fail` return, so `failed` means "failed and current"; (c) return both axes as one record (`{ freshness, verdict }`) from `reviewFreshness` and `reviewFreshnessSync`.

Q2. In `verifyRenderedReview`, what happens to a peer (a site not open in the last update cycle) whose review is current but `fail`? Today it halts `PEER_REVIEW_STALE` with detail `peer review failed`. Options seen so far: (a) halt under a new code `PEER_REVIEW_FAILED`; (b) keep halting `PEER_REVIEW_STALE` with the detail naming the failed verdict; (c) let it pass the freshness step and reach `mergeReviewFindings`, which iterates every site including peers.

Q3. When `check-satellite-live-replay.ts` `checkReview` meets a failed `review_results` entry whose hashes match, which failure name does it print? Options: (a) a new name `review-failed`, with its fixture; (b) reuse `review-hash-mismatch`.

### Carries

- Destination (INTAKE.md Scope): rendered-review-verify halts SITE_REVIEW_STALE or PEER_REVIEW_STALE whenever a review's recorded hashes no longer match, whether the review passed or failed, and a failed review never becomes approvable.
- rendered-review-verify phase doc step 3: affected sites halt `SITE_REVIEW_MISSING`/`SITE_REVIEW_STALE`, unchanged out-of-cycle sites halt `PEER_REVIEW_STALE`; failed-but-current affected reviews continue to the merge (`.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`).
- Opening map: #349 holds at main bdf91be0b (A,B,C); reorder vs separate axes; failed never approvable (B,C). [map-merged](../../handback-offer-withdrawn/slots/map-merged.md)

## Findings

Inspected at main ff9c9a8ea, 2026-10-21 (A).

- better-than-training: `satellite-review-records.ts` `reviewFreshness` and `reviewFreshnessSync` return `failed` when `result.result === "fail"` before `freshnessFromHashes` and the compared-peer manifest checks run.
- better-than-training: callers. `verify-rendered-review.ts` `verifyRenderedReview`: peers halt `PEER_REVIEW_STALE` on any non-`fresh`; affected halt only on `missing`/`stale`, else `requireMenuOpenEvidence` then merge. `resolve-gate.ts` `assertReviewedBuilds`: throws `SATELLITE_APPROVAL_REVIEW_FAILING` on `result !== 'pass'` before calling `reviewFreshness`, then requires `fresh`; it checks every config site. `gather-network-state.ts` reports `result` and `freshness` as separate fields; `state-types.ts` repeats the four-member union and `render-per-site-card.ts` prints it. `check-satellite-live-replay.ts` `checkReview` fails `review-hash-mismatch` on non-`fresh`; the same file requires the review gate accepted with zero repair units.
- better-than-training: `mergeReviewFindings` iterates every site id, peers included, and acts only on `result === "fail"`.
- better-than-training: `update-cycle.ts` `affectedSites`: sites open in the last cycle, or every site when no cycle exists; peers are therefore sites deployed or closed in an earlier cycle.
- better-than-training: `check-satellite-live-replay.ts` keeps one fixture per failure name under `.claude/workflow/scripts/fixtures/satellite-live-replay/` (`review-hash-mismatch.json` expects `review-hash-mismatch`).

Blind notes [B](../slots/freshness-verdict-B.md), [C](../slots/freshness-verdict-C.md); merged [notes](../slots/freshness-verdict-merged.md); rebuttals [B](../slots/freshness-verdict-rebuttal-B.md), [C](../slots/freshness-verdict-rebuttal-C.md). B and C agree on Q1a and Q2b. Q3 split: B reuse, C new name. B ran the records and verifier unit tests: 33 pass at baseline.

## Taken

A's pick under autopilot, 2026-10-21, not operator words.

- Q1a: `ReviewFreshness` becomes `"fresh" | "missing" | "stale"`. `reviewFreshness` and `reviewFreshnessSync` drop the early `fail` return and always compare own build-record, dist and capture hashes, then every compared-peer capture manifest. Callers read the verdict from `result.result`. Reason: one value carried two facts, which caused #349; every caller already holds the verdict, and `assertReviewedBuilds` already rejects non-pass before freshness. Rejected 1b (keeps `fresh` meaning passed-and-current, and a partial reorder hides peer drift) and 1c (echoes the input). The status-report union in `state-types.ts` and the freshness enum in `data/network-state.schema.json` lose `failed` too.
- Q2b: in `verifyRenderedReview`, a peer checks freshness first (non-`fresh` halts `PEER_REVIEW_STALE` with the freshness word), then a current `fail` peer halts `PEER_REVIEW_STALE` with detail `peer review failed`, never reaching menu-open checks, pair coverage or `mergeReviewFindings`. Reason: the phase doc step 3 lock and closed design D12 make `PEER_REVIEW_STALE` mean "peer review not usable". Rejected 2a (changes the locked halt list) and 2c (repairs for a site outside the open cycle).
- Q3a: `checkReview` rejects a non-`pass` `review_results` entry under the new failure name `review-failed`, checked after the hash checks, with one fixture. Reason: the report's harm was a diagnosis naming the wrong cause; a hash-mismatch name for matching hashes repeats it, and the fixture pins the check. Rejected 3b. Standing dissent B: keep `review-hash-mismatch` to leave replay's output contract unchanged.
