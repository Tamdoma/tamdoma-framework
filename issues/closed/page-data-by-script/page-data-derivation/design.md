# Design: page-data-derivation

## Binding decisions, verbatim

### Seed decision #826 (forks/seed-826.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#826, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #806 (forks/seed-806.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This client-review walk (2026-11-21) fixed it on the Buffalo Exterminators site. That fix becomes canonical in the framework after the operator verifies the walk's results.

seed decision from Tamdoma/tamdoma-framework#806, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #821 (forks/seed-821.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#821, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #823 (forks/seed-823.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#823, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #817 (forks/seed-817.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#817, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #834 (forks/seed-834.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#834, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #807 (forks/seed-807.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#807, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #835 (forks/seed-835.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#835, taken at import on 2026-11-23, not asked, decided by ivanjuras

### Seed decision #837 (forks/seed-837.md)

## Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

seed decision from Tamdoma/tamdoma-framework#837, taken at import on 2026-11-23, not asked, decided by ivanjuras

### Signposts of this door session (forks/signposts-2026-11-23.md, verbatim copy of issues/chart/merge-suite-truth/forks/signposts.md), A's picks

Questions binding here, verbatim:

1. Where does a fact, rule or state live? (a, recommended) One home: its earliest producer. Downstream copies are derived by script, never stored. A unit's or site's status comes from the content of the inputs it owns, never from run time or from bytes another step or worker can write. (b) Copies with sync checks. Steers #835, #800, #839, #843, #845, #860, #861.
3. Where does a contract between producer, consumer and checker live? (a, recommended) In one executable definition every side imports. For example, one build-input staleness function serves the review gate, deploy readiness and approval, and one halt rule makes every step record its own outcome, halt code included. (b) Prose with parity checks. Steers #848, #854, #861, #862, #837, #840.
5. What may a leaf add to the test suite? (a, recommended) A test exists only as a done-criterion's proof (standing design). The same leaf deletes every test the new one makes redundant, naming the test that still catches each bug. A nested whole-suite rerun is removed. A limit, timeout or wait raise is never a fix. Paid re-records are their own leaves under `by: standing` grants inside `paid_budget`. (b) Proofs as before, with no removal duty. Steers every leaf's done-criteria, and #849, #850, #851.
6. Where does a diff first meet the full suite? (a, recommended) At merge, as now. Measure merge reds on HEAD after akrogon#148 and 18669087e4 before changing anything, and chart only structural causes found on HEAD. (b) Each leaf runs the lanes its diff touches. (c) Full verify per leaf. Steers #849, #850, #851, and leaf load.
8. Scope toward live sites? (a, recommended) New walks only. No migration code. Hand fixes already made on live networks (everis www Workers and always_use_https, gill renewals, Buffalo walk files) are recorded only. (b) Migrate in-flight sites. Steers #855, #802, #803, #799, #837-#846.

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### Page data design (forks/page-data-design.md), A's pick under autopilot with its 2026-11-22 correction

