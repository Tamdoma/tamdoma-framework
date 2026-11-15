# Design: review-promise-alignment

## Binding decisions, verbatim

From issues/chart/framework-check-review/CHART.md `## Destination`, Split (A's pick under autopilot 2026-11-11, signposts: every win found is charted, this repo only, the operator decides every change to what blocks; this leaf changes nothing that blocks, so it needs no operator decision): "`review-promise-alignment` (the quickref line and the promises G5, G7, G9, G10, G12 say only what `check-review-edit.ts` compares, after `review-suffix-promise` lands, lane text is model-facing so a paid re-record is named per call under N1)". `review-suffix-promise` merged 2026-11-11 (issues/closed/review-metadata-suffix/review-suffix-promise), so no blocked-by. No paid re-record is asked or granted for this leaf (see interpretation).

The promises, verbatim from issues/chart/review-metadata-suffix/slots/map-merged.md:
- G5 the review promises meta-mapping titles stay, and the check never reads that file. It sits outside the review's target.
- G7, G9 landing and pitch: approved exact-wording lines are promised and not compared.
- G10 satellite: the target comparison covers every body link, wider than the dilutor targets the lane names.
- G12 satellite title: the checklist says byte-identical, the check compares the parsed value.

B's map disposition (slots/map-B.md P8), carried: "Quickref: replace `check-review-edit.ts check proves it` with an honest instruction to run it, scoped to invariants actually recorded. Prior G5: ... Keep any required title behavior, stop claiming this script compares that file. Prior G7/G9: ... Approval protection is not retired by deleting an assurance claim. No new script ban or new paid review loop follows automatically. Prior G10: ... Say that. Target protection stays. Prior G12: ... Say that. Equivalent YAML spelling already passes."

Rejected at the split: one leaf with skill-deps-remnant (only this one is model-facing). Kept, Off route: the `metadata_delimiter` count stays (CHART.md Off route).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: the leaf changes model-facing instruction text but no done-criterion rests on model behavior: each criterion is text, shown by the diff against the checker's `comparePage` and `compareLane`.

Recorded model outputs whose instructions this leaf changes (B R6, checked 2026-11-13): the review sessions under `.claude/hooks/tests/fixtures/client-voice-spine/review/{landing,pitch,satellite,website}/01-review` consumed the old lane text, and `client-voice-spine.test.ts` stage 5 replays their reviewed trees through the real `check-review-edit.ts` and `compareLane`. The change rewords claims about what the check compares and widens "every dilutor link target" to "every body link target". No rule is added or dropped and the check is unchanged, so the recorded outputs stay valid input for stage 5's deterministic checks. Not proven by this leaf and not promised: how a review agent behaves on the new wording. A fresh review session would need a grant under N1; none is asked, because no criterion needs one. The Destination's "paid re-record named per call" is therefore not called. (B dissents: wants a grant or an operator-approved cut; A: nothing is cut, because the leaf never promised behavior.)

Content tests that read the owned files (D, checked 2026-11-13): in `write-satellite-content/test/`, `direction-instructions.test.ts` requires `lanes/satellite.md` to hold `direction.section_intents` and `content-review`, `topic-fact-docs.test.ts` requires `topic_facts` and `topic_bindings`, and `reader-focused-copy.test.ts` scans write-review-copy `SKILL.md`, `kit/quickref.md` and every lane file for two retired phrases. The edited text keeps passing them. No test hashes or byte-compares these files, and `review-suffix-promise` changed `lanes/website.md` with verify green. Writer and checker share one rule: the quickref line states the checker's comparisons as they are in `check-review-edit.ts`. No new test (no vanity test).

## Leaf architecture

Owned surfaces (all under `.claude/skills/write-review-copy/`): `kit/quickref.md` (the "Keep the structure the lane names" line), `SKILL.md` (Step 4 rule lines on approved text and titles, and the checklist line "Approved text and titles are byte-identical."), `subroutines/lanes/satellite.md` (step 1 and the title line), and, only where they claim the check proves a rule, `subroutines/lanes/website.md`, `landing.md`, `pitch.md`.

Not owned: `scripts/check-review-edit.ts` and its tests (no change to what is compared).

Facts checked at charting (HEAD 7f6b9be9a4, 2026-11-13), `check-review-edit.ts` `comparePage`: website `frontmatter_changed`, `section_markers_changed`, `metadata_delimiter` (exactly 1), `approved_text_changed`; landing `heading_changed`, `page_title_changed`; pitch `structureDiff` over the structure, `prose_field_empty`; satellite-body `link_sentinel_changed`, `link_targets_changed` (deduplicated, sorted set); satellite-page `title_changed` (parsed value); `compareLane` `page_missing`. Its tests (`.claude/hooks/tests/check-review-edit-selection.test.ts`) pass, 3 of 3 (proof P-RP1).

Consumers of changed state: the review agent reads these files through the context builder; no script parses them.
