# Merged: map

Skipped batch (one consultant return, no relabelling): seat B, address t6v9, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-19T08-42-09-508Z_62b95090-e977-441b-8cfc-90ab201ccecb.jsonl, collected 2026-12-19. Points tagged B (slots/map-B.md) and A (slots/map-A-note.md). origin/main da9868f2db. Paths start at `.claude/skills/` unless they start with `.claude/` or `issues/`.

## Trace

- M1 order: `deriveBoundEntry` builds `bound` in object key order (`dev-build-astro/scripts/lib/page-data/derive.ts:483`); Phase 6 walks scalars in that order; with no collection items a pre-headline mark takes one free unit and every other scalar takes all free units; first claimant keeps them (`:454-469,712-776`). [A, B]
- M2 link labels are not reserved: Phase 3 records `*Text` link claims in `linkTextClaims`, not `claimedIds` (`:600-637`); Phase 6 offers the link unit again, `ctaText` included. A recorded spine fixture already holds the wrong result: `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/page-data/services/plumbing.json` cta has the link markdown in `body` and no `ctaText` [A]; Buffalo `commercial-pest-control` loses a plain CTA label into content [B].
- M3 final-value ties: the one-leaf parity step merges leaves by normalized containment and breaks ties by first leaf (`derive.ts:815-866,932-1039`), so two separate lines with equal text flip by key order and a field reports empty. [B]
- M4 hidden blank: `shownErrors` (`derive.ts:1128-1146`) uses `blankShownCovered` (`_shared/libraries/binding-resolution/index.js:186-276`), shared with `dev-build-astro/scripts/lib/composition/section-contract.js:392` and `dev-build-astro/scripts/check-extracted-entries.js:1196`; written in `dev-build-astro/subroutines/phases/content-extraction.md:233` and `dev-build-astro/kit/contracts.md:344`. Origin: #749 (`issues/closed/extracted-entries-truth/shown-rule-one-definition`), whose fixtures also made a blank eyebrow, subheadline and CTA label pass beside sibling prose (`dev-build-astro/test/section-required-fields/pass-custom-*-blank-exempt`). [A, B]
- M5 Gates 12/13 resolve each prop on its own and allocate nothing; order does not change them. Gate 14 runs the real derivation in check mode and halts on its findings, so a derivation finding reaches composition finalize. Do not copy the allocator into earlier gates. [A, B]
- M6 probe `bun issues/chart/scalar-claim-order/direct/permute-probe.ts` (2026-12-19): hero eyebrow/body, hero eyebrow/subheadline, hero body/ctaText/ctaHref, cta on the real spine writer section, body-prose body/content each give two results across orders and no finding. [A; B reran this probe at the rebuttal, its earlier probes did not cover the spine section]

## Fork F1: who owns a line when scalars share a source

- M7 option a, pick: allocation independent of key order, from rules the code already has. Resolve all eligible scalars against one remaining inventory, not each previous scalar's leftovers. Ref slices and units already taken by structured phases stand; link units claimed for a `*Text`/`*Href` pair stay with the pair and never re-enter prose. With no items, a pre-headline mark owns the first eligible unit and ordinary prose the rest; a sole eligible scalar keeps the remainder; collection pre/post windows stay. Equal competitors left on the same units (two leads, two prose fields, two marks) get one named misfit listing the source, every competing field and the lines in stable order; no winner is invented and no follow-on missing-copy or orphan cascade is emitted for the disputed units. Parity ties between explicit owners are refused with both locations, not settled by leaf order. Cost: compositions binding two equal fields to one whole source get a finding and need slices or literals. [A, B]
- M8 option b: claim in the role's `fields` order. Rejected: field order becomes a hidden copy rule. [A, B]
- M9 option c: a new priority list. Rejected by signpost 2a. [A]
- M10 plain CTA line: in a hero with the documented hook/value/button sequence and a literal target, the distinct third line fills the shown label. [B]

## Fork F2: may a sibling cover a blank shown scalar

- M11 option a: keep the predicate; F1 alone stops the losses. Cost: a shown label with no text of its own still passes. [A]
- M12 option b, A's pick: drop the sibling rescue for pre-headline marks (eyebrow, subhead, subheadline) and `*Text` link labels; keep it for prose and lead scalars, the #749 template-member case. Cost: the eyebrow, subheadline and CTA-label `blank-exempt` pass fixtures become fail cases. [A]
- M13 option c: no field ever satisfies another's shown copy in derivation, coverage or the entry checker, across headings, leads, prose, quotes and labels; outside feeds, check-only projections, declared thin collections and items/groups stay separate. Cost: all five `blank-exempt` fixtures fail, and `dev-build-astro/test/check-extracted-entries/ref-list-or-prose-body` (the #749 list member with blank body) and Buffalo's Niagara Falls location fail. [B]
- M14 one definition: share the own-value decision in `binding-resolution`, reusing `propBinding`, `bindingPropsOf`, `valueBlank`, `outsidePropsOf` and `collectionPropNames`; no second field-name list; the known-name skip at `derive.ts:1120-1129` must not waive a real copy field. [A, B]

## Pitfalls