` (1a, 2a, 3a, 5a, 6a binding here).
- Opening map: slots/map-merged.md (K1 row, forks and pitfalls).
- Related open chart: writer-follows-spec (writer sections per spec, #721) feeds this chart's input.

## Findings

Merged notes: slots/page-data-design-merged.md. Rebuttals: slots/page-data-design-rebuttal-B.md, -C.md. Measurements there (main's extractor on Buffalo, temp folder, 2026-11-22): 5 of 10 families pass (82 of 123 members); halts come from `applyRoleProjection` `child-listing` reading tables only and from the shown rule; the script writes typed fields and `blocks[]` for the same unit (122 of 522 sections); it stops at the first misfit; `ORPHAN_CONTENT` is only a warning. Cloudflare Workers Builds and client handover build from the repo clone without `.spec/` or `.claude/` (B rebuttal D1). The composition spine replays a recorded `dev-assemble-batch` run over the recorded `dev-extract-batch` output (stages 6 and 10).

Charting observation, 2026-11-22, A: `bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts --family pages --composition <Buffalo custom/contact.json> --members ["contact"] --writer-manifest <Buffalo writing manifest.yaml> --writer <Buffalo writing pages dir> --out <scratch temp dir>` on framework main 154753429c, Buffalo cadd0be1c, local shell, no credential. Result: `HALT: INVALID_INPUT: ... $schema must be "template-composition-v1"`; nothing written; temp dir removed. Limits: shows main's `main()` refuses `composition-v1`; CUSTOM N:1 slicing on a custom page is not observed.

## Taken

A's pick under autopilot, 2026-11-22. Proposed final shape, checked by B and C before it stands. Changes from the merged notes are marked [changed].

- Q1 (c), as typed props. The composition binding declares each section's props. One schema module holds a closed set of prop kinds: heading, lead prose, collection (from list, table or H3 units), ordered steps, trailing prose, links, quote, and prose units (an ordered list of `{heading?, content}` for multi-H3 prose such as legal bodies) [changed: prose units is a declared kind, not a catch-all]. The unit-to-prop rule for one ref feeding several props is fixed in that module: H2 to heading, paragraphs before the collection to lead prose, list or table or H3 units to the collection, paragraphs after to trailing prose; an explicit split uses a ref fragment (`parseRef`). Two collection forms in one section halt with the section named. Every writer unit lands in one declared prop or the script halts: `ORPHAN_CONTENT` becomes a halt. No `blocks[]` beside typed props. The extractor writes only through the module, so the reader trusts it: `toBlock` and `sectionParts` in `kit/section-content.ts` are deleted, not made to throw [changed]. Hero and form labels (`ctaText`, `formTitle`, `submitLabel`) have one home per prop: a composition literal or a writer ref, never both.
- Q2 (b) [changed, all three seats now agree]. Page data stays committed. One build entry command derives page data, clearing each family folder first, then runs `astro build`; every phase and gate calls it and no other build command is documented. The site's own `npm run build` stays plain `astro build` so a handed-over or Cloudflare build works without the framework. `image-prop-wiring` and media integration lookups fold into the derivation pass, so nothing edits page data after it is written.
- Q3 (a), as a second leaf after family pages. It starts with a measured run of Buffalo's 6 `composition-v1` pages (top-level `sections`, single `page`), legal pages, `mediaSource` galleries and offer data roots. `dev-extract-batch` is deleted only when no dispatch of it remains on main.
- Q4 the build always runs the derivation, and the same script in a no-write check mode runs inside `check-review-edit.ts`, which write-review-copy and the selected-page rewrite already call, whenever compositions exist. One run reports every misfit of every page with file and line, with distinct codes for copy shape (writer fixes) and binding count drift (composer fixes). The shown rule stays main's `blankShownCovered`; a member that halts under it is a named misfit, and the rule itself belongs to thin-and-geo-templates (#805).
- Q5 (a). `/thank-you` and `/form-error` come from their writer pages through the script with a fixed framework binding for the status archetype. `STATUS_COPY` stays only for `/404` and un-authored offer receipts. A planned status route with no writer page halts.
- Q6 delete `approved-page-data.js`, the `_approved/` mirror, `verify-approved-page-data-fixtures.ts`, the save in `finalize/coverage.md`, steps 3 to 5 of "Selected-page rewrite", family units in `compute-content-batch-assignments.md`, the extraction manifest and its outcome records, `dev-extract-batch` routing in `finished-site-review.md`, agent-output checks in `check-extracted-entries.js`. Repoint `page-assembly.md`, `render-paragraph-coverage` (`route-pairing.ts`, `INDEX.md`), EmDash `build-seed.ts`, `lib/route-families.ts`, `fill-local.ts`, `convert.md`, `test/offer-privacy/run-fixtures.ts` and any `verification-gates.json` gate reading `_approved/`. Keep `unit-outcomes.ts` and `batch-lane.ts` for writer units. Findings route to the writer or composer; a wrong script result goes to the framework.
- Q7 a committed Buffalo snapshot at one named commit: whole families for the families that halt today, one member for families that pass in full, plus `homepage`, `about-us`, `privacy`, `thank-you`, `form-error` [changed: merges B D3 and C rebuttal 5]. Assertions: each member yields data or a named misfit with file and line, never a silent drop; every bound writer text unit appears once in data; the fixture site build passes render coverage. A diff against Buffalo `_approved` is a report, not a gate. No paid call.
- Paid work [changed, C rebuttal 6]: the composition spine's recorded stage 10 and any model-facing component guidance change move to their own leaf behind need N2. The free leaves replace stage 6 with a script run and leave stage 10's recording alone.
- Order: family derivation, then custom and status pages, then removal, then the paid re-record.

### 2026-11-22 correction after the final-shape check (slots/page-data-design-final-B.md, -C.md)

A's corrections under autopilot. The shape above stands except:

- Q1 reader. `toBlock`, `sectionParts`, `sectionBody` and `sectionProse` stay. The #806 seed decision locks the Buffalo walk's fix (`website/src/utils/section-content.ts`, `normalizePage`, `unclaimedBlocks`) as canonical after the operator verifies the walk (need N3). A's reading of that lock: the walk's reader replaces `kit/section-content.ts` in its own leaf, which waits on N3, and the extractor still writes one home per unit, so the walk's dedupe runs on data that no longer repeats. That is a simpler-design point, not a finding against the lock, so the lock is built as written. The prose-units kind uses the same `{heading?, content}` block shape the reader already parses (C 3, B X1).
- Q2 clearing. The derivation clears only files it owns: family folders and the custom or status files of writer manifest units. `/404` and un-authored offer receipt data stay with `generate-status-pages.mjs` (B X3).
- Q4 inputs. The check runs for the website lane only. `check-review-edit.ts` finds compositions, the writer manifest and membership from the workspace layout it already reads, so `write-review-copy/SKILL.md` inputs do not change (C 4, B X4). The landing and pitch lanes skip it. #808 (one-home-per-fact) changes the same script; that chart orders its leaf after this one.
- Q6 shape readers (B X2). The switch leaf also repoints the readers of the block shape: `_shared/schemas/section-shape-contract.ts`, `dev-build-astro/scripts/generate-emdash-block-map.ts`, `render-paragraph-coverage/scripts/lib/data-extractor.ts`, `verify-composition-coverage.js`, `lib/composition/section-contract.js`, `n1-source.js`, the block self-tests in `verify-astro-architecture.js` and `test-verify/scripts/check-writing-pages.ts`. Model-facing guidance (`dev-assemble-batch/SKILL.md`, `page-assembly.md`, `page-assembly-finalize.md`, `kit/contracts.md`, `kit/pattern-page-template.astro`, `kit/README.md`, the `design-create-compositions` files) changes only in the paid switch leaf.
- Paid work (C 1). The composition spine's stage 10 recording imports `_approved/` data and calls `sectionParts`, and stage 11 builds from it. Free leaves leave stages 6, 10 and 11 on the frozen legacy input and prove the script on its own fixtures. The switch leaf swaps stages 6, 7 and 10 together and re-records stage 10 under need N2.
- Q7 proof in the free leaves is data-level: each member yields data or a named misfit with file and line, and every bound writer text unit appears once. Render coverage on the new data is the switch leaf's spine proof.
- Order: derivation, then custom and status pages; the walk-reader port (N3); then the switch (N2); then removal. The chart's handoff waits on N2 and N3.

### 2026-11-22 second correction after the implementer review (slots/leaves-review-B.md, -C.md)

A's corrections under autopilot:

- The composition spine asserts stage 6 output equals stage 10 input, and stage 10's recording imports `_approved/` paths through `page-assembly.md` guidance. So the spine swap, the guidance change to the derived path and typed props, and the pages' call to the walk reader's `normalizePage` sit in one paid leaf (N2), recorded once. `_approved/` deletion follows that leaf, so it never forces a second recording.
- The free build switch is its own leaf: the build entry command derives page data and writes it at the paths pages read today, including the `_approved/` mirror path, until the paid leaf moves the guidance; `check-extracted-entries.js` no longer runs on derived pages; `phases/content-extraction.md` runs the derivation and keeps `prep/shared-data-prepass` (it writes the meta lookup the derivation reads).
- `SECTION_SHAPE_BY_ROLE` stays as it is; the schema module is new, so its importers (`data-extractor.ts`, `generate-emdash-block-map.ts`, `verify-mockup-fidelity.js`, `scan-section-shape-alignment.ts`) do not change in the free leaves.
- `route` and `slug` come from the writer manifest `units[]`; `meta` from the meta lookup when it exists. The page map is written after the build and is not an input.
- On a first walk `write-review-copy` runs before compositions exist, so the check mode passes with no compositions and the first catch is the build entry command. Adding the check to composition finalize would change `design-create-compositions` guidance, which the spine's stage 2 recording covers; it is left out.
- `dev-extract-batch` and every reference to it go in the removal leaf, with the proofs that replay its recordings deleted as tests of removed code.

/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md

Signpost 5a here: the leaf deletes every test its new proof makes redundant and names the test that still catches each bug; it adds no nested whole-suite rerun, and a limit, timeout or wait raise is never a fix.

Proof is the extractor's own tests over the committed snapshot and hand-written negative inputs; no model call, no browser. The snapshot is test input copied once from Buffalo's working tree (`.spec/` is gitignored in Buffalo, so writer pages and compositions exist in no Buffalo commit), with the Buffalo HEAD commit and copy date recorded beside it; it is not machinery. The writer page is the oracle. A one-off diff against Buffalo `_approved` data goes in the implementation report as a reading aid, never as a gate, because that data holds the agent defects. The spine stays on its frozen recordings. Writer and checker share one rule definition: the schema module is the rule and the check mode is the same code.

### Derivation inputs (forks/derivation-inputs.md), A's pick under autopilot, 2026-11-24

Supersedes the 2026-11-22 second correction's "`SECTION_SHAPE_BY_ROLE` stays", the new schema module of Q1, Q5's generator rule, and the order and `_approved/` mirror write of forks/page-data-design.md.

` and both corrections (Q2 committed data, one build entry, site `npm run build` stays plain `astro build`; Q5 status archetype binding; clearing only owned files); forks/before-n3.md `## Taken`.
- Signposts: forks/signposts-2026-11-23.md (1a one home at the earliest producer, copies derived by script; 3a one executable definition every side imports; 4a; 5a).
- Corrections that need no question (A, applying taken decisions): the ref grammar and unit inventory stay in `_shared/libraries/binding-resolution` (`parseRef`), per signpost 3a; the snapshot leaves out the compositions `manifest.yaml` so the stem gate does not read Buffalo's stale briefs (B F7, C 6).

