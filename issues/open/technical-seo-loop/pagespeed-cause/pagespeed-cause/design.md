# Design: pagespeed-cause

## Binding decisions, verbatim

### PageSpeed cause and cross-run claims (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/pagespeed-cause.md, `## Taken` and chosen option)

- 4a (recommended) `collect` keeps up to 3 item URLs (origin plus path) on each kept opportunity; `rank-pagespeed` adds each lab slot's LCP low and high from the samples file with their bands; the triage text gains: name a source file only when the LCP element's snippet is found in a component the failing route renders, otherwise name the element; a slot whose LCP low and high fall in different bands is called unstable, naming the opportunities and URLs on the slow samples; an opportunity with LCP savings on a poor slot is a candidate cause with its URLs; a lab value from another run is never called a regression or improvement or tied to a change, both runs are stated with their collection times, and confirming a suspected lab regression needs both builds tested side by side at the same time. One leaf. No paid recording: which component or cause the triage names is the model's choice, read by the reviewing seat; the leaf states that the triage behavior stays unproven.

Pitfalls avoided (binding): old run folders without the new fields (fields optional, old fixtures still parse and rank); tracking query strings bloating findings (origin plus path, capped); an `unused-javascript` audit with LCP saving 0 falling out of the top 5 (stated limit, P1); a real regression going unsaid (both runs' values and times stay in the plan).

A's pick under full autopilot, not operator words: 4a. Reason: signposts 1 (carry dropped facts, add no new machinery), 7a and the observed P1 result. Rejected: 4b (machinery beyond the rule), 4c (cannot name the script), a reference-URL control (extra calls, unmeasured value), deleting `prior_audit_path` (fixes nothing here). Standing dissent: B and C (a paid analysis recording).

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; a deterministic test at the real boundary over fixtures and recorded output; new walks and builds only, no migration of live state.
- 4a: existing sites' audits are consumer work; this reaches new audits.
- 5a: done-criteria run over recorded responses; the PSI contract is observed once at charting (P1).
- 7a: where a fix must change recorded model-facing text, re-record under the standing 3b answer, never cut the fix for cost alone.

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: the scripts have one right answer per input and get fixture tests. The triage text is a model-facing instruction whose output is a choice (which component, which cause); standing design forbids a text match on model output as a proof and a paid call bought by a choice alone. 7a is applied, not skipped: no existing recording holds a pagespeed finding (B R3, zero `"category": "pagespeed"` in recorded findings), so no recorded property the proofs rely on is reached, and no re-record follows.

## Held disagreements

- not a decision, the decision stands. Against 4a's "no paid recording": B and C hold that one fresh analysis recording is needed to show a plan stops naming the wrong component and stops claiming a regression. Fact: without it, the leaf proves the rules exist in the triage file, not that a model follows them; the earlier `lcp_diagnosis` pass-through shipped as "expected, unproven benefit" and #929 is the model ignoring it (issues/chart/site-output-signal/forks/pagespeed-lcp-diagnosis.md:21). Consequence: #929 and #931 close on rules the reviewing seat reads, with the model behavior stated as unproven. Raised by B (map-rebuttal-B.md R3) and C (map-rebuttal-C.md 4). State: unanswered (A's pick under autopilot).

## Leaf architecture

- Owned: `integrations/pagespeed/commands/collect.ts` (opportunity map), `integrations/pagespeed/shared.ts` (`LabOpportunity` optional URL field; the parser only checks `opportunities` is an array) (B,C) and `integrations/tests/pagespeed.test.ts`; `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` and `test/rank-pagespeed.test.ts`; `test/ingest-spider-findings.test.ts` (one case); `subroutines/validation/spider-findings-triage.md` pagespeed rows and the process step that reads them.
- Read-only: `data/cwv-thresholds.yaml` (bands); `scripts/ingest-spider-findings.ts` (copies the slot whole; edit only if the case shows a field dropped).
- Charting proof (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/charting-proofs.md P1): live PSI v5 (Lighthouse 13.6.0) keeps `audits["unused-javascript"].details.items[].url` with gtm.js and gtag/js; that audit's LCP saving can be 0, so it may not make `collect`'s top 5 by LCP savings: a stated limit, not a change to the top-5 rule.
- Consumers: `pagespeed-ranked.json` readers (triage, ingest); recorded ingest fixtures under `test-audit-technical-seo/test/` (no pagespeed finding; must still pass).
- Off route: `prior_audit_path` dead declarations (recorded only in the fork); #789 (seo-audit-lane, not in this chart's intake).
