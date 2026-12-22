# One rule for which H3 a section takes

## Question

Q1. What makes a composition whose slice refs pass the gate derive and pass coverage, with one way to say which H3 a section takes?
Research: better-than-training, extract-template-family.ts, verify-composition-coverage.js, section-contract.js, writer-units.ts, candidate-binding.js and their git history, read and run 2026-12-17 on main 9296001e44. Slicing by eyebrow or heading prop dates from 2026-06-25 and 2026-10-07. Binding refs arrived on 2026-10-08 and the gate requires them. That turned the question from "make the build read the refs too" into "what does the old rule still do". It only stops pages.

- O1. The refs alone decide. The heading-prop rule goes from the build and from coverage. Cost: a caller that skips the gate loses the rescue of bare refs.
- O2. Refs first, heading props as fallback. Cost: both rules stay, the fallback serves only pages the gate refuses, and coverage still fails.
- O3. The gate also asks for a matching eyebrow or heading. Cost: refuses display copy that differs from the H3.
- O4. The gate refuses the shape. Cost: refuses legal pages.

### Carries

- Signposts 3a, 4a, 5a.
- issues/chart/composition-refs/forks/gate-reads-as-build.md: "Resolves" means the ref is found. It does not promise that the section's role can turn the copy into a field.

## Findings

- Merged notes and rebuttal: slots/merged/map.md. Returns: slots/map-B.md, slots/map-rebuttal-B.md (seat B, t6js).
- The coverage verifier holds a second copy of the rule, so two single-source sections also fail there.
- Coverage looks `hub#alpha` up among blocks the build never writes. A scalar prop with a fragment ref fails SECTION_FIELD_EMPTY, on an unshared source too. Without this fix the report's page moves from one stop to the next.
- A heading such as `### U-8` can get the same ID as the text on line 8. The build then drops that text. Coverage stops the page today by accident.
- Two sections with one consumer ID pass the gate and stop the build.
- An H3 no section binds, and an H3 under a scalar prop on a template, still stop the build with ORPHAN_CONTENT after the gate passes. A different rule, on unshared sources too, filed as Tamdoma/tamdoma-framework#1077.
- Standing dissent: B would keep the manifest count and key checks (M6) and named no page they catch. B would let template scalars take H3 lines (M7), which 018d88fe15 turned off on purpose.

## Charting proofs

- 2026-12-17, free, local, no identity, main 9296001e44. `bun slots/charting-cases.ts <tree>` runs the real gate, derivation (check and write) and coverage verifier on 25 small sites, the report's own page among them, each as custom and as template, on an export of main and on one with slots/charting-diff.patch. On main the gate passes and a later step stops on 32 of 50. With the change 8 are left, all ORPHAN_CONTENT. The report's page passes as custom, and a scalar body blanked by hand still fails coverage.
- Same tree with the change: 41 nearby test files, 1258 pass, 5 fail. Two failures compare with a main branch the scratch repo does not have. Three, with 13 fixtures in test:n1-content-source and test:extract-template-family, expect the old rule on pages the gate refuses. Eight other fixture commands pass.
- The patch adds 40 lines and removes 311 in 6 files, docs and tests not counted.
- Cleanup: scratch only. Limits: small written sites with an empty component map, no Astro render, no client composition.

## Taken

A's pick under Full autopilot, 2026-12-17, not operator words: O1, decided by signpost 3a and the evidence above.

1. The binding refs are the one way to say which H3 a section takes. The build stops reading `props.eyebrow` and `props.heading` for that. They are display copy.
2. A section's data key is its consumer ID in the build, coverage, the instructions and the manifest. No `<content_source>--<slug>` key is derived.
3. The coverage verifier's shared-source block goes whole: N1_SOURCE_UNRESOLVED, N1_SOURCE_MANIFEST_KEY_OVERRIDE, N1_SOURCE_CARDINALITY_MISMATCH and N1_SOURCE_DUPLICATE_BODY. `consumerCountByPage` and the manifest's shadow row go with it, because nothing else reads them.
4. When an entry holds no blocks, coverage checks a shown prop by the field of that name, whatever form its ref has. `@heading` refs keep their rule.
5. Units of the build's reader that are not headings get IDs no heading slug can equal.
6. The gate refuses two sections that resolve to one consumer ID on a page, under the existing `id-collision` rule. Canonical dataset sections are left out, as in the build.
7. Nothing is added for pages the gate refuses. No fallback and no migration of existing compositions (signpost 4a).

Rejected: O2, O3, O4 for the costs above.
