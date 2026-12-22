# Design: refs-pick-slices

## Binding decisions, verbatim

### Signposts (issues/chart/slice-refs/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-16, not operator words: 1a 2a 3a 4a 5a.

1a by the evidence in #1073's own related-reports line. 2a by speed (standing value). 3a by the operator's words quoted in Q3. 4a by the settled 2026-12-15 pick. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a two charts deciding one review loop apart; 2a a small settled fix waiting behind open decisions; 3a a guard stacked on a silent loss; 4a live access and reopened decisions; 5a slow runs that pass by count.

Nothing dropped.

What they mean here: 3a, fix the rule behind the report and prefer removing a rule or a second copy over adding a guard. 4a, new runs only, no retrofit of existing consumers. 5a, steps in kept tests and recorded runs of the real command on small inputs. 1a and 2a order other charts and do not bind this leaf.

### one-slice-rule (issues/chart/slice-refs/forks/one-slice-rule.md `## Taken`)

A's pick under Full autopilot, 2026-12-17, not operator words: O1, decided by signpost 3a and the evidence above.

1. The binding refs are the one way to say which H3 a section takes. The build stops reading `props.eyebrow` and `props.heading` for that. They are display copy.
2. A section's data key is its consumer ID in the build, coverage, the instructions and the manifest. No `<content_source>--<slug>` key is derived.
3. The coverage verifier's shared-source block goes whole: N1_SOURCE_UNRESOLVED, N1_SOURCE_MANIFEST_KEY_OVERRIDE, N1_SOURCE_CARDINALITY_MISMATCH and N1_SOURCE_DUPLICATE_BODY. `consumerCountByPage` and the manifest's shadow row go with it, because nothing else reads them.
4. When an entry holds no blocks, coverage checks a shown prop by the field of that name, whatever form its ref has. `@heading` refs keep their rule.
5. Units of the build's reader that are not headings get IDs no heading slug can equal.
6. The gate refuses two sections that resolve to one consumer ID on a page, under the existing `id-collision` rule. Canonical dataset sections are left out, as in the build.
7. Nothing is added for pages the gate refuses. No fallback and no migration of existing compositions (signpost 4a).

Rejected: O2, O3, O4 for the costs above.

(O2: refs first, heading props as fallback. O3: the gate also asks for a matching eyebrow or heading. O4: the gate refuses the shape.)

### Standing design

/home/ivan/.akrogon/releases/4ee72b8ada7468c83b141fcc4ab66591c9bea55c/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the results are locked. The chart's `slots/` files are not in git, so a worktree does not hold them. Read them by full path in the registered checkout, where they stay after the handoff. The tried form is /home/ivan/Work/infra/tamdoma/framework/issues/chart/slice-refs/slots/charting-diff.patch, product code only, 40 lines added and 311 removed. An equal or simpler form may replace it. /home/ivan/Work/infra/tamdoma/framework/issues/chart/slice-refs/slots/charting-cases.ts holds the small sites for criteria 1 to 8. Run as `bun /home/ivan/Work/infra/tamdoma/framework/issues/chart/slice-refs/slots/charting-cases.ts <worktree root> -v`, it prints the exit of the gate, the build and coverage for each site as custom and as template, and the written sections. It writes only to a temporary folder. Recorded runs of it, before and after, prove criteria 1 to 8. `report-exact` as custom is the page in #1075, with shape `hero`, scalar `body` and a plain `Extra` line. For the custom `scalar-unshared` sites it also blanks the written `body`, leaves the binding alone and runs coverage again, which must print `SECTION_FIELD_EMPTY`. A few of its sites stay `gate=0` with a build stop after the change, all `ORPHAN_CONTENT`: that is Tamdoma/tamdoma-framework#1077. Criterion 9 is read by the reviewing seat, with a search for `N1_SOURCE_`, `consumerCountByPage`, `customN1MatchHeadings` and `<content_source>--` as its aid.

Kept tests. Reuse before adding:
- `pass-template-shared-source-slices` and the `one shared source slices into two consumer sections` test in buffalo-pages.test.ts already bind refs. Taking their eyebrows out makes both turn red if a heading-prop rule ever returns. In the buffalo-pages case also set the section-level `consumer` to `service-body` and `intro-again`, the IDs its bindings use. Without them the declared authority does not resolve to those IDs.
- At most one new step in a kept test that already runs coverage, for criteria 5 and 6 together: a section whose scalar `body` binds the slice of a heading that looks like a line ID. Keep reason: a later edit to the reader or to coverage can drop copy or refuse a filled page while every kept test stays green, because no kept test binds a scalar to a heading slice and runs coverage.
- At most one new step in a kept test that already runs the gate, for criterion 7. Keep reason: the build stops after the design step has passed, and no kept gate test holds two sections with one consumer ID.
Add no test file. Run no full test suite while building.

## Leaf architecture

