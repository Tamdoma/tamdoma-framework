# Review A — thin-states-declared (check.review, initial, blind)

Base reviewed: `bc8ea67550` (refreshed to `9fc908d221` during implement). Reviewed head: `261070fc23a10afa446a6fc76052d26386b7e16e` (12 commits over main). Verification evidence: `akrogon verify` receipt green at the reviewed head (`implementation/check-cheap-1795625963921-1050993.log`); all criterion proof runs in `implementation/` green; re-read brief, design, plan, report, and walked the full product diff cold.

No `AREA.md` files in the diff. Docs review: the changed-behavior docs (`kit/contracts.md` required-field rule, `content-extraction.md` Step 3c, `post-build-gate.md` gate list + checklist, `component-build.md` item 7, `component-library-analysis.md` extraction list, `pattern-thin-note.md`, design-side `contracts.md`/`component-construction.md`/verifier files) were each opened and read against the new behavior. No dead pointers found (`kit/pattern-thin-note.md` exists and is linked; `paragraphGroups` exists in `kit/section-content.ts`; `surfaceStyle` exists).

## Fix 1 — thin roots render `data-section="note"` instead of the component's own `data-section`; the shipped pattern teaches it and the tests pin it

**Source**: not needed beyond the criterion — brief criterion 1 names the outcome explicitly: "Each thin root keeps the component's `data-section`", and the plan's state-after line reads "single/empty carry `data-state` on `data-section="faq"`". The implementation establishes the opposite.

**What the diff does**: `kit/pattern-thin-note.md` line 23 (the own-root rule) says the note form renders "a section whose `data-section` is `note`", and its delegation guidance tells every declaring component to delegate its thin branch to a shared `SectionNote.astro` holding that root. The thin-build fixture implements exactly that: `SectionNote` renders `<section data-section="note" ...>` for BOTH the card and prose-fallback branches (thin-build.test.ts lines 176/183), so a thin faq section renders `data-section="note"`, not `data-section="faq"`. The test assertions pin this wrong shape (lines 558, 571, 586: `data-section="note"` on the thin faq/features roots), and the header comment at line 14 repeats it.

**Why it is wrong**: the design fixed the interface at charting and reaffirmed it in correction 3 and correction 4: "The framework keeps the component's own `data-section` and adds `data-state`, because thin-state-in-capture landed reading section and state pairs"; "the collection component renders its thin form inside its own literal `data-section` root". The same diff's own design-side docs state it correctly (`design-create-components/kit/contracts.md` line 234: "inside the component's own `data-section` root"; `component-construction.md` line 143: "the component's own `data-section` root carrying the matching `data-state`") — so the build-side guidance contradicts the design-side contract within one leaf. The walk writes `data-section="note"` because its thin faq literally becomes a SectionNote component; correction 3 already named that as the walk/framework divergence the port must not copy.

**Consequence today**: `_shared/libraries/page-measure.mjs` `EXPR_STRUCTURE` reads section identity from `data-section` verbatim (`section: s.getAttribute('data-section')` plus `state`). Every site built with the shipped guidance records a thin faq section as `{section: "note", state: "single"}` — capture section identity is corrupted exactly as the design's own-root decision exists to prevent: a thin member stops covering its real section in review-capture-by-unit's selection coverage and mis-covers `note` instead, and structure-signature comparisons see a section rename on every thin render. The model-choice rule does not apply — this is mechanical behavior with a stated contract.

**Criterion hit**: criterion 1 ("thin roots keep `data-section`" / "`data-section="faq"`"). The green `final-thin-build` run proves the wrong outcome, so the criterion's proof as recorded does not establish the criterion.

**Repair shape**: the pattern's own-root rule and delegation guidance (the root keeps the component's own `data-section`; the note form is inner markup inside it — a shared note component must take the root name as a parameter or the pattern must drop the wrapper-root claim), the fixture components (`data-section` stays `faq`/`features` on thin roots), and the pinning assertions. The test-side corrections cite brief criterion 1 and design corrections 3/4 as their source. The stacking selectors already key on `data-thin-form="note"`, so nothing else depends on the wrong root value (verified: no assertion or selector anywhere in the diff keys on `data-section="note"` except the identity assertions themselves).

## Nits

**N1 — `componentIdOf` identity lookup in the thin declaration reads.** `check-candidate-bindings.js` and `check-extracted-entries.js` compute the component key with `componentIdOf(mapEntry, components)`, an object-identity reverse lookup. If a caller ever resolves a section's map entry into a fresh object (a spread or a merged copy) rather than the map's own reference, the lookup returns null and an own-form declaration silently reads as undeclared. Deferred: every call path today passes the live map entry by reference (traced through `loadComponentMap` consumers), so there is no realistic source. Promoted if any future caller resolves entries through a copy.

**N2 — pattern document's own-form guidance is thinner than note-form.** `pattern-thin-note.md` gives the own-form rule in one short section without a markup example; the trust-signals shape exists only in the fixture. Not a defect today (the fixture proves the shape and the walk is cited), but a model building an own-form component has less to copy. Deferred as guidance completeness, not correctness.

## Confirmed correct (noted so re-check need not re-derive)

- `thinValid` check-mode unconditional true matches design correction 4 (check mode loads no map; collection props unjudged there); write mode requires the map, which halts `INVALID_INPUT` when absent — consistent with correction 5.
- `blankShownCovered` collection exclusion is caller-opt-in with backward-compatible default; all three live callers pass the exclusion (thin-docs scan green).
- `SECTION_SHAPE_BY_ROLE[role].component_props` indexing in extract-template-family is guarded by `role !== undefined` in the same condition.
- `verify-thin-state.js` counts source/derived data arrays (the derivation substrate), skips non-declaring components, enforces thin implementation on declaring ones, and judges nothing at count ≥ 2; `PAGE_MAP_MISSING` fail-closed mirrors composition-coverage.
- Verifier rewrites in `comp-section-note.md`/`comp-section-text-units.md` match design correction 3/4 exactly, including removal of the rejected per-member swap line.
- Gate registration in `verification-gates.json` is well-formed and `post-build-gate.md` documents it in both the prose list and the checklist.
- The A-side test corrections in the report (paragraphGroups copy, prose member moved to features, server fix, attribute-form assertions) each cite a real source and were re-run green after their final change on the reviewed head.
- No test mocks the unit under test; gates are mechanical; no prose/output-wording tests added.

## Verdict

**fix** — one Fix (thin root `data-section` identity), repairable in check.repair: the guidance doc is B-repairable product text, and the fixture/assertion corrections cite brief criterion 1 and design corrections 3/4 as their source under the correction rule.
