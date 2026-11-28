# PageSpeed cause and cross-run claims (#929, #931)

## Question

The audit blamed the wrong hero component and missed head-loaded GTM (#929), and a follow-up audit called a PSI test-environment shift a regression caused by the fixes (#931). What should change?

Research: better-than-training · `integrations/pagespeed/commands/collect.ts` opportunities keep `{id, savings_ms}` only; `pagespeed-samples.json` keeps every attempt and a `spread` but nothing in the skill reads it; `scripts/rank-pagespeed.ts` reads only `pagespeed.json`; `scripts/ingest-spider-findings.ts` copies each ranked slot whole; `subroutines/validation/spider-findings-triage.md` pagespeed rows only band; charting proof P1 (live PSI 13.6.0 keeps `unused-javascript` item URLs with gtm.js) · the facts that would have named GTM and the two-group spread exist but are dropped before triage · it made "carry the dropped facts, add three diagnosis rules and one cross-run rule" the recommendation.

- 4a (recommended) `collect` keeps up to 3 item URLs (origin plus path) on each kept opportunity; `rank-pagespeed` adds each lab slot's LCP low and high from the samples file with their bands; the triage text gains: name a source file only when the LCP element's snippet is found in a component the failing route renders, otherwise name the element; a slot whose LCP low and high fall in different bands is called unstable, naming the opportunities and URLs on the slow samples; an opportunity with LCP savings on a poor slot is a candidate cause with its URLs; a lab value from another run is never called a regression or improvement or tied to a change, both runs are stated with their collection times, and confirming a suspected lab regression needs both builds tested side by side at the same time. One leaf. No paid recording: which component or cause the triage names is the model's choice, read by the reviewing seat; the leaf states that the triage behavior stays unproven.
- 4b Same as 4a plus stored observed timings (`observedFirstContentfulPaint`, `observedLoad`) and a run-level `lab_environment` in rank and ingest. Three more files for a signal the cross-run rule already covers.
- 4c Triage text only. Cannot name gtm.js (URLs dropped) or the spread.

Pitfalls avoided: old run folders without the new fields (fields optional, old fixtures still parse and rank); tracking query strings bloating findings (origin plus path, capped); an `unused-javascript` audit with LCP saving 0 falling out of the top 5 (stated limit, P1); a real regression going unsaid (both runs' values and times stay in the plan).

Reply `4a`.

Challenge check: B and C hold that one fresh paid analysis recording is needed to show the plan stops naming the wrong component and stops claiming a regression. Answer: asserting on those words is a text match on model output, which standing-design's model-choice line and autopilot forbid as a proof; a choice never buys a paid call by itself. The seven existing recordings hold no pagespeed finding, so the text edit reaches none of their proven properties (lifecycle-rules fresh-run floor). `prior_audit_path` deletion (A) dropped: the analysis route never declared it and it touches ten planning files (B R5).

### Carries

Signposts 1a, 5a, 7a (re-record only where a fix changes recorded model-facing text a proof relies on).

## Findings

Merged notes F4; map-rebuttal-B.md R3, R5; map-rebuttal-C.md 4; charting-proofs.md P1. #789 (open, seo-audit-lane's partial match) is not in this chart's intake: recorded only.

## Taken

A's pick under full autopilot, not operator words: 4a. Reason: signposts 1 (carry dropped facts, add no new machinery), 7a and the observed P1 result. Rejected: 4b (machinery beyond the rule), 4c (cannot name the script), a reference-URL control (extra calls, unmeasured value), deleting `prior_audit_path` (fixes nothing here). Standing dissent: B and C (a paid analysis recording).

Correction 2026-11-28 (A's, leaf review B V9 V11 V12, C 2a 2b; the pick stands): the kept slot is the median sample and triage reads only ingest's run artifacts, not `pagespeed-samples.json`, so when a slot's LCP low and high fall in different bands `rank-pagespeed` also carries the highest-LCP sample's opportunities with URLs. `LabOpportunity` in `integrations/pagespeed/shared.ts` gains the optional URL field. The existing pagespeed rows keep banding on the metric's own `band`.