## Findings

Notes slots/derivation-inputs-{A,B,C}.md, merged slots/derivation-inputs-merged.md, rebuttals -rebuttal-{B,C}.md, three final-shape rounds slots/derivation-inputs-final-shape{,-2,-3}.md with checks -final-check{,-2,-3}-{B,C}.md.
- Q1: 324 of 569 Buffalo bindings, 39 of 53 (role, prop) pairs, are outside the vocabulary (B, C); `component_props` and `extractor_projection` have no production reader (B); main's `component-loader` reads 1 of 22 Buffalo components and no named item type (B, C); 0 of 569 bindings carry a kind (B).
- Q2: the `{title: <sentence>}` item is written by `splitTitleDescription`'s last line (B); Buffalo has 288 lone-link lines and 332 non-bold colon lines (B, C); 74 plain lines sit in 18 sections whose roles declare no required item field (B); four components read item members with no text branch (`SectionFaq`, `SectionTestimonials`, `SectionOfficeDirectory`, `SectionTvAppearances`) (B); `consumes_shape` passes all 35 `list-items` sections and fails 16 good `hero` sections (B).
- Q3: Buffalo's page plan has no status rows and no IA or wireframe rule plans them; only IA prose and the stale `route-facts.yaml` name them (A, B); `kit/nonindexable-archetypes.json` holds seven segments, five with no status target (B); `generate-status-pages.mjs` runs `main()` on import (B, C); `check-extracted-entries.js` reads `_secondary-units.txt`, not `family-membership.ts` (B).
- Q4: `rewriteDataFiles` runs before derive in the build entry and also rewrites offer data (B); `image-prop-wiring` Step 5 also serves the landing lane (B); no blueprint binds `media_manifest_path` or `team_data_path` (B); `review_deploy` refuses paths outside `project_root` (B, C).

