# One lab sample per page (#789)

## Question

This round settles how many PageSpeed lab samples each page gets and which one the audit reports, because one draw can read 3.4 s or 6.4 s on the same unchanged page.

### 1 · How is a page's lab result taken?

`collect.ts` `labPass` calls `runPsiSlot` once per URL and strategy; `rank-pagespeed.ts` bands that one value; triage makes a lab `poor` an `error`. No step compares two runs.

Research: better-than-training · Google Lighthouse variability guide (github.com/GoogleChrome/lighthouse/blob/main/docs/variability.md, read 2026-11-21): the median of 5 runs is about twice as stable as one, use aggregates · gave the sample count its source. Quota per Screaming Frog's PSI guide: 25,000 a day, 60 per 100 seconds; the project's Quotas page is the number of record (B, D).

- **1a (recommended)** 5 samples per slot (count from the Lighthouse guide), taken in rounds across all slots so repeats of one URL are spaced. The slot reports the one sample with the median LCP, so LCP, CLS, score and LCP diagnosis all come from one real run; every sample and the per-metric low and high are kept. A sample whose `fetchTime` equals an earlier sample of the same slot is a duplicate and not counted. A resumed run fills only missing samples. The pagespeed finding keeps its headline fields. Cost: five times the PSI calls (660 for the seed site against 132) and longer C3.
- **1b** Keep one sample and mark it as one sample. Cost: the count is always 1, it changes triage input (a re-record), and the one-draw band stays (D P6).

Pitfalls avoided: a per-metric median would mix runs (B R7; 1a picks one run). Counting a cached copy twice would overstate stability (duplicate rule). Unmeasured run time and quota: the handoff review states `unknown` with the reason; the one free PSI call under needs row N4 is the leaf's charting proof of the call itself.

Reply `1a` or `1b`.

Challenge check: B holds that 5 samples still give no before/after verdict, and that the seed shows sensitivity, not a wrong band (B R7, R12). True: no comparison step is built (none exists); the leaf states what stays unproven.

### Carries

Signposts 4a, 5a, 7a. Map F6; rebuttals B R7, R8, R9, R12; D P6. Needs row N4.

## Findings

Merged notes: slots/map-merged.md F6. Final-shape check: slots/final-shape-B.md, slots/final-shape-D.md.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-21, not operator words: 1a, reshaped by both final-shape checks so no recorded or model-facing shape changes.

- `collect` takes up to 5 lab samples per slot (count from the Google Lighthouse variability guide), in rounds across all slots. Samples live in a new sidecar `pagespeed-samples.json` in the run folder; `pagespeed.json` keeps today's shape and holds the representative sample, so `rank-pagespeed.ts`, `findings.json`, triage input and the committed `recorded-run` fixture stay as they are (D C5, E1, B F6).
- Representative sample: counted samples sorted by LCP ascending, index floor((n-1)/2); every metric and the LCP diagnosis come from that one run (B R7).
- A slot closes after 5 attempts plus at most 2 extra calls spent on duplicates (same `fetchTime` as an earlier sample of the slot, not counted). It is measured when at least one sample is counted; it keeps today's `page_error` when none is. A quota stop leaves held samples in the sidecar with the slot retriable; a rerun adds attempts only up to the bound (D C6, E3, B F4). A run folder collected before the change has no sidecar; its measured slots stay final, today's contract.
- Cost: five times the PSI calls. Basis for the review line: the recorded run `2026-10-14T01-59-22Z-91825afd` (`integrations/tests/fixtures/pagespeed/recorded-run/`) took 14 min 47 s for 54 PSI calls plus CrUX, about 16 s per call serial (D E2), so about 3 hours for the seed's 66 URLs. `collect` already persists per slot and resumes, so a cut session continues on rerun.
- PSI proof: the request does not change (PSI v5 has no multi-run parameter); the real recorded run above is the proof record of the call, with limits: it does not show repeat-call caching or spread. Needs row N4 is not consumed by this leaf (D C7).

Reason: signposts 4a (fix the producer of the single draw), 5a (recordings stay tied to their inputs), 6a (no old-shape read). Rejected: 1b sample count (always 1, changes triage input); a per-metric median (mixes runs); a comparison rule (no home, no sourced threshold); field data only (`no_data` on small sites). Off route: a before/after comparison step. Standing dissent: B, the spread reaches no comparing consumer and a reader can still call a regression inside it (B F5).

Drawing kept: none.

Correction 2026-11-21, A (leaf review B F6 to F9, F12; D G9): #789 is a partial match (its expected behavior is a comparison that ignores run-to-run spread, and no comparing consumer exists), so the leaf does not carry it in `sources` and it stays open. The sidecar is the source of truth, written first; `pagespeed.json` is rebuilt from it on rerun. An attempt is one `runPsiSlot` result written to the sidecar; `quota_exhausted` and `api_error` are not attempts and keep today's handling; a slot of only `page_error` attempts is `page_error`. After a quota stop a slot with counted samples is written measured and stays open in the sidecar. A sample with no `fetchTime` counts and is never a duplicate. In an old run folder each measured slot stays final and each retriable slot is sampled from zero. The timing figure is an average upper bound and an estimate, not a per-request measurement.
