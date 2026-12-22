# Design: gate-reads-as-build

## Binding decisions, verbatim

### Signposts (issues/chart/composition-refs/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-16, not operator words: 1a 2a 3a 4a 5a.

1a by the evidence in #1073's own related-reports line. 2a by speed (standing value). 3a by the operator's words quoted in Q3. 4a by the settled 2026-12-15 pick. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a two charts deciding one review loop apart; 2a a small settled fix waiting behind open decisions; 3a a guard stacked on a silent loss; 4a live access and reopened decisions; 5a slow runs that pass by count.

Nothing dropped.

### gate-reads-as-build (issues/chart/composition-refs/forks/gate-reads-as-build.md `## Taken`)

A's pick under Full autopilot, 2026-12-16, not operator words: O1, decided by signpost 3a and the evidence above.

1. The gate (`check-candidate-bindings.js`) reads `manifest.yaml` under its content root when there is one, with the shared `loadWriterManifest`.
2. A composition finds its writer page by the key the build uses, the manifest's unit_id: each entry of `pages[]` for a template, and the composition's `slug`, else its file name, for a single page. When the manifest lists no such page, today's lookup stays as it is. Known routes and anchors stay as they are.
3. For a page the manifest lists, each ref, list elements included, must also resolve in the build's own reader (`parseWriterSections`, same body and line offset) through the shared `resolveRefTargets`. A miss is the existing `unresolved-ref`, or `n1-unresolved` on a shared source. No new rule name.
4. Pages without a manifest entry keep today's check. That covers landing pages, whose unit refs stay legal. A website without a manifest already stops in Gate 0 and in the build.
5. The build's reader keeps a leading number in a heading slug, like every other slug maker.
6. The composition contract says which fragments a website ref may name.

"Resolves" means the ref is found. It does not promise that the section's role can turn the copy into a field.

Rejected: O2, O3, O4 for the costs above.

### Standing design

/home/ivan/.akrogon/releases/4ee72b8ada7468c83b141fcc4ab66591c9bea55c/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the results are locked. The tried form is issues/chart/composition-refs/slots/charting-diff.patch, and an equal simpler form may replace it. issues/chart/composition-refs/slots/charting-cases.ts holds the small sites for criteria 1 to 4. Run as `bun charting-cases.ts <repo root>`, it prints the exit of the gate and of the build for each. It writes only to a temporary folder. Recorded runs of it, before and after, are enough proof for criteria 2 to 4. Its `shared-source` case stays gate 0, build 1: that is Tamdoma/tamdoma-framework#1075.

Keep one small step in a kept test that already runs the gate, for criterion 1: a site with a manifest, a `#list-N` ref, gate exit 1. Keep reason: a later edit to either reader can let the gate pass refs the build cannot find while every kept test stays green, because no kept gate test uses a writer manifest and a ref the build lacks. Criterion 5 is the existing kept tests and fixture commands (`test:action-check`, `test:check-extracted-entries`, landing-label-coverage, landing-composition), unchanged. Add no test file and run no full test suite while building.

## Leaf architecture

Owned surfaces, under `.claude/skills/`:
- `design-create-compositions/scripts/check-candidate-bindings.js`: page discovery in `main`, `compositionPages`, `readCompositionDir`, the call to `checkBinding`, `parseFrontmatter` (line offset) and the header comment.
- `design-create-compositions/scripts/lib/candidate-binding.js`, `checkBinding`: where a ref is marked dangling. One more option carries the build's units.
- `dev-build-astro/scripts/lib/page-data/writer-units.ts`, `unitize`: the heading slug.
- `design-create-compositions/kit/contracts.md`: the candidate binding shape line, its `props` bullet and validation rule 21. All three say `#<h3-slug>` today. On an unshared source any heading's slug works, and on a shared source the slice must be a unique H3. State the rule once in the `props` bullet and keep the other two in line with it.
- One kept test step, as above, and its `.claude/test-growth/` reason if the test file grows.

Reused as they are:
- `loadWriterManifest` in `_shared/scripts/family-membership.ts`. It has an `import.meta.main` guard. The build's `discoverPages` picks a page by unit_id, and `loadCompositions` in the same file shows the slug or file name rule for single pages.
- `parseWriterSections(body, lineOffset)`, given the body after the metadata cut, as `derivePage` gives it.
- `resolveRefTargets` in `_shared/libraries/binding-resolution/index.js`. Both sides already use it.

Consumers of the changed state:
- `checkBinding` is also called by `dev-build-astro/scripts/check-extracted-entries.js` for landing pages. It passes no build units, so nothing changes there.
- The heading slug of a writer unit is read by `resolveRefTargets`, `sliceRefTargets` and the unit `container` links. The printed step titles lose their number in `item-grammar.ts` and stay as they are.
- `landing-label-coverage.test.ts` and `thin-composition-gates.test.ts` start the gate with `node`, which cannot load `.ts` modules that use `import`. They use no manifest. Load the two `.ts` modules only when a manifest exists, as the file already does for its other `.ts` modules.
- A page with the same section marker twice makes `parseWriterSections` throw. The build refuses that page today. The gate may stop on the same error.

Exclusions:
- Which H3 a section of a shared source takes: Tamdoma/tamdoma-framework#1075.
- Whether a found ref fills the section's fields. The build's other checks own that.
- The ids the gate gives its own units and prints in `EVIDENCE` lines.
- `hero-check.js`, and existing composition maps.