## Taken

A's pick under autopilot, 2026-11-24, after three final-shape checks. Reason: signposts 1a (one home at the earliest producer) and 3a (one definition every side imports) put the kind in the vocabulary the composer's `shape` already keys, and the operator's "remove code rather than add" withdraws two checks (body check, generator halt) whose defect is removed at its producer instead.

- Q1 (a). Kind comes from `SECTION_SHAPE_VOCABULARY` by the section's `shape` and prop name. `component_props` becomes the typed prop-name-to-kind list for ref-bound props; literals pass through except image props, which come from the image fold; `extractor_projection` is deleted. `fields` take the names the snapshot binds per role (census, not a blanket rename), each with a `field_roles` entry. A ref-bound prop the role does not list halts naming section and prop; the snapshot derives with zero unknown pairs. This reverses the 11-22 correction "`SECTION_SHAPE_BY_ROLE` stays". Lands after N3. Owed in the same leaf: `adapters.test.ts`, `block-map.test.ts`, `section-field-roles.test.ts`, `generate-emdash-block-map.ts` (`SHORT_LEAVES`, `required_fields`), `label-expectations.ts`, emdash-kit seeds, block map `--check`.
- Q2. One item grammar in the derivation: bold lead, lone link `{title, href}`, leading link with trailing text, `Label: value` rows, H3 units, question pairs, quotes and office rows, the exact list fixed from a census of the snapshot's committed items before the leaf is written. Sub-field names per role are the names the walk's components read; `NARRATIVE_FIELD_PATHS_BY_ROLE` is edited with them. A role whose `required_fields` names an item sub-field halts on a line that matches no form, naming section and line; every other role writes a text item. No fallback writes a title from an unmatched line. `splitTitleDescription` is deleted with `extract-template-family.ts`'s import; `check-extracted-entries.js` keeps it until the landing lane leaves agent extraction. Collections whose components read their own members (testimonials, office directory, TV appearances: 13 Buffalo sections) get a new vocabulary role; composer rule 14 "Section shape declaration" names it in the same leaf, and the snapshot's role changes are fixture edits. No body check reads components: the walk's components render a text item as text (probe owned by the switch leaf). Gallery items take text from the grammar and image fields from the fold by position; a count mismatch halts.
- Q3. A status page is a writer manifest unit found through `units[]` by route. A route-to-kind function covering `thank-you` and `form-error` lives in a plain JS module with no side effects, imported by `generate-status-pages.mjs`, the derivation, `family-membership.ts` (which returns a `status` bucket checked for `UNIT_NO_ARTIFACT`, keeping the `generated` skip for `/404`) and `check-extracted-entries.js` (which checks status units against the fixed binding; `coverage.md` Step 4 scope names `status`). The binding writes `meta` from the meta lookup (a missing row halts naming the route), `hero`, `home`, `homeHref`, and `block` when the page has a second section; `block` becomes optional in the panel contract and `page-assembly-finalize.md` Step 8 text. `generate-status-pages.mjs` is unchanged and keeps seeding `STATUS_COPY` for unplanned routes; the STATUS_COPY narrowing leaves the build entry draft. The snapshot adds the two status page-plan rows and reruns writer prep on the copy, recorded as a fixture edit.
- Q4. The derivation clears and writes only its own unit file list. Page-data writes removed: `image-prop-wiring` Step 5 for the website lane (offer and satellite keep it; byte check stays after publish), `media-asset-integration` Steps 4, 4B, 5 and `team-data-integration` Step 5 (inputs read by the derivation if wanted; `offer-scoping/run-fixtures.ts` updated). `rewriteDataFiles`, `shared-data-prepass`, team Step 6, analytics, `rebuild.md`, deploy and handover are unchanged; derive runs after publish so it writes last. `targeted/apply-change.md` and `targeted/apply-site-annotations.md` gain optional writer and composition inputs, required only for a derived page-data target; such a round edits the source, ends through the build entry, lists the rewritten derived files in `affected_files` and `touched_files`, and the source paths in their own field. `targeted/missing-fields` is deleted for the website lane.
- Probes before handoff: `location-sanborn` `items` plus `groups` from one ref; each template member image's identity and alt (`by_page` has no reader); the image `source` value set in `kit/contracts.md` vs the validator; zero-unit extraction behaviour (B F5).
- Rejected: Q1 (d) composer kind, since a wrong kind passes Gate 12 and shows only in the browser and is a second classification beside `shape` (C dissents: one role carries several projection types; answered by the new member-item role); Q1 (b) and (c); Q2 `consumes_shape` (A's own note, measured wrong by B); Q2 Props judge via `propsMisfit` (B dissents in round 1; withdrawn after B and C showed Buffalo's `Item` types and named item types give it nothing to judge); Q3 `route-facts.yaml` locator or completeness check (C dissents; the page plan is upstream and Buffalo's copy is stale); Q3 `kit/nonindexable-archetypes.json` as status identity (C dissents; it is the wider noindex set); Q3 H1 meta fallback (C dissents; it hides a missing meta row); Q3 generator halt for root status routes (withdrawn: it adds a late halt for every form site with no planned rows and breaks offer-only runs); Q4 `rewriteDataFiles` deleted (C dissents; its offer branch and the agent-written `shared/` files have no other url rewrite) or limited (A's own note).
- Follow-ups outside this chart: nothing plans `/thank-you` and `/form-error` by script; `rewriteDataFiles` deletion once `shared/` and offer data stop being agent-written; `dev-build-emdash` `targeted/apply-change` still edits `src/data`.

