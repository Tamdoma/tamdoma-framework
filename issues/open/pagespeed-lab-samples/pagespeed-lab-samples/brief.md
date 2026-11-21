# Brief: pagespeed-lab-samples

## What

`labPass` in `integrations/pagespeed/commands/collect.ts` takes up to 5 lab samples per URL and strategy, in rounds across all slots. Every attempt is kept in a new sidecar `pagespeed-samples.json` in the run folder with its `fetchTime`, metrics and status, plus each slot's per-metric low and high. `pagespeed.json` keeps today's shape and holds the representative sample: counted samples sorted by LCP ascending, index floor((n-1)/2), with every metric and the LCP diagnosis from that one run. Observable: a page's reported lab value is the median-LCP run of up to 5 samples, with the count and spread recorded in the sidecar, and the ranked file and findings keep their shape. No comparing consumer reads the spread; #789's comparison outcome stays open (B F8).

## Why

One PSI draw per slot gave the same unchanged page 3.4 s on one run and 6.4 s on the next, flipping its band and its triage severity (#789). Google's Lighthouse variability guide: the median of 5 runs is about twice as stable as one. #789 is a partial match and is not in `sources`.

## Done-criteria

1. A fresh collect over N URLs makes sample k of every slot before sample k+1 of any slot, stops each slot at 5 counted samples, and writes each slot of `pagespeed.json` from the sample at index floor((n-1)/2) by ascending LCP, all metrics and `lcp_diagnosis` from that sample; `pagespeed-samples.json` holds every attempt and each slot's per-metric low and high.
2. A response whose `fetchTime` equals an earlier counted sample of the same slot is not counted; a response with no `fetchTime` counts and is never a duplicate; a slot spends at most 2 extra calls on duplicates, then closes with the samples it has, its count in the sidecar (D G9).
3. An attempt is one `runPsiSlot` result written to the sidecar; HTTP retries inside it are not attempts, and `quota_exhausted` and `api_error` results are not attempts and keep today's handling (`RETRIED_STATUSES`, `checkIdenticalFailure`) (B F7). A slot closes after 5 attempts plus the duplicate extras; it is measured when at least one sample counted and is `page_error` when every attempt was `page_error`.
4. After a quota stop, a slot holding counted samples is written to `pagespeed.json` as measured from them and stays open in the sidecar, so lab bands survive the stop (D G9); a rerun takes only the open slots' remaining attempts and repeats no attempt recorded in the sidecar, including a slot stopped at its last allowed attempt (B F7, F9).
5. The sidecar is the source of truth: it is written first by temp file and rename, then `pagespeed.json`; a run stopped between the two rebuilds `pagespeed.json` from the sidecar on rerun with no PSI call (B F9, D G9).
6. In a run folder written before this change (no sidecar), each measured slot stays final with no call and each retriable slot is sampled from zero (B F7).
7. A `pagespeed.json` written by the new collect parses with `parsePagespeedFile` and ranks with `rankPagespeed` to the same ranked shape as today (B F6). Proof for criteria 1 to 7: the leaf's own tests in `bun test --isolate ./integrations/tests/pagespeed.test.ts`, stubbed fetch over recorded responses with derived copies.