Owned surfaces, under `.claude/skills/`:
- `dev-build-astro/scripts/extract-template-family.ts`: `resolveSharedSourceSlices`, `sliceRefTargets`, the slice part of `effectiveBindingProps`, `sourceConsumers` and the derived consumer ID in `derivePage`. Keep the image-literal filter in `effectiveBindingProps`, the `referenced` set, the orphan sweep and `CONSUMER_ID_COLLISION`.
- `dev-build-astro/scripts/verify-composition-coverage.js`: `selectExpectedCustomKey`, `buildSourceKeyIndex`, `manifestConsumerCountForPage`, `checkN1DuplicateBodies` and the template pre-pass that feeds them. `expectedCustomSectionKey` keeps the consumer ID and today's `canonicalDataKey` lookup for a section without its own `consumer`.
- `dev-build-astro/scripts/lib/composition/n1-source.js`: only `slugifyN1Heading` and what it calls stay. `section-contract.js` and `writer-units.ts` and `candidate-binding.js` import it.
- `dev-build-astro/scripts/lib/composition/section-contract.js`, `propTargetedProps`.
- `dev-build-astro/scripts/lib/page-data/writer-units.ts`, `unitize`: the `id` and `localId` of paragraph, list, table, table-part and quote units. The tried form starts them with `@u-`. A heading slug holds only letters, digits and hyphens.
- `design-create-compositions/scripts/check-candidate-bindings.js`: the `id-collision` check on active sections, and the header comment, both where it defines that rule and where it says a sliced section never offers `#<writer section id>`. The anchor code itself is right and stays.
- Instructions that state the old rule:
  - `dev-build-astro/kit/contracts.md`: the `sectionId` row, the section that names the data key (manifest use, section key derivation for custom and template pages, consumer ID resolution, the derived key, its three matching steps and its example) and the worked example's "No N>1 derived key is needed".
  - `dev-build-astro/subroutines/phases/content-extraction.md`: the CUSTOM N:1 bullet in Mode A step 3, the sentence on slice derivation in 3b, and step 9.
  - `dev-build-astro/subroutines/phases/page-assembly.md`: "Structured data consumption" for custom pages and for Named Template Types, the template step that names the authoritative section data key, and the TypeScript section-map example, which says its keys come from headings. Each key is the consumer ID: the `consumer` field, else the bare source ID.
  - `dev-build-astro/subroutines/finalize/coverage.md`: the `hero--<derived>` slice key in the hero lookup.
  - `design-create-compositions/subroutines/finalize/composition-validator.md`: Gate 7 (the consumer ID definition, step 2, which gives a 1:1 source's row the source ID even when the section sets `consumer`, step 3, the `hub-content` example row, the two N=1 and N:1 rules) and Gate 12: the `id-collision` definition, and any line there saying that a sliced section never offers the writer section ID as an anchor. It does when that ID is its consumer ID, as in criterion 4.
  - `design-create-compositions/kit/contracts.md`: the `consumer` field and the `consumer_id` bullet.
- Tests and fixtures that expect the old rule. Every one uses sections with no binding, or a bare ref on a shared source, and the gate refuses both:
  - `dev-build-astro/test/n1-content-source-fixtures/`: `fail-n1-derived-key-collision`, `fail-n1-duplicate-body-strict`, `fail-n1-manifest-cardinality`, `fail-n1-manifest-override`, `fail-n1-missing-derived-key`, `fail-shared-source-combined-unresolved`, `pass-combined-shared-slice`, `pass-n1-derived-keys`, `pass-n1-duplicate-body-nonstrict`, `pass-n1-heading-fallback`. The other five stay. `pass-props-only-consumer-count` carries a `consumerCountByPage` to take out.
  - `dev-build-astro/test/extract-template-family-fixtures/`: `fail-template-shared-source-collision`, `fail-template-shared-source-unresolved`, `pass-template-shared-source-whole-source`.
  - `.claude/hooks/tests/template-shared-source.test.ts`: its two fail cases. The pass case stays.
  - `dev-build-astro/test/buffalo-pages.test.ts`: `a shared source no heading matches halts N1_SOURCE_UNRESOLVED`, and the header line that names the halt.
  Delete them as false expectations. Their refusals live on in the kept gate tests: composition-spine.test.ts (`n1-unresolved` on a bare shared ref) and the `fail-n1-overlap` fixture of check-extracted-entries.

Consumers of the changed state:
- The unit IDs are read by `resolveRefTargets`, `derive.ts`, the orphan sweep and the unit `container` links, all by equality. `check-candidate-bindings.js` passes the same units to `checkBinding` as `buildUnits`. Nothing parses the `u-` form.
- `propTargetedProps` also serves `propsOnlyFieldErrors` and the `--check` path of `extract-template-family.ts`. Entries with blocks, the offer lane's, keep block lookup.
- `normalizePage` and page assembly read entries by the stored key, so they follow the consumer ID without a change.
- `canonicalDataKey` is still read by coverage and the TypeScript data module rule in content-extraction.md. Both stay.

Exclusions:
- A page the gate passes and the build stops with `ORPHAN_CONTENT`: Tamdoma/tamdoma-framework#1077.
- `check-extracted-entries.js` and the files it checks. Offer pages never reach this build, and their checker already reads slices from refs and keys entries by consumer ID. Two shared places still change for both lanes: Mode A in content-extraction.md, which offer extraction follows, now states the rule that checker enforces, and the gate's `id-collision` check also runs with `--landing-census`. Nothing else about offers changes.
- Existing consumers' compositions.

## Held disagreements

- Not a decision, the decision stands. Against decision 3: keep the manifest count and key checks, since they look at facts that do not depend on heading props. Raised by seat B, issues/chart/slice-refs, batch map. Asked for a page only they catch, B named none. Decided by A under autopilot on 2026-12-17: the count is written by the composer about itself and nothing else reads it.
- Not a decision, the decision stands. Against decision 3: the duplicate-body check stops a page that ships lost copy. Raised by seat B, batch map-rebuttal. The page is the `### U-8` case. Decided by A under autopilot on 2026-12-17: decision 5 removes the loss itself, shown by the `heading-like-line-id` sites.
