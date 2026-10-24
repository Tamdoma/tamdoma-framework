# Merged opening map: spider-triage-rows

Sources: [map-A.md](map-A.md), [map-B.md](map-B.md), [map-C.md](map-C.md) (C's file ends mid-sentence in its D3 sub-fork; its pitfalls and split sections did not arrive). Read 2026-10-21. `S` = `.claude/skills/test-audit-technical-seo/`.

## Evidence

- Triage is model-executed prose; no script reads the Severity or Fixability Table. `integrations/tests/seo-spider-subroutines.test.ts` checks category coverage of both sections by regex (`## Severity Table … ## Fixability Table`, `## Fixability Table … ## Crawl Budget Impact Rules`) and static rows such as pagespeed ("restates no threshold numbers"). Category coverage passes, so the #330 gap is at evidence-pattern level. (A,B,C)
- #330 confirmed in source: `S/subroutines/validation/spider-findings-triage.md` Severity `sitemap-membership` "…or orphan URL only found in sitemap" `warning`; the only `sitemap-membership` Fixability row covers sitemap edits. (A,B,C)
- Same shape elsewhere: `page-title` and `meta-description` too short/too long have no fixability row (the #331 run stretched the missing/duplicate row to "auto-fixable"), plus `image-alt` very long, `structured-data-summary` warnings only, `security-header` mixed content, `redirect-chain` loop/broken target, `redirect` inventory, `http-status` indexable 3xx, inventory-only notes for `h2`, `hreflang`, `external-link`, `inlinks`. (A,C; B notes the description-length gap)
- 160 characters is the framework cap nearly everywhere: three planning subroutines, `S/libraries/on-page-elements-guide.md` Meta Descriptions ("Too long: Over 160", "Too short: under 70", but also "Maximum display: ~155-160"), `S/kit/meta-mapping-template.md` (">160"), `dev-build-astro` content schema `max(160)`, `test-verify` META_DESCRIPTION_OVERCAP `> 160`. Triage says only "too long"; ingest says "emit … length facts" with no number. (A,B,C)
- The pull selects `Meta Description:All` (`integrations/seo-spider/shared.ts`), not an over-155 filter export, so 155 most likely entered from the executing model's knowledge of Screaming Frog defaults, at ingest or triage. Recorded plan `S/kit/fixtures/recordings/technical-page-inventory/01-ingest/output/remediation-plan.md` labels 159-160 char descriptions `over_155_chars` and titles `over_561_px`. (A,B,C)
- Outside: Screaming Frog's "Over 155 Characters" and "Over 985 Pixels" are its own configurable defaults and the pixel limit an approximation (screamingfrog.co.uk issue pages and user guide). Google sets no description length limit and truncates to device width (developers.google.com/search/docs/appearance/snippet). Screaming Frog's orphan tutorial: sitemap-only URLs need internal links unless intentionally unlinked or unwanted. (A,B,C)

## Forks

### F1 table shape

- Merge Severity and Fixability into one rule table (pattern, severity, fixability, guidance), splitting rows where fixability depends on intent clarity, so no rated pattern can lack a fixability; the category-coverage test is rewritten in the same leaf. Removes the class. Cost: largest rewrite; risk of silently moving a value. (A,C)
- Pattern-level audit keeping two tables: give each severity pattern a fixability pattern. Fixes today's instances; later edits can reopen the gap. (C as minimum)
- Patch only the changed families (orphan, description length) and leave other tables alone; "a total-table rewrite exceeds these reports." (B)
- Rejected by all: default "no fixability → review-needed" (a quiet downgrade the Governing Rules forbid).

### F2 orphan row

- `sitemap-membership` orphan-only-in-sitemap: `warning` + `review-needed`, guidance "add an internal link from a relevant page; keep the URL in the sitemap; remove it only when the page is unwanted". (A,B)
- Split like `inlinks`: obvious missing nav link `auto-fixable`, placement decision `review-needed`. (C as default option) Counter: triage cannot see "obvious" from crawl evidence; Governing Rules send missing context to `review-needed`. (A,B)
- Route the fact to `inlinks` at ingest and delete the orphan clause. (C option) Cost: new ingest join behavior; already-emitted packs stay unclassified.
- Pitfall (C): guidance must not let a fixer "fix" by removing the URL from the sitemap. Pitfall (C): duplicate with an `inlinks` zero-inlinks finding for the same URL; no slot treats it as material.

### F3 description-length rule

- Too long = over 160 characters of `Meta Description 1 Length`; too short keeps under 70; pixel width is context, not a rule; Screaming Frog's over-155/over-985 px labels are not the rule. (A,B,C)
- Where the number lives: ingest emits raw length (and pixel width when present) as facts with no verdict label; triage alone judges, citing the guide's cap. (B,C; A placed it in triage only)
- Rejected by all: moving planning to 155 (many files, abandons the house target for a tool default); pixel-only rule; dual chars-or-pixels rule; reconfiguring Screaming Frog preferences.
- Guide's "Maximum display: ~155-160" line contradicts its own "Over 160" rule. (A)
- Fixability for over/under-length: `review-needed` because trimming can drop meaning or CTA. (B) A had no position; existing missing/duplicate rows are `auto-fixable` though they also require writing copy.

### F4 proof

- Static contract test on the rule text (every merged row has one valid severity and one valid fixability; orphan row values; description row states the guide's number and no 155), the pattern already used for pagespeed rows; model adherence stated unproven; no paid run. (A, C's mechanical-test note)
- Fresh model execution of triage (and ingest) on recorded inputs, checked semantically (155/156/160/161/170, 69/70, orphan, one unknown pattern keeps the safety marker), since a table-string test passes while the model imports its 155 default. Requires a paid model launch under a grant. (B)

## Split

- One issue, one leaf covering #330 and #331: same model-read contract, editing the same table; two leaves would compete on the same rows. (A,B; C's split section missing)

## Off route candidates

- Title pixel rule (561 px) imported the same way; title char cap 60 already agrees; not reported. (A)
- HSTS belongs to chart hsts-header (#329). (A,B,C)

## Where slots differ

1. F1: merged table (A,C) vs patch changed families only (B).
2. F2: review-needed (A,B) vs split auto/review (C option).
3. F3: fixability of length findings, review-needed (B) vs auto-fixable for parity with missing/duplicate (open).
4. F4: static contract test (A,C) vs fresh paid model run (B).