- M15 recorded outputs whose verdict flips: rerun the composition spine, `test:extract-template-family`, `test:check-extracted-entries`, `test:section-required-fields`, `dev-build-astro/test/buffalo-pages.test.ts` and `buffalo-snapshot.test.ts`; re-record a changed recording from the real code, never hand-patch (the stage-10 spine input holds the M2 result). [A, B]
- M16 docs: `content-extraction.md:233`, `kit/contracts.md:344` and the predicate comment change with the predicate. [A, B]
- M17 boundaries: no new H1 parser, authoring syntax or consumer migration; status units keep their fixed binding; no prop-order workaround. [B]

## Leaves

- M18 one leaf owning F1 and F2 in the derivation, the predicate, the docs and the changed fixtures. [A]
- M19 two leaves: L1 ownership through final values; L2 own value for shown copy, after L1 so strict checks do not reject recoverable CTA heroes. [B]

## Proof

- M20 a recorded run of the permutation probe on the leaf head: one result per case across all orders with exact final values, the tie case with its named misfit; red before on base. [A, B]
- M21 a kept step in `dev-build-astro/test/page-data/item-stability.test.ts` for the permutations. [B]
- M22 the changed `blank-exempt` cases in `test:section-required-fields`, the spine suites green, Gate 14 refusal through `.claude/hooks/tests/extract-template-family-spine.test.ts`. [A, B]

## A's leaning

F1 option a (M7). F2 option b (M12). One leaf (M18). Proof M20 and M22.

## Not carried

- M10 (B): a positional rule for a plain third line adds a copy rule by position; a slice ref (`hero#...`) or a CTA written as a link already gives the label an owner, and the tie misfit of M7 tells the composer to add one (signpost 4a, extra moving part).
- M13 (B): it reopens #749's delivered outcome, correct prose and list members of one template both passing (`issues/closed/extracted-entries-truth/shown-rule-one-definition/brief.md` Observable outcome); a template has one `shown` for all members, so a list member cannot drop `body` (concrete cost).
- M19 (B): F2 option b only fails fields F1 already fills when the writer gave a line, so the ordering reason does not apply; one leaf has fewer moving parts.
- M21 (B): the keep rule needs a later change that passes green; the recorded run proves the fix and the stage-10 spine re-record plus Gate 14 keep the cta case under a kept test (duplicate of M22).

## Open questions

- none

## Where positions differ

- F2: option b (A) against option c (B).
- Leaves: one (A) against two (B).
- M10 plain CTA line (B) against the tie misfit (A).

## Rebuttal: map-rebuttal (2026-12-19)

Skipped rebuttal batch (one return): seat B, address t6v9, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-19T08-42-09-508Z_62b95090-e977-441b-8cfc-90ab201ccecb.jsonl, collected 2026-12-19. Source: slots/map-rebuttal-B.md.

- B on M1: a sole scalar takes every free unit (`derive.ts:759-766`), not one. Outcome: carried; the sole rule applies after satisfied fields are retired, so a lone eyebrow beside a filled link label keeps the remainder.
- B on M6: attribution corrected above.
- B on M7: reserving the link unit does not retire the satisfied `*Text` field from prose competition, and two lone links for one pair keep the last silently; unlike specs that want the same window (`intro` lead with `body` prose, no items) are not "equal". Outcome: carried; a satisfied label leaves Phase 6, a pair with more than one candidate link is a tie, and a tie is any unresolved overlap, not equal specs.
- B on M10 not-carried ground: false. Website slices name headings only (`design-create-compositions/kit/contracts.md:241`); a link label with a literal target gives `LINK_TARGET_DROPPED` (`derive.ts:638-646`); the composition contract binds the writer CTA line by ref (`design-create-compositions/subroutines/build/template-composition.md:103`) and the writer brief fixes the hero form hook, value, CTA line (`write-content/libraries/writer-brief.md:31`); Buffalo `commercial-pest-control` is a passing member today. Outcome: carried (signpost 3a, a literal producer contract); the hero form's CTA line owns a shown ref-bound label when no link pair does.
- B on M12/M13: M12 still passes a silent shortage: one paragraph, shown heading/eyebrow/body, body blank and covered. #749's case is a blank scalar beside a populated list of the same source, not two scalars. Outcome: carried as option d: own copy by default; a blank shown scalar is covered only by a collection prop of the same section rendering the same source (the list/prose representation), judged by role or component shape, not page kind. Matches `template-composition.md:103` ("the required-prop set for the family"). M12 dropped.
- B on M14: the coverage gate retargets a bare ref with no own field to the whole block inventory before the blank test (`dev-build-astro/scripts/lib/composition/section-contract.js:325-347`, checked by A), so a predicate change alone leaves a missing eyebrow green there. Outcome: carried; a protected scalar needs its own field or slice evidence in coverage, block-only heading/body resolution stays (`pass-custom-shown-ref-blocks`).
- B on M19: agrees with one leaf; the reason is the atomic change. Outcome: reason replaced.
- B on M20/M22: add one-paragraph shortage, equal-text lines from distinct sources and a block-backed missing eyebrow, checking locations and final values. Outcome: carried.
- B on M21 not-carried ground: false; the spine fixes one order (`.claude/hooks/tests/composition-spine.test.ts:1229-1246`), so a restored sequential loop passes it. Outcome: carried; one kept two-order eyebrow/body step in `dev-build-astro/test/page-data/item-stability.test.ts`.
