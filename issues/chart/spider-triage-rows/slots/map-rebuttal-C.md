# Map rebuttal: spider-triage-rows, slot C

Disagreements only. Date read for all sources below: 2026-10-21.

## F1 table shape
- Disagree with patch-changed-families-only (B) as a sufficient outcome, not merely a cheaper one. Position: merged table preferred, pattern-level audit is the minimum. Patch-only leaves the other severity patterns with no fixability pattern (`image-alt` very long, `http-status` indexable 3xx, `redirect` inventory, `redirect-chain` loop, `security-header` mixed content, inventory-only notes), so the next strict-reading run refiles #330 under a new category. Evidence: better-than-training, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` Severity Table and Fixability Table, read in full.

## F2 orphan row
- Disagree with a single `review-needed` value while the equivalent `inlinks` orphan rows stay split (`auto-fixable` for obvious missing navigation, `review-needed` for strategy). Position: either mirror that split or route/dedupe; do not give the same URL two different fixabilities by category. The counter "triage cannot see obvious" applies equally to the existing `inlinks` rows the merged map leaves untouched. Evidence: better-than-training, `spider-findings-triage.md` Fixability Table `inlinks` rows and Severity Table `inlinks` row.
- Attribution correction: "no slot treats duplicate as material" misstates C. Position: duplicate `sitemap-membership` + `inlinks` findings for one URL is material under the add-a-row route because it inflates warning counts, the same harm #330 reports for errors; it needs a dedupe rule or single ownership. Evidence: operator, INTAKE.md #330 (false error raised the count); better-than-training, triage tables as above.
- Disagree that the ingest join cost belongs only to the route-to-`inlinks` option. Position: any route must state how the orphan fact is produced, because the `sitemaps` handler specifies only non-indexable and missing-from-sitemap facts from diffing `Internal:All`; "only found in sitemap" needs an inlink-count join no handler row states. Without it the new triage row may be unreproducible. Evidence: better-than-training, `spider-findings-ingest.md` Handler Registry, `sitemaps` row.

## F3 description-length rule
- None on the rule (over 160, under 70, pixels not a rule, number judged in triage from raw ingest facts). On fixability, C held no locked value; "auto-fixable for parity" in Where slots differ is not a C position. C's point was only that an explicit row must exist because the #331 run stretched the missing/duplicate row.

## F4 proof
- Disagree with static contract test as sufficient proof, and with attributing that sufficiency to C. Position: the static test is necessary under a merged table (no empty severity/fixability cell) but cannot prove the executing model stops importing 155; the recorded plan labeling 159-160 as `over_155_chars` is a model-execution failure, not a string failure. A semantic case-trace over boundary cases (155/156/160/161/170, 69/70, orphan, one unknown pattern) must be a done-criterion, whether by checker trace or fresh run. Evidence: better-than-training, merged Evidence citing `kit/fixtures/recordings/technical-page-inventory/01-ingest/output/remediation-plan.md`; better-than-training, `integrations/tests/seo-spider-subroutines.test.ts` category-coverage test, which passed while #330 existed.

## Split
- Attribution correction only: C's position was one leaf under the merged-table route (both reports are rows in the same rewrite and the same file, so parallel leaves cannot use their independence); two sequential leaves only under the keep-two-tables audit route. No disagreement with one leaf if F1 merges the tables.

## Evidence tiers
- Attribution correction: the joint "(A,B,C)" on Screaming Frog's 155/985 defaults overstates C. C could not retrieve those exact defaults from screamingfrog.co.uk; for C they are model-knowledge plus the intake report, and only configurability of character/pixel filters came from the fetched SF configuration page. Google's no-limit statement is practitioner tier for C: developers.google.com/search/docs/appearance/snippet, fetched 2026-10-21.
