# Design: coverage-roles

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Coverage metadata (Q1: render coverage reports image and treatment metadata as missing copy. How does it stop?)
Verbatim from [coverage-metadata](../../../../chart/check-accuracy/forks/coverage-metadata.md) `## Taken`:

1. Neither listed option. Render coverage builds one expected-copy projection from three existing sources (A,B):
   1. the copy-role paths of the section vocabulary in `_shared/schemas/section-shape-contract.ts`, where each field path gains a role (copy, link, asset, structure),
   2. the component-specific rendered props the composition records as shown in its bindings (`page-composition.md:129`, `:133`, `:137`, `:146`, `:153`),
   3. the secondary prose path (`data-extractor.ts:127`).
2. A data field covered by none of these and not classed as link, asset or structure is reported as unclassified by name. It never drops out of coverage silently (B R3).
3. Label and body: both pieces and their relation are kept, and the producer's split rendering is accepted. No global punctuation removal and no word-bag match (B).
4. Short visible typed values stay checked (`matcher.ts:8`) (B).
5. The role registry is shared owner D3: check-extracted-entries (#288) reads the same roles (A,B).
6. Rejected: growing the skip list (A,B), A's image-only shape rule (the asset-role subset of item 1.1), and treating the vocabulary's `fields` alone as the visible set (B R3: `section-shape-contract.ts:115` omits props its own `component_props` at `:119` lists).

Dissent: none open.

### Other check-accuracy decisions
Excluded: owned by the sibling leaves meta-summary-table, template-faq-headings, schema-guide-types, font-variables, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, component-loader, gate-anchors-labels, media-identity, fidelity-wrapper-root, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the recorded composition spine (`.claude/hooks/tests/fixtures/composition-spine/recordings/`): stage 6 extraction (`stage-6/output/page-data/services/plumbing.json`, which carries an image), stage 10 assembly and the real stage 11 Astro build, run through render coverage as the spine's stage 12 does. Each stage records its `claude -p` session, model and revision in its `meta.json`.
- Synthetic, labelled: treatment metadata children, the split label and body, noncanonical shown props and secondary prose deletion, each as a variation of the recorded page-data.
- Proof runs the real render coverage entry (`run-coverage.ts --handoff`) on those inputs, extending its fixture runner (`render-paragraph-coverage/scripts/verify-fixtures.ts`), or an existing Bun test with temporary inputs where the fixture interface cannot carry a composition. No new runner (A,B: F1).
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/_shared/schemas/section-shape-contract.ts` (a role per field path), `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` (the expected-copy projection), the coverage context, caller and report in the same library (`lib/types.ts` `CoverageContext`, `lib/handoff.ts`, `lib/coverage-core.ts`) so the composition reaches the extractor and an unclassified field fails the run (A,B: [B leaf review](../../../../chart/check-accuracy/slots/leaf-review-B.md) F1), `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` and `normalizer.ts` only for the label and body relation, and their fixtures under `render-paragraph-coverage/kit/fixtures/`.

Literal interfaces: the vocabulary entry fields `fields` and `component_props`, the composition binding `binding.shown` and `binding.props`, and the `SectionImage` shape `{slot, src, alt, source, treatment?}` (`dev-build-astro/kit/contracts.md`).

States and their consumers:
- Field role on each vocabulary path. Consumers: the coverage projection here, and the extracted-entries check (`check-extracted-entries.js` `collectValues`), which the extracted-entries leaf changes to read it.
- Unclassified field finding. Consumer: the coverage report and its halt log.
- Existing readers of the vocabulary (`section-contract.js` narrative purity, `extract-template-family.ts`, `generate-emdash-block-map.ts`) must keep working with the added role. Open for the plan: the role's representation so those readers need no change.

Exclusions: component Props loading (component-loader), extracted-entries findings (extracted-entries), the bold lead-in extraction (template-faq-headings).

Dependencies: none. The extracted-entries leaf depends on this one.

Composition source (A,B: F1): render coverage reads the composition maps from the producer handoff it already loads (`handoff.ts:27-28`), the `composition_maps_path` input the build consumed (`dev-build-astro/SKILL.md:47`). When that input is absent the run halts `MISSING_INPUT` naming it. The composition is never found by searching the filesystem.

Open for the plan:
- How the label and body relation is matched without a global punctuation strip.
