# Ownership: which shown scalar gets which writer line, and when a blank one is reported

## Question

Q1. When several scalar props of one section share a writer source and no ref slice separates them, what decides which prop owns each line?
Research: better-than-training, `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts:454-469,600-648,712-776,815-866` at da9868f2db and the probe `issues/chart/scalar-claim-order/direct/permute-probe.ts`, read and run 2026-12-19. Allocation follows binding key order, link labels are not reserved, and parity ties follow leaf order. Changed the question from "how to sort props" to "what owns a line without any order".
- 1a. Order-free allocation from rules the code and producer contracts already state, with a named misfit for any unresolved overlap. Reason: removes the order input, keeps every existing rule. Cost: compositions binding two competing fields to one whole source get a finding.
- 1b. Claim in the role's `fields` order. Cost: field order becomes a hidden copy rule.
- 1c. A new priority list. Cost: a list every field must join (signpost 2b).

Q2. May a blank shown scalar pass because another prop renders text from the same source?
Research: better-than-training, `.claude/skills/_shared/libraries/binding-resolution/index.js:164-276`, `issues/closed/extracted-entries-truth/shown-rule-one-definition/brief.md`, `.claude/skills/design-create-compositions/subroutines/build/template-composition.md:103` ("the required-prop set for the family"), read 2026-12-19. The exemption exists for #749's list/prose template members; it also hides lost eyebrows, CTA labels and one-line shortages.
- 2a. Keep the predicate. Cost: lost labels and shortages stay silent.
- 2b. Drop the rescue for pre-headline marks and link labels only. Cost: a one-paragraph hero still loses body silently.
- 2c. No rescue for any copy scalar. Cost: reopens #749; list members of a mixed template fail.
- 2d. Own copy by default; a blank shown scalar is covered only by a collection prop of the same section rendering the same source. Reason: keeps #749's case, reports every other loss. Cost: the five `blank-exempt` pass fixtures fail.

### Carries

- Signposts 1a 2a 3a 4a 5a (forks/signposts.md).
- #1087 closed: writer pages carry no `#` line (`write-content/kit/contracts.md:264,295`).
- Related: issues/closed/extracted-entries-truth (the shared predicate), issues/chart/eyebrow-h1-claim.

## Findings

- Notes batch: the opening map asked both seats these two questions blind (slots/map-task.md items 2a-2c); merged with labels in slots/merged/map.md (M7-M14), rebuttal outcomes in its `## Rebuttal: map-rebuttal (2026-12-19)` section. Skipped batches, seat B.
- A's leaning before the rebuttal was 1a and 2b. The rebuttal moved 2b to 2d (one-paragraph shortage, B, checked against `derive.ts:761-771` and `binding-resolution/index.js:220-237`), added the hero CTA line rule (writer-brief.md:31, template-composition.md:103) and the coverage own-field rule (`section-contract.js:325-347`, checked by A).
- Final-shape check: slots/ownership-final-check-1-B.md (skipped batch, seat B, t6v9, 2026-12-19), merged in slots/merged/ownership-final-check-1.md. All five findings adopted as stated: item 3 needs the full hero form, item 7 only a list collection covers prose, the reverse mixed-member verdict is kept, diagnostic names stay per path, three more golden outputs are regenerated. The adoptions narrow items to B's own wording and add no mechanism, so no second check.
- Dissent: none standing.

## Charting proofs

- `bun issues/chart/scalar-claim-order/direct/permute-probe.ts` at da9868f2db, local checkout, no outside call, 2026-12-19. Result: every case two results across orders and no finding (slots/merged/map.md M6); the real spine cta section gives `body` with the link markdown and no `ctaText` in half the orders, including the recorded fixture's order. Cleanup: none, read-only. Limits: in-memory `deriveBoundEntry` + `shownErrors`; coverage and the entry checker not run.

## Proposed final shape

