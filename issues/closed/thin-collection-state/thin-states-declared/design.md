# Design: thin-states-declared

## Binding decisions, verbatim

### Seed decision #805 (issues/chart/thin-and-geo-templates/forks/seed-805.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) added a thin-state rule to the site's own library notes. That rule becomes canonical in the framework after the operator verifies the walk's results.

seed decision from Tamdoma/tamdoma-framework#805, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Thin collection state (issues/chart/thin-and-geo-templates/forks/thin-state.md)

A's pick under full autopilot, 2026-11-22: Q3a, Q5a, Q7a.

Reason: one home for the rule (signpost 3a): the component declares, renders and shows its states, which is how the walk built it (6a port). A build swap would hold the count rule in two places. The "0 or 1" bound's named source is the #805 decision; it holds only after N3; empty needs no source. The review keeps its inputs; `data-state` lets capture tell a thin member from a full one.

Rejected: Q3b (two homes, A's map, withdrawn), Q3c (per-member templates, a source for N), Q5b (prose review input drifts).

Binding mechanisms: a blank collection prop on a member is a declared state, a blank heading stays a finding, `blankShownCovered` is deleted; no word limit, the thin form is a prose layout with no capacity and long thin copy falls back to prose; specimens are built from the longest and shortest real member; `conditional` and the writer marker rule unchanged. The `data-state`-into-`structure_signature` change is its own leaf after review-capture-by-unit; the thin leaf states the sampling gap as unproven until then. No paid re-record of the components recording: if the plan finds a replayed stage the change breaks, that re-record is cut into its own leaf under N2. "A correct thin state is not a finding" is a model judgment read on review-by-template's `site-review-rerecord-by-unit` recording, unproven until then.

N3 asks, as part of the operator's verification: which walk lines become canonical (the `section-note` default, the trust-signals exception, note stacking, the prose fallback) and whether the crammed-note defect is accepted.

Dissent: none standing.

## Charting observation 2026-11-22

- Command: read `issues/open/review-by-template/review-capture-by-unit/brief.md` and `plan.md` D2, step 4, D6, D7. Identity: local operator shell. Version: framework main 154753429c.
- Result: `EXPR_STRUCTURE` moves into `_shared/libraries/page-measure.mjs`; selection takes, per page file and template pair, the smallest member set covering every `structure_signature.sections[].section` name; D6 compares `structure_signature` for unchanged renders; `REVIEW_EVIDENCE_FIELDS` includes `structure_signature`. A thin member has the same section names as a full one, so the sample can skip it.
- Interface fixed at charting (A's): a component in a declared thin state writes `data-state="<state name>"` on its section root element; a section without the attribute is in its normal state. The capture leaf reads it; the thin leaf writes it.
- Cleanup: none. Limits: review-capture-by-unit is at plan stage; its final code names are read at the capture leaf's base.

Correction 2026-11-22 (A's, after leaf reviews ../slots/leaves-review-B.md FS3, C1, C2, TS1 to TS6 and leaves-review-C.md thin-state-in-capture, thin-states-declared 1, 2):
- `EXPR_STRUCTURE` already lives in `_shared/libraries/page-measure.mjs` on main (B FS3).
- A thin section root keeps its component's own `data-section` and adds `data-state`; an empty `data-state` counts as absent (B TS4, C).
- The `_component-map.json` state field is optional; absence means no declared state, so recorded component maps stay valid (B TS3).
- The generated component code is built by `dev-build-astro` from model-facing guidance; the thin leaf owns that guidance and proves on a real build that a declared-state collection with 0 or 1 items in page data renders a root carrying the matching `data-state` (B TS1, TS2).
- The prose fallback for long thin copy is the walk's structural rule (more than one paragraph group, `SectionNote.astro`), canonical once N3 confirms it (C 2).
- Deleting `blankShownCovered` waits on page-data-by-script's removal leaf as well as its derivation leaf (C 1).

Correction 2 2026-11-22 (A's, after ../slots/final-shape-B.md D5): the real-build proof has two parts. A check script finds a built section root with the matching `data-state` wherever page data gives a declared-state collection 0 or 1 items, proven red and green on hand-written dist and page data. The generated component is read on the next build recorded under N2, stated unproven in the thin leaf.

Correction 3 2026-11-25 (A's, re-audit against main bc8ea67550 after page-data-by-script closed and N3 was supplied):
- N3 supplied 2026-11-24 (page-data-by-script/forks/signposts-2026-11-23.md, operator verbatim "n3 verified, I don't have the time to check now, but the agent over there did a good job, that's why I told you to copy the code"): every walk line N3 asked about is canonical. The `section-note` default, the trust-signals exception (a component-specific thin form), note stacking (two or more thin notes in a row close into one stack on one surface, overriding each note's composition background) and the prose fallback above one paragraph group. The crammed-note defect is removed by the prose fallback. Walk sources: Buffalo Exterminators `website/src/components/layout/SectionNote.astro`, `SectionTrustSignals.astro`, `SectionFaq.astro`, `SectionServicesGrid.astro`, `src/styles/variant.css` `section-note` (walk HEAD ceaa72a88).
- The walk's note root writes `data-section="note"`. The framework keeps the component's own `data-section` and adds `data-state`, because thin-state-in-capture landed reading section and state pairs (`_shared/libraries/page-measure.mjs` `EXPR_STRUCTURE`). Stacking selects adjacent thin roots by `data-state`, not by `data-section="note"`.
- page-data-by-script had no blank-rule removal leaf: its derivation kept `blankShownCovered` (issues/closed/page-data-by-script/page-data-derivation/design.md). This leaf deletes it at its three callers: `lib/page-data/derive.ts` `shownErrors` (website lane, write and check mode), `scripts/lib/composition/section-contract.js` `shownFieldErrors`, and `check-extracted-entries.js` (offer lane, still run by `finalize/coverage.md` Step 5). Nothing blocks the leaf.
- Declared states are read from the component map the derivation already receives (`--component-map` on `derive-page-data.ts` and `build-entry.ts`, `lib/page-data/images.ts` `componentMap`) and that `check-extracted-entries.js` takes. A run with no component map declares no state.
- `design-create-components/libraries/canonical-sections/comp-section-note.md` and `comp-section-text-units.md` verifiers cite a `_component-notes.md` thin-state rule that does not exist in the framework; they point to the new rule. `comp-section-note.md` `## Migration Note` tells composers to bind `comp-section-note` for a member set writing fewer than two items, which is the rejected per-member swap (Q3c); that line is removed.
- canonical-list-binding also changes `shownErrors`. Both edit one function with no dependency between them, so neither blocks the other.
- review-by-template's `site-review-rerecord-by-unit` closed before this leaf, so its recording holds no declared thin state. "A correct thin state is not a finding" stays unproven, read on the next recorded finished-site review after this leaf.

Correction 4 2026-11-25 (A's, after leaf review ../slots/thin-review-B.md T1 to T6 and thin-review-C.md F1 to F7):
- `blankShownCovered` also covers blank scalar shown props (`intro`, `content`, `ctaText`) in live bindings: Buffalo snapshot members, `extract-template-family` fixtures and composition-spine stages 6 and 7 fail without it, and no thin state can cover a scalar. It stops applying to collection props only; a blank collection prop is judged by the declared thin state alone, and scalar coverage is unchanged (B T1, C F1).
- One declared thin form per component, as the walk has one thin branch: an optional component map field `thin_form` whose value is `comp-section-note` (the default form) or the component's own ID (its own form, as the walk's trust signals). Absent means no thin state. The thin form renders when the component's rendered member count across its collection props (role spec kinds `collection`, `links` and `groups` in `_shared/schemas/section-shape-contract.ts`) is 0 or 1, with `data-state="empty"` or `"single"`. The library shows one thin specimen per declaring component, built from its longest and shortest real thin member (C F3, F5a).
- The collection component renders its thin form inside its own literal `data-section` root carrying `data-state`; the note card and the prose fallback are inner markup from the kit, never a nested `<section>`, so `verify-mockup-fidelity.js` and the literal `data-section` rule hold. Note-form roots also carry `data-thin-form="note"`, and the stacking rule selects that marker only, so own-form and prose-fallback thins never stack (B T2, T3, C F4).
- Ported walk code lands in `dev-build-astro/kit`: `paragraphGroups` (the walk's grouping, a list, table or quote stays with the paragraph before it and a one-question FAQ with its intro is one group) in `kit/section-content.ts`, the note card pattern and the stacking CSS. The fixture build imports this kit code (B T5).
- The thin form shows the copy: the single item's text, the heading and the intro appear inside the thin root (C F5b).
- Check mode loads no component map (`extract-template-family.ts` `main`, `check-review-edit.ts` `deriveWebsiteFindings`), so in check mode a blank collection prop is not judged, as with the projection kind; write mode and the composition gates judge it against the map (B T4, C F2).
- The composition gates that judge blank shown props read the component map they already load: `candidate-binding.js` `checkBinding` via `check-candidate-bindings.js`, and `verify-composition-coverage.js` into `section-contract.js` `shownFieldErrors` (B T4).
- The `data-state` check runs in `dev-build-astro/subroutines/phases/post-build-gate.md` on real dist (C F7).
- Owned guidance adds `dev-build-astro/subroutines/phases/component-build.md`, `kit/contracts.md` (the required-field rule) and `phases/content-extraction.md` (the required-field check) (B T4, C F6).
- The review-judgment line is a design statement, not a criterion, and the removal criterion reads live skill and script text (B T6).

Correction 5 2026-11-25 (A's, after final-shape check ../slots/thin-final-B.md N1 to N4 and thin-final-C.md R1 to R4):
- A collection prop is any role prop whose spec is a CollectionSpec object in `_shared/schemas/section-shape-contract.ts` `SECTION_SHAPE_VOCABULARY`, as `lib/page-data/derive.ts` `collectionSpec` already reads it; all seven kinds count, so process steps thin as the walk's `SectionProcessSteps.astro` does. The derivation and `section-contract.js` (which today parses only `required_fields`, `fields` and `field_roles`) read it from the role spec. `check-candidate-bindings.js` passes the section's role and the component's `thin_form` into `candidate-binding.js` `checkBinding`, because its component Props shapes are empty for `needs-creation` components (B N1, N3, C R1).
- Stacking is adjacency utilities in the kit note card pattern that `component-build.md` copies, as the walk's `SectionNote.astro` already does for its padding; no global CSS file and no install step (C R2).
- `paragraphGroups` already sits in `kit/section-content.ts` byte-equal to the walk and reaches sites through `page-assembly-finalize.md`; the leaf uses it and does not own it (C R3).
- The required-map CLIs (`extract-template-family.ts` write mode, `check-extracted-entries.js`, `check-candidate-bindings.js`) halt `INVALID_INPUT` without a component map today, which stays; "no component map declares no thin form" applies to `verify-composition-coverage.js` without a component library and to direct library calls (B N3).
- The removal criterion states behavior, not suites. A fixture whose member writes prose for a collection and passes today through collection coverage, such as `extract-template-family-fixtures/pass-template-shown-prose-member`, stays a pass by gaining a fixture component map declaring `thin_form`, never by deletion or a flipped expectation (B N2, C R4).
- Proofs added: `spine-and-normalizer-2` from framing-plus-items, and `thin-gates-baseline` (the `verify-composition-coverage.js` tests and a headless Chromium launch) (B N4).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: the rendered forms are proven on a real `build-entry.ts` build of a fixture project that imports the ported kit code, the shared stack surface in headless Chromium (`@playwright/test`, a repo dev dependency), the `data-state` check red and green by script, and the blank-collection rule by the real derivation and composition gates. The generated component is model output, read on the next recorded build. That the review judges a correct thin state as no finding is read on the next recorded finished-site review after this leaf, unproven here. A fixture that passes today through collection coverage keeps its expected outcome by declaring `thin_form` in a fixture component map, never by deletion or a flipped expectation; scalar coverage tests stay.

## Leaf architecture

Owned: `design-create-components/kit/contracts.md` `thin_form` field; `design-create-components/subroutines/build/component-construction.md` (thin form and specimen in `_component-library.html`); `design-create-components/libraries/canonical-sections/comp-section-note.md` (verifier, `## Migration Note` swap line, stacking) and `comp-section-text-units.md` (verifier); `dev-build-astro/subroutines/phases/component-build.md`, `component-library-analysis.md`, `kit/pattern-section-container.astro`, the kit note card pattern with its stacking utilities; `dev-build-astro/kit/contracts.md` and `subroutines/phases/content-extraction.md` required-field text; `binding-resolution/index.js` `blankShownCovered` (collection props excluded); the blank-collection rule in `lib/page-data/derive.ts` `shownErrors`, `extract-template-family.ts` (passing the map to it in write mode), `check-extracted-entries.js`, `design-create-compositions/scripts/lib/candidate-binding.js` `checkBinding` and `check-candidate-bindings.js` (passing the section's role and `thin_form`), `scripts/lib/composition/section-contract.js` (`loadSectionShapeContract` reading `component_props` specs, `shownFieldErrors`) and `verify-composition-coverage.js`; the extract fixtures that pass today through collection coverage, given a fixture component map declaring `thin_form`; the `data-state` check script and its step in `phases/post-build-gate.md`.

Interfaces: `_component-map.json` `<component>.thin_form`: `"comp-section-note"` or the component's own ID. Collection props are role props whose spec is a CollectionSpec object (`lib/page-data/derive.ts` `collectionSpec`), read from the role spec in every gate. The required-map CLIs keep halting `INVALID_INPUT` without a map; `verify-composition-coverage.js` without a component library and direct library calls declare no thin form. `data-state` is `empty` or `single` on the component's own root, read by `_shared/libraries/page-measure.mjs` `EXPR_STRUCTURE`; `data-thin-form="note"` marks note-form roots for stacking only.

Consumers that rely on changed state: review-capture-by-unit's selection unions section and state pairs, so thin members are sampled once components write `data-state`. `check-review-edit.ts` `deriveWebsiteFindings` runs check mode with no map, which stays valid. `finished-site-review.md` reads `_component-library.html` and `_component-map.json` unchanged. canonical-list-binding also edits `shownErrors`, with no dependency either way.

Exclusions: `conditional`, the writer marker rule and scalar shown-prop coverage. Recordings: if the plan finds a replayed stage this guidance change breaks, that re-record is cut into its own leaf.

Open for the plan: which recordings' prompts quote the changed guidance; the `data-state` check script's name.
