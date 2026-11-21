# Final-shape check 2, slot D: seo-audit-lane (round: map picks)

Slot D, 2026-11-21, main 93b2970cbb. Disagreements only. `SKILL/` means `.claude/skills/test-audit-technical-seo/`. g2b means `SKILL/kit/fixtures/modernmedicalfl-g2b-full`.

## E1. pagespeed-samples: "fails loud on an old `pagespeed.json`" cannot be proven in the leaf with the needs it has

- Evidence: `integrations/tests/fixtures/pagespeed/recorded-run/pagespeed.json` is a real recording in today's shape. Its `provenance.json` names run `2026-10-14T01-59-22Z-91825afd`, and the file holds 27 URLs with 27 measured slots per strategy.
- Three tests read it: `SKILL/test/rank-pagespeed.test.ts` (describe "recorded-run fixture", and the case with the comment "The committed recorded-run/pagespeed.json predates the key and must rank as is") and `SKILL/test/seo-findings-ingest.test.ts` (`PAGESPEED_FIXTURE`).
- Under the proposal that file fails loud, so those tests go red. Hand-patching it is barred by the signposts' hard limits ("recordings are re-recorded, never hand-patched"). A re-record is 27 URLs by 2 strategies by 5 samples, 270 real PSI calls. Needs row N4 grants one free read call.
- Consequence: the leaf cannot keep its real recorded run and its fail-loud criterion at once. The door must either widen N4 to a full re-record of `recorded-run`, or say in the leaf that the fixture is rebuilt by replay through `collect` with stubbed fetch and loses its "real run" standing. The existing "must rank as is" case is deleted with its reason either way.

## E2. pagespeed-samples: run time is not `unknown`

- Evidence: the same recording's `collected` entry runs from `2026-10-14T02:03:45Z` to `02:18:32Z`. That is 54 serial PSI calls plus the CrUX pass in 14 min 47 s, at most about 16 s per PSI call (better-than-training, one real run, read 2026-11-21).
- At that pace 5 samples take about 74 minutes for 27 URLs and about 3 hours for the seed's 66 URLs, before any duplicate extras.
- Consequence: the review can state a sourced estimate, and the operator's run-time answer (my N12) can be asked with a number.

## E3. pagespeed-samples [corr D C6]: one slot state is still undefined

- The text says a slot is measured at 5 counted samples or when the duplicate bound is spent, and that a `page_error` sample is "kept as an attempt and not counted". It defines the outcome only when all 5 attempts fail.
- Undefined: a slot with, for example, 3 counted samples and 2 `page_error` attempts. The text does not say whether it closes as measured with 3 or keeps calling until 5 are counted.
- Evidence that a bound is needed: today `page_error` is final after one call (`integrations/tests/pagespeed.test.ts`, "a lighthouse-domain 400 is page_error and never holds the step" and "rerun never repeats a final slot"). A page that always fails would otherwise be called without limit.
- Needed: one line. The slot closes after 5 attempts plus at most 2 duplicate extras, and is measured when at least one sample is counted.

## E4. healthy-inventory [corr B F3, D C2]: two parts of the `internal-link` condition fail on main

1. "a 3xx target is classified by its own `redirected-inlink` finding" is true only on the `full` tier.
   - Evidence: `EXPORT_TIER_FLAGS` in `integrations/seo-spider/shared.ts` gives the `extended` tier `bulkExport: ['Links:All Inlinks']` only. The registry table in `SKILL/subroutines/validation/spider-findings-ingest.md` lists `links-inlinks` at `Links:All Inlinks`@`extended` and `redirects-3xx-inlinks` at `Response Codes:Redirection (3xx) Inlinks`@`full`.
   - Consequence: on an `extended` crawl a link to a redirecting URL is filed as inventory and no other finding reports it. The row must say 3xx is inventory only when a `redirected-inlink` finding exists in the pack, or 3xx is left out of inventory.
2. "status 0 is not inventory" leaves healthy rows unclassified.
   - Evidence: all 97 status 0 rows in g2b `raw/all_inlinks.csv` have `Status` `Blocked by robots.txt` and point at third-party hosts: `ad.doubleclick.net` 57 (`Misc`), `www.google.com` 39 (`Iframe`), one other iframe host (counted 2026-11-21). They are an ad tag and map embeds present on every page.
   - No Rule Table row matches them, so they stay `unclassified-finding`: 97 on g2b, and about one or two per page on any site with a map or an ad tag.
   - Consequence: the seed's outcome is not reached on an ordinary site. The row needs a named value for these, for example `status` `Blocked by robots.txt` on a destination outside the audited host, or the leaf states them as not delivered.

## E5. sitemap-child [corr B F1, D C1]: the media-type rule needs a status condition, and dropping the source rule loses a covered case

1. Status. The criterion covers only "a child returning 404 `text/html`".
   - Evidence: in `mapSitemapMembership` the `non_200_member` check reads the internal row after the member set is built. If the media-type drop runs first, a failed child whose error body is XML is dropped, not reported. XML error bodies are what object-storage hosts return for 403 and 404 (model-knowledge, not fetched today).
   - Consequence: index, one broken child with an XML error body: zero members, the "XML Sitemap rows" gap fires, and a broken sitemap is reported as `data_not_available`, which triage files as `info` / `external` ("Data gap, not a site defect"). Needed: the drop applies only to a row with status 200, with a case for a non-200 XML child staying `non_200_member`.
2. The source rule. "Every child the crawl fetched has that row" does not make the two rules equal.
   - A child that lists pages but is not typed `application/xml` or `text/xml` (a gzip sitemap, model-knowledge on the type Screaming Frog reports) is caught by the source rule and missed by the media-type rule. It becomes the seed's false orphan again.
   - The source rule has no false positive: a URL that is the `Source` of `XML Sitemap` rows is a sitemap file. It also needs no internal row.
   - Consequence: the proposal's stated limit ("a child with no Internal:All row") is incomplete. Either keep the source rule beside the media-type rule, or add "a child with a non-XML media type" to the stated limits.
3. The gap text. In the empty-child case the gap writes `evidence.missing: ["XML Sitemap rows"]` (`appendGap`), while the export does hold the index-to-child row. The criterion passes but the stated reason is false. `appendGap` already takes an `extra` argument that can carry the true reason.

## E6. Media types compare case-insensitively

- The criterion says "Content Type before `;`" equals `application/xml` or `text/xml`. Media type names are case-insensitive, and the cell may carry spaces before the `;`.
- Consequence: without "trimmed and lowercased" in the criterion, a server sending `Application/XML` keeps the false orphan. One line in the done-criterion removes it.
