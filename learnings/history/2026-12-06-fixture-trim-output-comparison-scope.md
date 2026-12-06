# Fixture-trim output comparison scope

## Case

2026-12-06, technical-seo-spine, initial slot B review, finding F1. The leaf trimmed the real modernmedicalfl-g2b-full link CSVs but demonstrated unchanged ingest output only on the untouched triage-rule-edges bundle. The existing per-row ingest oracle derives expectations from the surviving rows, so a green suite did not establish the brief's unchanged-output requirement.

## Evidence

Base 30ff235c7da83608d2114d64bb33572bc5631618, reviewed head fadb21f8899eac97943741168346caff8295da4d. Running the unchanged real ingest CLI against the committed base and head G2B input at the same absolute paths changed findings from 21,888 to 2,273. sitemap_membership.link_export_incomplete changed from no entries to 57, including the home page with one surviving hyperlink row against 115 Internal:All inlinks.

Kept logs, read through akrogon log:

- issues/open/lean-tests/kept-spines/technical-seo-spine/implementation/check-review-B-trim-output-1796524455961-3968306.log
- issues/open/lean-tests/kept-spines/technical-seo-spine/implementation/check-review-B-membership-delta-1796524506636-3970717.log

The full review is issues/open/lean-tests/kept-spines/technical-seo-spine/review-B.md.

## Learning

A suite whose expected facts are derived from current fixture rows can pass after losing behavior-relevant input. For an output-preserving trim, judge whether the before/after comparison exercises the files actually changed and whether preserved outcomes include derived summaries as well as a few fixed assertions. A comparison on untouched input proves no preservation property for changed input.

This is a judgment lesson about proof scope and consumer semantics, not a proposed fixed-pattern gate. No new issue or permanent test is requested.

## Additional case — deploy-trim-area F4, 2026-12-06

Reviewed head a01c7f4105f29d58093d79076d0c9495ba22ba1d cut PSI opportunity audits while the existing 37-case PSI suite stayed green. The real collector/ranker comparison against base 2f647d651ca62a73da15d6f192a02f695bd9f42a was red: all five leading opportunities disappeared. The location trim also omitted an audit-plan reader and its two Bordentown ambiguity candidates. Replaying all seven readers against the original and corrected inputs exposed and repaired that failure. Reducing keyword rows changed the dynamic assertion population as well.

Repair 978dee62b8 preserves consumed PSI audits, the two location candidates and all 1,636 original keyword/volume pairs while remaining below 512 KiB per fixture. Both PSI variants now produce byte-identical collector, sample and ranked artifacts. All seven readers execute the same 307 cases and 16,867 assertions as on the original inputs. A temporary missing-audit break makes the comparison red.

Evidence: issues/open/lean-tests/test-trim/deploy-trim-area/review-B.md, implementation/check-b-f4-output-before-1796536546419-474835.log, check-b-f4-output-after-1796536633840-493282.log, check-b-f4-output-break-1796536722930-524206.log, check-b-f4-readers-after-1796536655634-493419.log and check-b-f4-readers-repaired-1796536744219-524137.log. The failure cause and scope match this existing lesson, so no additional active line or issue is added.
