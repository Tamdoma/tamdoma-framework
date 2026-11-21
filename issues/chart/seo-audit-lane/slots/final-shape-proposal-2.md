# Proposed final shape 2, round: map picks after check 1 (A, full autopilot), 2026-11-21

Only changes from final-shape-proposal.md. Each [corr] names the check line that drove it.

## sitemap-child (#784): A's pick changes to a media-type rule
- [corr B F1, D C1] A sitemap member is dropped when its Internal:All row's media type (Content Type before `;`) is `application/xml` or `text/xml`, the XML media types of RFC 7303 (https://www.rfc-editor.org/rfc/rfc7303). The source rule is dropped: every child the crawl fetched has that row, populated, empty or not.
- Done-criteria: index→child→pages gives the flat member set; index→index→child drops both files; an index whose only child was fetched but listed nothing leaves zero members and the existing "XML Sitemap rows" gap fires, with no missing-page findings; a child returning 404 `text/html` stays `non_200_member`; flat g2b keeps 57 members. A child with no Internal:All row stays `member_without_internal_row` (stated limit). Index fixture labelled hand-written.

## js-error (#785)
- [corr B F2] The leaf corrects the one stale `JS Error` line in the test oracle of `test/ingest-spider-findings.test.ts`; the rest of the mirror stays recorded only.

## pagespeed-doctor (#788)
- [corr D C9] Setup S1 runs both doctors and S4 waits on both. The `SKILL.md` command block adds the pagespeed doctor line beside the seo-spider one, and the blueprint preflight intent names both; the setup-scope test in `integrations/tests/seo-spider-subroutines.test.ts` gains the pagespeed line, none removed.

## healthy-inventory (#790)
- [corr B F3, D C2] `internal-link`: a row of any link `Type` whose target status is 2xx or 3xx is inventory (a 3xx target is classified by its own `redirected-inlink` finding); status 0 and 4xx/5xx are not inventory.
- [corr D C3] New row: `javascript-rendering` whose only fact is `word_count_change`: `info` / `review-needed`, guidance "rendering changes body text; check whether indexable content depends on JavaScript". A row with no facts is inventory only when the rendered title cell is present (B F3); otherwise it stays with the safety rule.
- [corr D C4] `canonical` inventory: facts are `self`, or `self` plus `pagination_member`.

## csp-report-only (#791)
- [corr B F4] #791 is a partial match: the wording leaf does not carry #791 in `sources`; the issue stays open with its uncovered part (a crawl crediting a Report-Only stage) recorded, Off route.

## pagespeed-samples (#789)
- [corr D C5] Samples live in `pagespeed.json` only. `rank-pagespeed.ts` writes each slot in today's shape from the representative sample, so `findings.json` and triage input do not change.
- [corr D C6, B F6] Representative sample: samples sorted by LCP ascending, index floor((n-1)/2). A slot is measured once it holds 5 counted samples, or when its duplicate bound is spent: at most 2 extra calls per slot for same-`fetchTime` duplicates, then the slot is measured with the samples it has and its count recorded. A `page_error` sample is kept as an attempt and not counted; a slot whose 5 attempts all fail keeps today's `page_error`. A quota stop leaves held samples in place with the slot still retriable; resume adds samples only. A `pagespeed.json` written before this change fails loud naming a fresh collect (signpost 6a, no old-shape read).
- PSI proof: the brief names the PSI v5 call, so the Take rule's one real observation runs under needs row N4 before handoff; D C7 dissents (the criteria are replay-provable). Run time stays `unknown` at the review.

## Split
- [corr D C8, B F7] triage-rerecord is blocked by js-error-count, healthy-inventory-rules and csp-report-only-wording only. Its new bundle holds no sitemap index and no pagespeed data (the capture driver stages only `manifest.json` and `raw/`); both branches are stated unexercised.
