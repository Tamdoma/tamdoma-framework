# Rebuttal, slot B (page-data-by-script, before-n3, 2026-11-24)

I agree that no code is handed before N3, and that (b) and (c) are worse than (a). Three disagreements remain.

## R1. The question overstates two of my findings

- "Breaks the extraction phase (B F5)" is not what F5 says. F5 reports that the phase is left with zero units and that the orchestrator's behaviour with zero batches is unobserved. My one probe failed on an unrelated registry error.
- "`check-extracted-entries.js`, which require `blocks[]`" is not shown. I proved the requirement only for the template lane of `verify-composition-coverage.js`. The checker on data without `blocks` is listed under "Not observed" in my return.
- Of the four tests, only `heading-only-extraction.test.ts` feeds the checker. `reader-consistency.test.ts` fails on a byte compare with committed fixture data, not on a reader.
- Consequence: option (b) names `check-extracted-entries.js` as a reader the leaf must own. That scope rests on an unobserved need. If (b) or (c) is ever taken, run the checker on typed data first.

## R2. A's churn argument does not cover the open design questions

- A says main moved 251 commits in two days, so rework done now would need another recheck at N3.
- Evidence: `git rev-list --count 154753429c..HEAD -- <path>` is 0 for every file the design questions rest on: `extract-template-family.ts`, `lib/composition/`, `section-shape-contract.ts`, `binding-resolution/`, `generate-status-pages.mjs`, `verify-composition-coverage.js`, `check-extracted-entries.js`, `kit/section-content.ts`, `media-asset-integration.md`, `team-data-integration.md`, `site-media-publisher.ts`.
- The churn that made the drafts stale sits in three files: `family-membership.ts` (4 commits), `check-review-edit.ts` (2) and `parallel.md` (3).
- These questions have no answer in the taken design and do not depend on the operator verifying the walk: the source of a prop's kind (F8), the source of the #837 body rule (F9), the home of `parseRef` (F10), the status page lookup and the source of "planned" (F12), the split of `rewriteDataFiles` (F14), and where `providers` and the gallery and hero fields come from (F15).
- F8 should be decided against the walk's reader. That reader can be read today at Buffalo `website/src/utils/section-content.ts` (`unclaimedBlocks`, `remainingBlocks`, `bodyMarkdown`). N3 decides whether it is locked, not what it contains.
- Consequence of (a) as worded ("all six drafts are reworked together when N3 clears"): these fork decisions start only after N3. A charting round is then added between N3 and the first handoff, and `canonical-list-binding` waits that much longer.
- Better: (a) for code, and settle these six forks in the chart now. That adds no code, no second data shape and no test, so signposts 1a, 3a and 5a are untouched. Only the three churned files need a recheck at N3.

## R3. One cost in A's line is not a cost of (a)

- `issues/chart/one-home-per-fact/CHART.md` records `h1-from-seo-plan` as blocked by `page-data-build-entry`.
- No option hands build-entry, so that leaf waits under (a), (b) and (c) alike. Only `canonical-list-binding` ("waiting on page-data-by-script" in `thin-and-geo-templates/CHART.md`) is a cost that differs between options.