### Leaf review correction, 2026-11-24 (slots/leaves-review-2-B.md, -C.md)

A's corrections under autopilot, adopting the reviewers' named fixes:

- Order, superseding forks/page-data-design.md's order and its second correction's `_approved/` mirror write: section-reader-walk-port, page-data-derivation, custom-and-status-page-data, page-data-spine-rerecord (the switch: guidance, remaining readers, spine, `content-extraction.md` running the derivation with no extraction unit, zero-unit phase advance, the `status` bucket, Step 8 text), page-data-build-entry (build entry command, post-derivation writers, hand-edit routes), remove-agent-extraction. Guidance and the extraction switch land together so no walk assembles typed-prop pages over block data (B L3, L4, C 1).
- Q5 of forks/page-data-design.md ("`STATUS_COPY` stays only for `/404` ..." and "a planned status route with no writer page halts" as a generator rule) is superseded by Q3 above. The checker's status branch and the `coverage.md` scope edit are dropped: `check-extracted-entries.js` stops running on derived pages, and `derive --check` covers status units (B L5).
- Q2 role: one new role per member set (testimonials, office directory, TV appearances), not one shared role (C 3). Rule 14 names them and the validator accepts them; no stage 2 re-record, since a model's role choice is read, not tested (B L14, C 5). `_shared/schemas/section-shape-contract.md` is deleted in the switch leaf (B L12).
- `splitTitleDescription` stays exported; only the extractor's import goes (B L6, C 4).
- Offer data stays on agent extraction and `image-prop-wiring` Step 5 in this chart; the landing lane keeps `dev-extract-batch` and `targeted/missing-fields`; removal drops website dispatches only (B L1, L2).
- Secondary (legal) units derive `{meta, content}`, the contract page assembly's prose wrapper reads today (B L13).
- The derivation leaf proves `normalizePage` over its snapshot output changes no item and no text prop (B L8); the walk port updates the reader's two byte copies (B L7).
- The census and probes of Q2 and `Probes before handoff` run at the post-N3 recheck, before handoff, and their results go into the leaf designs.

### Post-N3 recheck correction, 2026-11-24 (slots/leaves-recheck-n3-B.md, -C.md; final shape slots/derivation-inputs-final-shape-4.md; checks slots/derivation-inputs-final-check-4-B.md, -C.md)

