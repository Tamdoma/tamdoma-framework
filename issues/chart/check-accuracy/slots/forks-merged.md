# Merged fork map: check-accuracy

From [forks-map-A](forks-map-A.md) and [forks-map-B](forks-map-B.md), both blind, at 916a0e59b. Tags name the slots whose own map holds the line.

## System view (A,B)
The targets are right: correct producer output passes, a planted defect fails. The sensors are wrong. They infer content, dependencies, anchors, files and roots from key names, regexes, attribute names or the wrong path base instead of from the producer's contract (A,B). Each false reading feeds a waiver, a hand edit or a scratch workaround, and the resulting alarm fatigue lets real defects through. #270 runs the other way: absent evidence reads as a negative result (A,B). Rules for every leaf: fix the sensor at the one existing shape authority instead of retiring the check or adding a registry (B), missing required evidence fails and valid empty scope passes (A,B), and each repaired boundary has one real producer-to-reader good case, with synthetic variations labelled (B, cross-chart rules in sysmap-merged).

## Shared owners
- D1 component loader (A,B): one state- and root-aware loader for #276 and #288 (`check-candidate-bindings.js:274`, `check-extracted-entries.js:508`), resolving from the project root.
- D2 writer inventory (B): one role-aware writer inventory for #278 and #288 (`candidate-binding.js:145`, `:187`, `check-extracted-entries.js:552`).
- D3 content roles (B, A adopts over its image-only rule): field roles (copy, link, asset, structure) on the paths in `_shared/schemas/section-shape-contract.ts`, the registry that `section-contract.js:94` already requires roles to register in. #242 and #288 read the roles from there.

## Per seed
- #242 (B pick, A adopts): render coverage reads the copy-role paths from D3 and compares their display semantics with the rendered text, label and body kept together. A's O3 (skip any `SectionImage` subtree) is the asset-role subset. A growing key list is rejected (A,B).
- #265 (disagreement): A picks a bounded resolver that checks the union of every declaration of each custom property in the scanned file, so no cascade, state or viewport model is needed, and an unresolvable `var()` halts by name. B picks browser-computed families. A's evidence: `page-measure.mjs` reads only `document.fonts` (:69-71, :721, :750), and finalize runs no browser (`variant-assembler.md:192`). A computed snapshot also misses families used only in other states, which B notes.
- #270 (A,B): both callers use `assetsDirectoryFor` (`deploy-core.ts:409`). A missing required build root is a named failure, and zero HTML stays distinct from an indexable page. Prep must not claim a scan before a build exists (B). Fix the `project_root` wording in `emit-deploy-config.md:49-50` (A).
- #271 (A,B): classify by element, attribute and relation before mapping. The same classification drives import rewriting and closure (`mockup-import.ts:46`, `:53`) (B). A parser or a contextual reader is an implementation choice (B). `node-html-parser` is already a dependency (A).
- #272 (A,B): explicit `behavior: "instant"` on the three probe calls, keeping the bounded settle for the control's own effect.
- #276 (A,B): the D1 loader reads by component state. Inline or needs-creation means no file read, while `matched` with an empty, directory or missing file is a named finding (B, correcting A's "empty is always props-unavailable").
- #278 (B pick, A adopts): structural landing labels come from the producer's field roles (`landing-page-copy.template.md:3`, `:20`, `:59`) through D2 (A,B). Anchors are checked against the approved mockup markup's ids, not a composition declaration nobody verifies (B). If Gate 12 does not already bind that artifact, the binding ships with the checker (B).
- #286 (B pick, A adopts): normalize the assignment's identity and the bundle's delivered path into one contained identity at the publisher boundary, applied to closure, lookup, dedupe and rewrite (`site-media-publisher.ts:350`, `:370`, `:390`, `:596`) (B). Added by A: `image-slot-assignment.ts:332` drops a reviewed slot silently when its bytes are missing, which is absent evidence read as nothing. It becomes a named failure.
- #287 (A,B): compare the descendant carrying the declared `data-section` inside the `comp-*` wrapper, for both tag and class. A missing or ambiguous root fails.
- #288 (B, A adopts): many symptoms are already guarded on main (`check-extracted-entries.js:626`, `:629`, `extracted-entries-regressions.test.ts:37`, `:62`, `:87`), so reproduce on the affected landing inputs first. Secondary units are checked against their own extraction contract, not skipped and not halted (`coverage.md:59`, `:61`) (B, correcting A's skip). Components resolve through D1, writer units through D2 and field roles through D3. Markdown values are compared as rendered copy and link relations (A,B).
- #289 (A,B): parser-backed `bodyLinks` on the existing `markdown-it`, keeping footer links and order, and leaving pool URLs unchanged.
- #243, #252, #253: settled earlier (INTAKE Agent findings), unchanged.

## Order
#288 follows #276 (D1), #278 (D2) and #242 (D3). Every other leaf is independent.
