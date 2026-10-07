# cta-placement: merged A + B

HEAD 09f8b8047, 2026-10-06. Sources: slots/cta-placement-A.md, slots/cta-placement-B.md.

## Agreed
- Drop the CTA-terminal rule (rule 17) everywhere (A,B). Approved design and page purpose decide position.
- No universal presence rule (A,B). Legal pages, privacy and 404 need no sales CTA. HEAD 404 already links home (dev-build-astro/kit/emdash/pattern-emdash-404.astro:59-65) (B).
- Function check on actions the approved design shows, learned from approved evidence before looking at output, checked on every dispatched family page (A,B). Link: label and target kept as a pair, no blank or placeholder target, internal routes and fragments resolve, a real fragment is not a placeholder. Phone/email match the business source. Form: submit control and wiring per existing form-integration validation, no fake ctaHref (A,B).
- Agent review compares the design's actions with the page purpose. A missing needed action goes to the design owner or the operator. The composer never invents a closing CTA, and never certifies completeness from its own output (B, A agreed).
- Landing pages keep their own approved conversion path from the wireframe (A,B).

## Options for operator
- 1a (recommended, A,B): remove the rule, no presence rule, check shown actions work, agent flags missing needed actions.
- 1b (B): every page has at least one working next step anywhere (nav link counts). Universal, but proves only an escape route.
- 1c (A,B): seed's fix, every page has a non-conditional `cta` section somewhere. Keeps a form rule, invites dummy sections.
- Dropped: A's "presence HALT on conversion page types" (a page-type list that can disagree with design, same flaw as 1c).

## Edit surfaces (A,B)
- design-create-compositions: kit/contracts.md:318, kit/quickref.md:52, build/page-composition.md:158, build/template-composition.md:179-182, finalize/composition-validator.md:241,301,326.
- Fixtures: scripts/verify-composition-rules-fixtures.js:55-63,126-130,163-185, scripts/verify-canonical-section-coherence-fixtures.js:174-179, test/aggregation.test.ts:58-69.
- Keep geo, orphan and background checks. Revises delivered L05 (issues/closed/website-build-contracts/compositions-rules/brief.md:4,11).
- Done cases: early form then details passes, action inside hero needs no CTA section, policy page without sales CTA passes, missing approved action / placeholder target / broken internal link / unwired form fail.

## Rebuttal applied (slots/cta-placement-rebuttal-B.md)
- F1 accepted: 1b requires a task-appropriate next step judged by the agent. A relevant header, footer or recovery link can count. Cost: forces revisions on intentionally informational designs, and a footer link never replaces a promised campaign action (A,B).
- F2 accepted: an approved conditional action is checked where its condition applies. A required action must still be available after conditions resolve. An optional action absent under its condition is not a defect (A,B).
- F3 accepted: links get a rendered activation check, not only target existence. Forms reuse form-integration stages (structure :24-32, provenance :63-79, delivery :81-123, browser :138-152) with no provider call added to composition finalize. An unverified delivery is recorded as unverified, not as an unwired form. Matching phone/email does not prove calls or mail arrive (A,B).
