# Coverage metadata

## Question
Q1: Render coverage reports image and treatment metadata as missing copy. How does it stop?
- Add the metadata keys to the skip list (A,C).
- Check only content-owned visible fields (B).

### Carries
- A negative fixture with real body text removed must still fail (B).

## Findings
- The skip list at `data-extractor.ts:158-165` lacks image and treatment metadata, and typed values bypass MIN_PROSE_CHARS (C).
- A key list must grow with every new metadata key, and a missed key shows up as a false report again (A). A content-owned field rule needs the extractor to know which fields are content (B).
- Label and body: `blocks[].content` keeps the colon while the component renders separate elements (C). A real fixture must prove it (B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md) R3.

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
