# Brief: copy-gates-cleanup

## What
Delete the sentence-mechanics gates around the writing lanes. Keep only the checks other code needs.

Deleted:
- The `content-quality-check` phase in the LBW, NBW and ECOM blueprints, and the `test-content-quality` skill with its scripts, fixtures and tests.
- Its `gate-repairs.ts` mapping (`'content-quality-check': ['violations']`, :20) and the "Writing Quality Check" section of `workflow/patterns.md` (:80-84).
- The humanizer and paragraph rule families in writing lanes. A lane drops the family entirely, never through `rules: []` (rule-loader.ts:11). `paragraph-structure.yaml` is deleted, and its `contract_source` link and the `validators:rule-consistency` entry are repaired.
- The paragraph-rhythm hook (`validation/validate-paragraph-rhythm.ts`) and its registration, profile entry and tests.
- The methodology-word check and its prep pair (extract-unit-specs.md:117, 662-668).
- Depth floors. The meta-description 160-character hard failure.
- `WRITE_TITLE_KEYWORD_MISSING` and its substring check (content-writing-coverage.md:51,58).
- The taxonomy-particle heading rule (render-ready-core.ts:156-172).
- `_shared/libraries/copywriting/joanna-wiebe-methodology.md`, after landing-writing-brief and pitch-writing-brief unbind it. Its last reader, the journey audit (`test-audit-journey-strategy/subroutines/phases/build-manifesto.md:32,37`), keeps its journey analysis and drops the file. (B)
- Page-copy mechanics in test-audit-deliverable `writing.md`. Its `pages[]/units[]` coverage (:142) stays.

Moved into `content-writing-verify`, unchanged in meaning:
- proper-noun validation
- structure
- coverage
- render-ready with the five leaked-label prefixes

Research checks are not added here. They run at the research skill's exit (voc-research-step).

## Why
Each gate is a stop that sends sound copy back for a mechanical rewrite. Together they made writing slow and expensive and pushed the model toward slop (#187, #189). Only the contracts that downstream code reads stay, plus the leaked-label check that catches broken output. Sense, truth and voice move to the review phase from copy-review-step, which must sit in the blueprints before the quality phase leaves. gate-run-receipts keeps the quality phase working until it delivers, so this leaf waits for it.

## Done-criteria
1. No blueprint, skill, hook, test or reference names `content-quality-check`, `test-content-quality`, `paragraph-structure`, the paragraph-rhythm hook, `WRITE_TITLE_KEYWORD_MISSING`, `joanna-wiebe-methodology.md`, the methodology-word check or a depth floor. A grep listing each retired name returns only history files.
2. `content-writing-verify` runs proper-noun, structure, coverage and render-ready on each LBW/NBW/ECOM fixture. A planted leaked label in each of the five prefixes fails. A heading with a taxonomy particle and a 175-character meta description pass.
3. Writing lanes load no humanizer or paragraph rule family, with no lane using `rules: []`. Non-writing users of those families keep working (`validators:rule-consistency` passes).
4. The LBW, NBW and ECOM phase lists, the PCC rows and the phase-index pins are consistent after the deletion. Removing the phase needs no hand-edited skill count, effort count or phase index. (A) gate-run-receipts' gate receipts stay valid for every remaining gate.
5. test-audit-deliverable on a writing deliverable reports no mechanics finding and still fails a missing page.
6. The leaked-label and render-ready checks run as one script that both test-verify's `content-writing-verify` and the spine call. Spine stage 6 runs that script real on the spine output in `bun run hooks:selftest` and fails on a planted leaked label. The model part of `content-writing-verify` is recorded from one real test-verify run at its pin on the website fixture, with the child's model and effort proven from its transcript, and replayed. (B,C) The stage joins the blocking spine and its diagnostic stand-in is deleted. (B)
