# Meta description length rule

## Question

Q1. What length makes a meta description "too long" or "too short" in the audit, where is the number stated, and what fixability do length findings get?

### Carries

- Intake #331: 16 of 18 warnings were 156-160 characters, inside the planning target.
- [table-shape](table-shape.md) taken: merged rule table; every pattern needs a fixability.

## Findings

- 160 characters is the framework cap: three planning subroutines, `libraries/on-page-elements-guide.md` Meta Descriptions ("Too long: Over 160", "Too short: under 70"), `kit/meta-mapping-template.md`, `dev-build-astro` content schema `max(160)`, `test-verify` META_DESCRIPTION_OVERCAP `> 160`. The guide also says "Maximum display: ~155-160", which contradicts its own rule. Triage says only "too long"; ingest says "emit … length facts". (A,B,C)
- The pull selects `Meta Description:All` (`integrations/seo-spider/shared.ts`), not an over-155 export; the recorded plan `kit/fixtures/recordings/technical-page-inventory/01-ingest/output/remediation-plan.md` labels 159-160 character descriptions `over_155_chars`. So the executing model imported Screaming Frog's default. (A,B,C)
- Outside: Screaming Frog's over-155 and pixel filters are its own configurable defaults and the pixel limit an approximation (https://www.screamingfrog.co.uk/seo-spider/issues/meta-description/over-155-characters/, https://www.screamingfrog.co.uk/seo-spider/user-guide/configuration/, read 2026-10-21; C could fetch only the configuration page). Google sets no length limit and truncates to device width (https://developers.google.com/search/docs/appearance/snippet). So 155 is a tool default, not a search rule.
- Options for the rule: 3a over 160 / under 70 characters of `Meta Description 1 Length`, pixels as context only (A,B,C); 3b move planning to 155 (rejected by all: many files, abandons the house target for a tool default); 3c pixel-only or chars-or-pixels (rejected by all: writers work in characters, re-creates the noise); 3d reconfigure Screaming Frog preferences (rejected: outside setting on the remote host, does not fix the model importing defaults).
- Where the number lives: ingest emits raw length and pixel width as facts with no verdict label; triage alone judges, citing the guide (B,C; B accepts it if triage evaluates the metrics).
- Fixability of length findings: B `review-needed` (length proves excess, not safe wording); C no position; precedent `image-alt` "CSV proves absence, not the correct page-specific wording" is `review-needed`.

## Taken

A's pick (autopilot, 2026-10-21): 3a, numbers judged in triage from raw ingest facts, length findings `review-needed`.

Binding parts: the merged triage row rates a description over 160 characters (too long) or under 70 characters (too short) by `Meta Description 1 Length` as `warning` + `review-needed`, naming `libraries/on-page-elements-guide.md` Meta Descriptions as the cap's source and stating that the crawler's own character and pixel filter labels are not the rule; pixel width is reported as context only. The ingest `meta-description` handler row emits the raw length and pixel width with no too-long or too-short verdict label. The guide's "Maximum display: ~155-160" line is reworded so the guide states one cap. A 156-160 character description produces no length finding.

Rejected: 3b, 3c, 3d as above; `auto-fixable` trims, since deleting copy can drop meaning or the call to action and the crawl proves only the count.

Off route: page titles use the same imported pixel rule (561 px) in the recorded plan, but their 60-character cap already agrees and no report covers them.