A's picks under autopilot, on main 915c373d08 and Buffalo 6159d9942. N3 was supplied 2026-11-24. Reason: signposts 1a and 3a (one home, one definition) and the operator's "remove code rather than add". Each rule below removes a misread at the producer, so no later check has to catch it.

Grammar (page-data-derivation):
- K1. Forms, read per line in document order inside the bound writer section: bold lead with body; lone link; leading link with trailing text; `Label: value` rows; table rows; H3 units (heading plus whole body, nested list and lone-link body included; an H3 ending in `?` is a question pair in `faq`); quotes; group label (H3 or bold line) over a link list, which fills `groups[]`; office rows (link-H3 with `Label: value` paragraphs, or plain H3 over `Label: value` lines).
  - Rows: a list, table or run of paragraphs is read as `{label, value, href?}` rows only when every line in it matches `Label: value` (bold label included); `list-items` declares `label` and `value`. A list mixing line forms reads each line by its own form.
  - Tables: the header row is never an item; the first cell gives `title` (and `href` when it is a link), the second gives `content`; a table with more than two columns is a named misfit.
  - An H3 unit in `process-steps` drops a leading `N.` from its heading.
  - A quote's attribution is its last quote line, or the paragraph directly after it when the quote block holds one text line.
  - An item body that is exactly one link writes the link text as the body and the target as `href`; a body that starts with a link and holds more text is a named misfit. The derivation halts when the walk reader's `normalizeItem` would change an item it wrote, so criterion 10 holds on every site, not only the snapshot.
  - An empty collection passes unless the section's `shown` names it; `shown: items` on a `child-listing` section is satisfied by a `groups` fill. `related-links` `required_fields` becomes `items[].href`, so a plain line there halts.
  - Named misfits (halt with file and line): a plain line where `required_fields` names an item sub-field; headless list lines followed by H3 units in one collection; a group label in a section that binds no `groups`; office paragraphs with no label (contact page); tables over two columns; link-led bodies with more text. The snapshot expects exactly the Buffalo halts these give, listed in the derivation leaf's report from its first run.
- K2. Item names: `title`, `content`, `href` wherever components read through the walk reader's alias chains (first name of each chain); role sets: `faq` `question`/`answer`; testimonials `content`/`attribution`; office directory `name`/`href`/`address`/`phone`/`phoneHref`/`hours`/`rating` plus prop `outro`; TV appearances `heading`/`href`/`linkText`; rows `label`/`value`/`href`; groups `heading`/`items[]` (inner `title`/`href`/`content`); client-gallery `photos[]` `heading`/`caption` from the H3 unit and `src`/`alt`/`width`/`height`/`candidates` from the image fold. Prop renames: hero `body`->`content`, add `cta`; cta `headline`->`heading`, `content` beside `body`; body-prose `body`->`content`, add `intro`, `eyebrow`, `items[].heading`/`items[].content`; list-items add `heading`, `intro`, `content`; faq add `outro`; process-steps add `heading`, `content`, steps `title`/`content`; related-links `links`->`items`; child-listing add `heading`, `intro`, `outro`, `groups`; client-gallery `items`->`photos`, add `headline`, `subhead`. `blocks` leaves every role. TV `thumbnail` is not derived (no source on disk): an expected snapshot difference, follow-up recorded only.
- K3. One ref bound to `items` and `groups`: lines under a group label go to `groups`, headless lines to `items`.
- related-links rename consumers: page-data-derivation updates the three `section-required-fields` fixtures and `generate-emdash-block-map.ts`; page-data-spine-rerecord updates Rule 13 and `composition-validator.md` Gate 8 item 6 text. Open for the plan (page-data-derivation): whether any script reads `links` from the vocabulary for canonical related-page-routes between those two leaves.

Images:
- K4. `mediaSource` is gone (234d44fc09). custom-and-status-page-data proves `client-gallery` on the snapshot's `about-us` (four H3 units, composition `images[]` by position, count mismatch halts) in place of its `mediaSource` criterion.
- K5. The image fold reads `source_identity` from `assignment-manifest.json`, `alt` from the composition (`images[].by_page[member].alt` for templates, `images[].alt` for custom), `url`/`width`/`height`/`candidates` from `site-media-map.json`, treatment from `_component-map.json`, and writes each section's composition `images[]` (so `validateImagePropWiring` and TV `still-N` matching keep working). `by_page` already has a reader (`applyCompositionExtras`); the earlier "no reader" note was wrong. A composition image with no alt halts `IMAGE_ALT_MISSING` naming page, section and slot. The snapshot gains `site-media-map.json` and `_component-map.json`, and its six custom compositions gain `images[].alt` on 18 slots: 14 copied from Buffalo's current `src/data/pages/*.json`, the four `about-us` gallery photos written by hand, all listed as a fixture edit. page-data-spine-rerecord makes `images[].alt` required in composition guidance and the validator, updates `client-gallery.md` (`## Prop Interface`, `## Composition Example`), and makes `image-slot-assignment.ts` `assign` carry `alt` when it turns a singular `section.image` into `images[]`.
- K6. The derivation writes image `source: "composition"`; page-data-spine-rerecord drops `"site-media-map"` from `SectionImage.source` in `dev-build-astro/kit/contracts.md`.

