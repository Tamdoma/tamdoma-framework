# Gate reads as the build reads

## Question

Q1. What makes every content ref that passes the composition gate resolve in the page-data build?
Research: better-than-training, candidate-binding.js, check-candidate-bindings.js, writer-units.ts, binding-resolution/index.js and extract-template-family.ts, read and run 2026-12-16. The resolver is already shared. The two sides differ in the units they number, in how they slug "1. Hello" and in which writer file they open. That turned the question from "which id scheme" into "does the gate read the page as the build does".

- O1. The gate looks each ref up a second time with the build's own reader, on the page the build will open. Cost: a second lookup per ref and one manifest read.
- O2. One inventory for both sides. Cost: a large rewrite. The gate needs links, images, captions and prices, the build needs quotes, group labels and lines.
- O3. The gate checks the written form of a ref. Cost: a second rule to keep in step. "List 1" is a legal heading, and numbered headings still pass and fail later.
- O4. The build learns the gate's ids. Cost: makes a private id scheme public.

### Carries

- Signposts 3a, 4a, 5a.

## Findings

- Merged notes, rebuttal and both final checks: slots/merged/map.md. Returns: slots/map-B.md, slots/map-rebuttal-B.md, slots/map-final-check-1-B.md, slots/map-final-check-2-B.md (seat B, t6h3).
- Leaf review 1 (slots/merged/leaf-review-1.md) replaced page choice by route with page choice by unit_id, before handoff.
- No author instruction teaches `#list-N`. The gate's EVIDENCE lines print those ids and nothing says they are not refs. What the reported run's composer saw is unknown.
- Every slug maker keeps a leading number except writer-units.ts.
- A shared source whose sections bind different H3 refs can still stop the build with `N1_SOURCE_UNRESOLVED`. A different rule, filed as Tamdoma/tamdoma-framework#1075.
- Standing dissent: none.

## Charting proofs

- 2026-12-16, free, local, no identity, main 36a8a264a5. `bun slots/charting-cases.ts <tree>` runs the real gate and the real `extract-template-family.ts --check` on 22 small sites, on an export of main and on one with slots/charting-diff.patch. On main the gate passes and the build stops on 10, and the gate refuses 3 good pages. With the change both agree on 21. The last is #1075.
- Same trees: 431 nearby kept tests and six fixture commands (action-check, composition-rules, hero-check, extract-template-family, n1-content-source, check-extracted-entries) pass with the change and no test edited.
- Cleanup: scratch only. Limits: local client composition maps hold no bindings, so no real map replays this.

## Taken

A's pick under Full autopilot, 2026-12-16, not operator words: O1, decided by signpost 3a and the evidence above.

1. The gate (`check-candidate-bindings.js`) reads `manifest.yaml` under its content root when there is one, with the shared `loadWriterManifest`.
2. A composition finds its writer page by the key the build uses, the manifest's unit_id: each entry of `pages[]` for a template, and the composition's `slug`, else its file name, for a single page. When the manifest lists no such page, today's lookup stays as it is. Known routes and anchors stay as they are.
3. For a page the manifest lists, each ref, list elements included, must also resolve in the build's own reader (`parseWriterSections`, same body and line offset) through the shared `resolveRefTargets`. A miss is the existing `unresolved-ref`, or `n1-unresolved` on a shared source. No new rule name.
4. Pages without a manifest entry keep today's check. That covers landing pages, whose unit refs stay legal. A website without a manifest already stops in Gate 0 and in the build.
5. The build's reader keeps a leading number in a heading slug, like every other slug maker.
6. The composition contract says which fragments a website ref may name.

"Resolves" means the ref is found. It does not promise that the section's role can turn the copy into a field.

Rejected: O2, O3, O4 for the costs above.