Q1, 1a:
1. Phase 6 allocation does not depend on binding key order: eligible scalars are resolved against one remaining inventory.
2. Units already taken by structured phases (collections, quotes, link pairs) and ref slices stand. A `*Text`/`*Href` pair that claimed a lone link keeps it, and its `*Text` field leaves Phase 6. A pair with more than one candidate lone link is a tie.
3. In a `hero` role section, a shown ref-bound `*Text` label with no link pair owns the hero form's CTA line (`write-content/libraries/writer-brief.md:31`): the last free paragraph of the source, only when another free unit remains for the other shown prose; otherwise the overlap rule below applies.
4. With no collection items, a pre-headline mark (eyebrow, subhead, subheadline) owns the first eligible unit and ordinary prose the remainder; a sole eligible scalar keeps every remaining unit; collection pre/post windows stay.
5. Any unresolved overlap (two or more scalars left wanting the same units: two marks, a lead and a prose field, two prose fields) is a tie: one named misfit naming the source, every competing field and the lines in stable order. No winner is invented and no follow-on missing-copy or orphan finding is emitted for the disputed units.
6. Final-value parity ties between explicit owners are refused with both locations, never settled by leaf order.

Q2, 2d:
7. A blank shown copy scalar fails `SECTION_FIELD_EMPTY` unless a collection prop of the same section renders units of the same writer source (the list/prose representation), collection props known by role or by component shape for roleless inputs. One definition in `binding-resolution` (`blankShownCovered` rewritten), used by `derive.ts` `shownErrors`, `section-contract.js` `shownFieldErrors` and `check-extracted-entries.js`.
8. Outside-declared props, check-only projections, declared thin collections and items/groups handling are unchanged.
9. Coverage: a block-backed missing eyebrow (blocks hold body text, no eyebrow field) fails; `pass-custom-shown-ref-blocks` still passes. Open for the plan: how `propTargetedProps` stops retargeting a protected scalar's bare ref to unrelated block text.
10. `content-extraction.md:233`, `kit/contracts.md:344` and the predicate comment state rule 7.
11. Expected changes: the five `pass-custom-*-blank-exempt` cases in `dev-build-astro/test/section-required-fields` become fail cases; the stage-10 spine recording is re-recorded from the real code (cta `ctaText` "Book a plumber", body without the link); Buffalo `commercial-pest-control` keeps passing with `ctaText` "Request an Inspection"; `dev-build-astro/test/check-extracted-entries/ref-list-or-prose-body` keeps both members passing.

## Taken

A's pick under Full autopilot, 2026-12-19, not operator words: 1a and 2d, as the final shape below. Decided by signposts 1a (one outcome: order-free values and reported blanks), 2a (existing rules, no priority list), 3a (the writer brief's hero form and the composition contract's required-prop set decide), 4a (a named finding instead of a guess) and the evidence in Findings. Rejected: 1b and 1c (a hidden or new ordering list), 2a (silent losses stay), 2b (a one-paragraph hero still loses body silently), 2c (reopens #749 for mixed template members).

Final shape (binding decisions):

1. Phase 6 allocation does not depend on binding key order: eligible scalars are resolved against one remaining inventory.
2. Units already taken by structured phases (collections, quotes, link pairs) and ref slices stand. A `*Text`/`*Href` pair that claimed a lone link keeps it, and its `*Text` field leaves Phase 6. A pair with more than one candidate lone link is a tie (rule 5).
3. In a `hero` role section, a shown ref-bound `*Text` label with no link pair owns the hero form's CTA line (`write-content/libraries/writer-brief.md:31`) only when the free paragraphs left for the hero's scalars are exactly the form's three lines, hook, value and CTA line: the third is the label. Fewer or more lines give no CTA ownership, and the overlap rule (5) or the blank rule (7) reports the result; a missing CTA line is reported, never invented.
4. With no collection items, a pre-headline mark (eyebrow, subhead, subheadline) owns the first eligible unit and ordinary prose the remainder; a sole eligible scalar keeps every remaining unit; collection pre/post windows stay.
5. Any unresolved overlap (two or more scalars left wanting the same units: two marks, a lead and a prose field, two prose fields, two lone links for one pair) is a tie: one named misfit naming the source, every competing field and the lines in stable order. No winner is invented and no follow-on missing-copy or orphan finding is emitted for the disputed units.
6. Final-value parity ties between explicit owners are refused with both locations, never settled by leaf order.
7. A blank shown copy scalar is reported unless a list collection of the same section (an items, steps or groups kind collection, never the `cta` collection or another action or link collection) renders units of the same writer source: the #749 list/prose representation. List collections are known by role or by component shape for roleless inputs. One definition in `binding-resolution` (`blankShownCovered` rewritten), used by `derive.ts` `shownErrors`, `section-contract.js` `shownFieldErrors` and `check-extracted-entries.js`. Each path keeps its own diagnostic name (`SECTION_FIELD_EMPTY` in derivation and coverage, `blank-shown` in the entry checker).
8. Blank collection verdicts are unchanged: outside-declared props, check-only projections, declared thin collections, items/groups handling, and a roleless prose member with populated body and empty shown `items` (`dev-build-astro/test/check-extracted-entries/ref-list-or-prose-body`) keep today's verdicts.
9. Coverage: a block-backed missing eyebrow (blocks hold body text, no eyebrow field) fails; `pass-custom-shown-ref-blocks` still passes. Open for the plan: how `propTargetedProps` stops retargeting a protected scalar's bare ref to unrelated block text.
10. `dev-build-astro/subroutines/phases/content-extraction.md:233`, `dev-build-astro/kit/contracts.md:344` and the predicate comment state rule 7.
11. Expected output changes, each regenerated from the real code and never hand-patched: the five `pass-custom-*-blank-exempt` cases in `dev-build-astro/test/section-required-fields` become fail cases; the stage-10 spine recording (`.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json`) gets cta `ctaText` "Book a plumber" and a body without the link; `dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/services/{plumbing,electrical}.json` and `pass-consumer-override-two-instances/expected/src/data/services/plumbing.json` get their labels the same way. Kept verdicts: Buffalo `commercial-pest-control` passes with `ctaText` "Request an Inspection"; `ref-list-or-prose-body` keeps both members passing and its all-blank negative failing.

