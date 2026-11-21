# Brief: shown-rule-one-definition

## What

#749 items 1 and 7 as one rule. Port from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) per mechanism, adapted to main (signpost 2a).

- One exported predicate in `.claude/skills/_shared/libraries/binding-resolution/index.js` decides a blank `shown` prop bound by `ref` to a writer source: it passes only when another prop of the same section carries non-heading body text from the same source; a blank shown heading never passes. Where the caller holds writer evidence, the exemption also requires the source's H1/H2 text in an entry prop outside `blocks`; that heading test is a condition of the exemption only, never a check on a section with no blank shown prop (final-check-D K2). Literal and `outside` props keep the per-prop rule.
- `dev-build-astro/scripts/check-extracted-entries.js` (writer-backed) and `dev-build-astro/scripts/lib/composition/section-contract.js` `shownFieldErrors` (the `composition-coverage` gate, also reached from `extract-template-family.ts` `extractPage` through `checkRequiredFields` before an entry is written) call it, each with the evidence it holds; `checkRequiredFields` passes the writer evidence `extractPage` holds, so the predicate tells two sources apart (B LR4).
- `dev-build-astro/subroutines/phases/content-extraction.md` Step 3c HALTs `SECTION_FIELD_EMPTY` when the predicate fails, not on any blank shown prop (final-check-B F1), and dev-build-astro `kit/contracts.md` section G states the same rule.

Observable outcome: a correct list or prose member of one template passes every checker, and heading-only, blank-heading, wrong-heading, wrong-source and all-blank entries fail every checker that sees them.

## Why

#749: the per-prop rule failed correct template members whose writer section is prose where another member's is a list (items 1 and 7, 90 SERVICE-LOCATION entries failed `SECTION_FIELD_EMPTY` on Buffalo). Buffalo's two copies disagree: its coverage-gate copy passes a blank shown heading with valid prose while its entry-checker copy fails it (B and D ran both).

## Done-criteria

1. #749 Done when ("each case has a fixture that fails on the old code and passes now, and wrong data still fails (heading-only, blank heading ...)"), items 1 and 7: through the entry checker, a prose member and a list member of one template pass, and heading-only, blank heading with prose, blank heading with list, intro repeating the heading, wrong heading text with a valid body (B R2), all blank and body from another source each fail with a named finding; literal and `outside` props keep the per-prop verdict. Proof: fixture cases in `bun run test:check-extracted-entries` and the heading-only suite `bun test --isolate ./.claude/hooks/tests/heading-only-extraction.test.ts`, each new pass case failing on main.
2. Through `shownFieldErrors`, the same pass and fail verdicts hold for the cases its evidence reaches, and a body from another source fails through the template extractor with its writer evidence (final-check-B F1). Proof: `bun run test:extract-template-family` and `bun run test:section-required-fields` with the added cases.
3. Recorded outputs with real consumers keep their verdicts: the live-check replays still exit 0 with no finding. Proof: `bun test --isolate ./.claude/hooks/tests/writer-proof.test.ts ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/internal-gate-function.test.ts` (the pre-page replay runs `verify-composition-coverage.js`, which reaches `shownFieldErrors`; D LR9). A flipped verdict is a finding returned to the operator, not a recording edit.
4. Content-extraction Step 3c and kit section G state the rule above and name the predicate's outcome as the HALT condition. Proof: the reviewing seat reads both sections.
