# Final-shape check, chart writer-follows-spec, slot B

Evidence dated 2026-11-19. Paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude/` unless marked Buffalo.

## review-assignment

X1. Point 3 cites Step 5b as the no-halt precedent. Step 5b halts on a bad key.
- `skills/write-content/scripts/allocate-area-facts.ts:18` has `UNIT_UNKNOWN` and `REQUEST_INVALID`, and Step 5b says "Exit 1: HALT with the script's error text" (`skills/write-content/subroutines/prep/extract-unit-specs.md`, Step 5b item 5). Only an absent record or an unresearched place is a report line.
- A route label no page has is a bad key, not an absence. Reporting it contradicts signpost 7a ("fail-loud keeps one source per field").
- Consequence: Buffalo's record has 34 page labels and none is a planned route (`Location page Alden`, and the one routed label points at a redirect). Prep passes, every spec gets `reviews: []`, and the miss is 34 lines in a gap list during an unattended run. That is the #720 defect with a report attached.

X2. Point 1 defines three label kinds (route, `Pool <service>`, `Note:`). A label that is none of them has no rule.
- All 34 Buffalo page labels are that fourth kind today (Buffalo `.spec/shared/business/customers/google-reviews-by-page.md`).
- Consequence: the parser either ignores them silently or invents a rule per implementer. State it: an unrecognised label is reported the same way as an unknown route (or halts, per X1).

X3. Point 5 needs a wider change than it names.
- `validateProperNounSources` lives in `skills/test-verify/scripts/proper-noun-core.ts:122`. Its `specIndex` carries only `content_origin` (`skills/test-verify/scripts/check-writing-pages.ts:116`), and the landing lane calls the same function (`check-writing-pages.ts:215`).
- Consequence: the leaf must extend `ProperNounSpec` and touch a second caller. The leaf's file list should name `proper-noun-core.ts`.
- Point 4 puts the reviewer name outside the quote. Point 5 allows surfaces inside the quote only. A reviewer shown with a title or credential matches the person and credential patterns (`proper-noun-core.ts:15-16`) and fails. Allow the row's reviewer text too.

## status-page-order

X4. Point 3 calls `inputs.phone` an "existing field name". No prep template writes it.
- The only phone prep writes is `inputs.location_details.phone`, for location pages (`extract-unit-specs.md:414-417`, `skills/write-content/kit/contracts.md:131-133`). `inputs.phone` appears once, as an optional Input line in `skills/write-content/subroutines/units/core-contact.md:95`.
- Consequence: the pick is a new spec field for custom-page in practice. That is fine as a correction, but the leaf must add the field to the spec template and `kit/contracts.md`. Without that, prep stays model prose and the phone appears only when the prep model happens to write it.

## writer-spec-lock-findings

X5. Point 1 has the same hole as X4, for four fields.
- `inputs.phone`, `inputs.email`, `inputs.address` and `inputs.hours` are listed in `core-contact.md:95-98`, but no prep template or contract writes them at the top level (grep of `extract-unit-specs.md` and `kit/contracts.md`: `phone` only under `location_details`).
- Consequence: with "all used-when-present", a contact page with no phone, address or hours passes every check. The correction swaps two unwritten fields for four. The leaf needs one contract line saying prep writes them, in the same place as X4.

X6. Point 2 leaves two framework lines that still call `word_ceiling` the length rule.
- `skills/write-content/kit/contracts.md:95` ("length comes from each section's word_ceiling") and `extract-unit-specs.md:412` ("section word ceilings live in the section briefs"). The Buffalo patch changed the first (Buffalo `git diff -- .claude/skills/write-content/kit/contracts.md`).
- Consequence: batch workers get `kit/contracts.md` and writer-brief with opposite readings of one field. Add both lines to the leaf.

## write-batch-budget and the lock corrections

In status-page-order, the pinned test (`hooks/tests/custom-page-registration.test.ts:36-44`) requires only `unit_spec_path` and `manifest_path`, so `seo.keywords` used-when-present breaks nothing. No defect in write-batch-budget: `units_per_agent_per_round` exists and prep reads it (`extract-unit-specs.md`, Step 8.1). No defect in the #718 and #721 corrections beyond X4 and X5.