Walk switch (page-data-spine-rerecord):
- K7. Website blueprints run the `data-extraction-prep` and `data-extraction-finalize` routes and never `phases/content-extraction.md`. The derivation runs as the last step of `data-extraction-prep`, after `prep/compute-content-batch-assignments`: the point where extraction output lands today, so `finalize/completion-check` (passes on zero units, C), `media-asset-integration`, `image-prop-wiring` Steps 5 and 6, `team-data-integration` and `finalize/coverage` read derived files unchanged and no finalize step moves. `phases/content-extraction.md` runs it for direct runs. Rejected: after `team-data-integration` (the Step 6 recheck halts on empty data, B and C) and after `site-media-publish` (C's pick; `media-asset-integration` would write page files the derivation then replaces). page-data-build-entry keeps its build-entry derivation after publish.
- K8. A zero-unit website extraction manifest keeps `blueprint` and `output_dir` with `units: []`; `advance-phase.ts` `checkManifestRule` accepts it with no generation record when the parsed manifest has `units: []`, still running the unfinished and failed checks; the phase that writes the derived files commits them at its close, proven beside `phase-close-commit.test.ts`.
- K9. Component guidance (`design-create-components/kit/contracts.md`) tells a component that reads its own item members to declare the matching new role in `consumes_shape`; `section-shape-membership-gate.test.ts` holds one passing case per new role; `componentRequiresShape` and `SHAPE_OPTIONAL_CATEGORIES` stay. No leaf runs Gate 4.7 on the snapshot.
- K10. Deleting `_shared/schemas/section-shape-contract.md` repoints `composition-validator.md` Gate 8, `lib/composition/section-contract.js` (both places) and `write-content/kit/contracts.md` to the `.ts` and drops the `componentRequiresShape` paragraph.
- K11. Criterion 2's guidance list adds `canonical-sections/comp-section-text-units.md` and `comp-section-note.md`.

Walk port (section-reader-walk-port):
- K12. The kit reader becomes Buffalo `website/src/utils/section-content.ts` at 6159d9942 (last changed 71d43ef278, no imports, a superset of the kit), copied unchanged except `Surface`, which widens to `string` (`surfaceStyle` already builds CSS variables from any name). `toBlock` and `sectionParts` stay; no-drop and no-double-render are asserted through `normalizePage`, `unclaimedBlocks`, `remainingBlocks` and `blocksMarkdown`. The two byte copies the draft names are updated; the copy under `schema-spine/recordings/worker/output` is recorded output and stays. The double-rendered input is `services-grid` copied from Buffalo `27035ebad:website/src/data/home/kenmore.json`.

Build entry (page-data-build-entry):
- K13. `verify-image-prop-wiring-fixtures.js` runs `verify-composition-coverage.js` image gates, which stay; its website fixtures move to typed-prop data instead of being deleted. The `apply-change-routes.test.ts` open question is closed: it replays no `dev-build-astro` recording.

Dissent: none standing. B and C differed on K7 placement; A took neither's first pick, for the reason above, using C's named alternative. C's optional fold inputs (K5) were rejected for B's snapshot files: one input set, no second mode.

### Final leaf review correction, 2026-11-24 (slots/leaves-final-review-B.md, -C.md), A's picks under autopilot

- M1 (B R1, C 1): `related-links` `required_fields` is `items`, a rename only. The role's item sub-field declaration marks `href` required, and only the derivation reads that mark. K1's named misfit reads "a plain line where the role's item declaration requires `href`". `requiredSectionFieldErrors` and `generate-emdash-block-map.ts` `roleFields` stay unchanged. `lib/composition/constants.js` `DATASOURCE_OWNED_DEFINING_PROPS` `related-links` becomes `['items']` in page-data-derivation. Rejected: teaching `requiredSectionFieldErrors` dotted paths (C), which adds reader code for a name the rename makes unneeded.
- M2 (B R2, C 2): the image fold, template and custom, writes `image` equal to `images[0]` when a section has exactly one image and no `image` when it has more, as `validateImagePropWiring` and `dev-build-astro/kit/contracts.md` `### SectionImage normalization` require.
- M3 (C 2): the derivation CLI adds `--site-media-map` and `--component-map`, both required when it writes. Check mode writes nothing, runs no image fold and reads neither, so `check-review-edit.ts` works before `phases/site-media-map` has run.
- M4 (C 3): page-data-spine-rerecord adds `meta_mapping_path` to the `development-data-extraction-prep` phase `inputs:` in the three website blueprints, so `prep/shared-data-prepass` writes `meta-lookup.json` before the derivation. The derivation reads `site-media-map.json` without checking `public/media/` bytes, which `site-media-publish` checks later in `data-extraction-finalize`. B saw a meta lookup in Buffalo's prep output, but how it was bound there was not traced. The blueprint text is the contract.
- M5 (B R3): the derivation's expected snapshot halts are named: `service-pages/cockroaches-east-aurora-ny.md:89` (plain lines where `href` is required, two sections), `location-pages/lancaster.md:27` (group labels with no `groups` binding), `service-pages/wasps.md:45` (table over two columns), `location-pages/gasport.md:30` (link-led body with more text). Custom: `core-pages/contact.md:32` (unlabeled office paragraphs) and `core-pages/homepage.md:29` (headless list then H3 unit). Each one halts with its code. Any other halt is checked against its writer line in review.
- M6 (B R4, C 4): criterion numbers follow the brief. The selftests and reader template lanes are page-data-derivation criterion 10. K1's "criterion 10" is brief criterion 11.
- M7 (C 5): removing the `finalize/coverage.md` mirror write belongs to remove-agent-extraction criterion 1 only.
- M8 (B M1, C M1, focused check 2026-11-24): page-data-derivation criterion 1 also names `verify-canonical-data-source-fixtures.js` and its `fail-props-owned-links` fixture. The fixture supplies `props.items` and the assertion reads `"items"`.
- M9 (B M3): page-data-derivation criterion 10 names `hooks/tests/website-writer-context.test.ts`. Its `extractFamily` call passes the two fold files.
- M10 (C M5): the snapshot sample of `service-location` includes `cockroaches-east-aurora-ny` and `wasps`. The `cockroaches-east-aurora-ny.md:89` halt is one `services-grid` section holding plain lines where `href` is required.

## Leaf architecture

Owned: `dev-build-astro/scripts/extract-template-family.ts`, `scripts/verify-extract-template-family-fixtures.ts` and its goldens under `test/extract-template-family-fixtures/`, `_shared/schemas/section-shape-contract.ts` and the files criterion 1 names, `lib/composition/section-contract.js` (`NARRATIVE_FIELD_PATHS_BY_ROLE`; `splitTitleDescription` stays exported) and `n1-source.js` where the extractor needs them, the template lane of `verify-composition-coverage.js` and `check-extracted-entries.js` where criterion 10 needs them, the selftests in criterion 10, the website lane of `write-review-copy/scripts/check-review-edit.ts`, the three `section-required-fields` related-links fixtures, the Buffalo snapshot fixture (with `site-media-map.json` and `_component-map.json`) and its tests. The image fold and the `normalizeItem` halt import the kit reader from section-reader-walk-port. The ref grammar stays in `_shared/libraries/binding-resolution` (`parseRef`).

Interfaces: the extractor keeps `--family --composition --members --writer-manifest --writer --out [--meta-lookup]` and adds `--site-media-map` and `--component-map` (required when it writes) and a no-write check mode that runs no image fold. `check-review-edit.ts` keeps `<lane> <target> <before.json> [--units]` and finds compositions, writer manifest and membership from the workspace layout. Members come from main's `_shared/scripts/family-membership.ts check --compositions --writer-manifest --secondary`.

Consumers: `check-review-edit.ts` exit is the structure check of write-review-copy and of "Selected-page rewrite" step 2 in `.claude/workflow/orchestrator/parallel.md`; a new non-zero exit stops those runs, which is the intended earlier catch. On a first walk compositions do not exist at copy review, so the first catch is the build entry command (page-data-build-entry). Open for the plan: how the check maps a reviewed unit to its composition when a page type has several template files.

Script readers of the `related-links` `links` name (`constants.js` `DATASOURCE_OWNED_DEFINING_PROPS` via `verify-composition-coverage.js` `checkDataSourceOwnedProps`, the `section-required-fields` fixtures, `generate-emdash-block-map.ts`) rename here; guidance text (Rule 13, Gate 8 item 6) renames in page-data-spine-rerecord, and no walk runs between them.

Shown rule: main's `blankShownCovered` stays; a member it halts is a named misfit (owner: thin-and-geo-templates, #805).

Exclusions: build wiring (page-data-build-entry); custom, legal, status and offer pages (custom-and-status-page-data); the kit reader (section-reader-walk-port); model-facing guidance including composer rule 14 naming the new role, and the spine (page-data-spine-rerecord); deletions (remove-agent-extraction). Until page-data-spine-rerecord lands, a composer still writes `list-items` for testimonials; no walk runs in that window. Open for the plan: whether a recording-based test (`declared-surfaces/recordings/components`, `context-delivery/recordings/new-site`, `shape-inline-trace`) reads the vocabulary's current bytes; if one does, the vocabulary edit moves to page-data-spine-rerecord.
