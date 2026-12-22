# Design: order-free-claims

## Binding decisions, verbatim

### Signposts (issues/chart/scalar-claim-order/forks/signposts.md `## Taken`)


A's picks under Full autopilot, 2026-12-19, not operator words: 1a 2a 3a 4a 5a.

1a by the evidence (R1-R4: one cause, one rendered result). 2a, 3a and 5a by the earlier record's answers and the standing values (removing over adding, function over form). 4a by the standing value function over form: a silent wrong field is the failure being fixed. Rejected: 1b and 1c leave half the wrong result; 2b adds a list every field must join; 3b turns prop order into a hidden instruction; 4b keeps the silent loss; 5b needs a repo not on this machine.

Traps avoided: 1a a fix that leaves swapped copy unreported; 2a a priority list that drifts; 3a a parser branch per off-contract file; 4a copy lost with no signal; 5a heavy tests and leftovers.

Nothing dropped.

### ownership (issues/chart/scalar-claim-order/forks/ownership.md `## Taken`, with its 2026-12-19 correction)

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

### Standing design

/home/ivan/.akrogon/releases/e4a87d1efc3fc89763cbde21d5485540f4d1f4c8/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the eleven rules above, as corrected, are locked results; the means are open except where a rule names one (the rewritten `blankShownCovered` as the one shared definition; per-path diagnostic names). Criteria 1 to 5 are fixed bugs: each shows two results across orders, or no finding, on the base revision and the stated result on the head, through a recorded run the leaf makes with `akrogon run-check`: a throwaway script kept outside the worktree (the leaf folder or a temp directory) that imports `parseWriterSections`, `deriveBoundEntry`, `shownErrors` and the coverage check by the worktree's absolute path, runs every key permutation of each case and prints the distinct results with values, misfit codes and locations. The chart's probe `issues/chart/scalar-claim-order/direct/permute-probe.ts` shows the shape; it lacks locations and several criterion cases. Criterion 2's orphan part needs a recorded run through `extract-template-family.ts`, because the orphan sweep runs there, after `deriveBoundEntry`. Fixed bugs add no new test by default. One exception is decided at charting under the keep rule (slots/merged/map.md, rebuttal on M21): one step in `.claude/skills/dev-build-astro/test/page-data/item-stability.test.ts`, which already calls the real parser and derivation, asserting the eyebrow/body hero of criterion 1 gives the same exact values in the two reported key orders. Keep reason: the spine and the fixture runners fix one key order each (`.claude/hooks/tests/composition-spine.test.ts` compares one recorded output), so a later change that restores the sequential Phase 6 loop while keeping link reservation and the tie misfit passes every other kept test and gives body-first heroes a blank eyebrow again. The five `blank-exempt` fixtures change their expected status in place (a false expectation deleted with its reason, rule 7) and each new case of criterion 5 (the block cases, the list-only heading, the entry-checker sibling) joins its existing runner only under the keep rule with its reason in plan.md; otherwise it stays in the recorded run. Criterion 6 regenerates recorded outputs from the real code at the leaf head (standing design: re-recorded, never hand-patched) and runs the named suites; a verdict that flips outside rule 11 is a finding, not a fixture edit. Criterion 7 is the reviewing seat's reading. No build, boot or browser run; no paid or live call (signpost 5a).

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` `deriveBoundEntry`: Phase 1 heading props competing for one heading unit become the rule 5 tie. Phase 3 marks a lone link claimed by a `*Text` pair as taken for later phases and takes the satisfied `*Text` field out of Phase 6; a pair with more than one candidate lone link becomes the rule 5 tie, and halves resolving to different link units are refused (rule 2). Phase 6 resolves all eligible scalars against one remaining inventory (rules 1, 3, 4, 5). The parity step (the leaf-parity block after Phase 7) refuses ties between explicit owners with both locations and treats a link unit claimed by both halves of its pair as one unit (rule 6). The tie misfit's code name is open for the plan; its detail names the source, the competing fields and the lines in stable order. Open for the plan: how the misfit is assembled before `report`, which de-duplicates by consumer and code (`derive.ts` `report`), so one misfit carries every competing field.
- `.claude/skills/_shared/libraries/binding-resolution/index.js` `blankShownCovered`: rewritten to rule 7 as corrected (a non-mark lead or prose prop covered only by a role-declared list collection of the same section rendering the same source, with the #749 heading-evidence condition; headings, marks and labels never covered) and rule 8 (today's verdict for sections with no role and props outside the role's scalar copy); callers keep their call sites and diagnostic names.
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` `shownFieldErrors` and `propTargetedProps`: rule 9. Open for the plan: how a protected scalar's bare ref stops resolving to unrelated block text while `pass-custom-shown-ref-blocks` keeps passing.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`: its call to the predicate follows rule 7; rule 8 keeps today's verdict for sections with no role (the `ref-list-or-prose-body` members).
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`: only what rule 5 needs so disputed units raise no `ORPHAN_CONTENT` and are not counted as rendered copy. Open for the plan: how disputed unit ids reach the sweep from `deriveBoundEntry`'s outcome.
- Callers pass the predicate what rule 7 needs: the role's scalar copy props and its list collection props, separately from the thin-collection set. Open for the plan: the argument shape; no second field-name list beside the section-shape vocabulary.
- Docs: `content-extraction.md` Step 3c, `kit/contracts.md` required shown fields, the predicate comment (rule 10).
- Fixtures and recordings named in rule 11 and criterion 6.

Consumers of the changed state:
- Gate 14 (`design-create-compositions` finalize) runs the derivation in check mode and halts on its misfits, so a tie or a blank shown field now stops composition finalize. That is the intended signal (signpost 4a).
- `extract-template-family.ts` `extractPage` turns a derivation misfit into `PAGE_DATA_MISFIT` and writes no entry for that member; `checkRequiredFields` reaches `shownFieldErrors`.
- Gates 12/13 (`check-candidate-bindings.js`) resolve each prop on its own and allocate nothing; unchanged, and no allocator is copied there.

Exclusions:
- No new H1 parser, authoring syntax or consumer migration; writer pages carry no `#` line (#1087, closed).
- Status units keep their fixed binding, not this allocator.
- Blank collection verdicts, outside feeds, projections, thin forms, sections with no role and props outside the role's scalar copy keep today's verdicts (rule 8).
- Link and asset checks outside the scalar copy rule are unchanged.

## Held disagreements

- none