Traps removed: binding order deciding copy (1, 4); a link line rendered as prose and a lost button label (2); an invented CTA from a two-line hero (3); a guessed winner (5, 6); a lost field hidden by a sibling or a button (7); #749's mixed members failing again (7, 8); a coverage gate passing what derivation refuses (9); docs and goldens drifting from the code (10, 11).

Correction 2026-12-19, A under Full autopilot, from leaf review 1 (slots/merged/leaf-review-1.md F1-F10); each item replaces or extends the rule it names:

- Rule 2, extended: both ref-bound halves of a `*Text`/`*Href` pair must claim the same lone link unit; halves that resolve to different link units are refused with both sources and lines. A ref-bound label with a literal target is unchanged.
- Rule 5, extended: heading props that compete in Phase 1 for one heading unit (a cta's `heading` and `headline`) are a tie too. Disputed units produce no `ORPHAN_CONTENT` in the extraction sweep (`extract-template-family.ts`) and are not counted as rendered copy; an unrelated unclaimed unit still gives `ORPHAN_CONTENT`.
- Rule 6, clarified: a link unit claimed by both halves of its own pair is one unit; label and href are both kept and are no parity tie.
- Rule 7, replaced: the own-copy rule applies to props the section's role declares as scalar copy (heading, lead, prose and quote kinds, `*Text` labels). A blank shown such prop is reported, with one exception: a lead or prose prop that is not a mark (eyebrow, subhead, subheadline) is covered when a list collection the role declares (an items, steps or groups kind, never `cta`, `related-links` or another link or action collection) renders units of the same writer source and, where the caller holds writer evidence, the source's H1/H2 text appears in an entry prop outside `blocks` (the kept #749 condition). A heading, a mark or a label is never covered. One definition in `binding-resolution`; each path keeps its diagnostic name.
- Rule 8, replaced: props the role does not declare as scalar copy, sections with no role, and blank collection verdicts keep today's verdicts, including the roleless members of `dev-build-astro/test/check-extracted-entries/ref-list-or-prose-body` and the `section-intro` prose member with shown, absent `items` in `.claude/hooks/tests/heading-only-extraction.test.ts`.
- Rule 9, refined: in coverage a shown heading prop is satisfied only by its own field or a block heading, a lead or prose prop only by its own field or block content, a mark or label only by its own field; two lead or prose props with no own field resolving to one block's content are each reported blank. `pass-custom-shown-ref-blocks` still passes. How `propTargetedProps` does this stays open for the plan.
- Rule 11, extended: the stage-10 spine input `page-data/services/drain-cleaning.json` is regenerated too, with `ctaText` "Clear my drain", `ctaHref` "/contact/" and only the appointment copy in body.
