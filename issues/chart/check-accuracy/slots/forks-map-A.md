# Slot A map: check-accuracy forks

Written before reading B's map. Facts from three Explore passes on current main, cited lines spot-checked where a pick depends on them.

## System view
Every check here has a wrong sensor, not a wrong target. "Zero findings on correct output" is the right target. The sensors infer what counts as content, a dependency, a route or a file from key names, regexes or the wrong path base, instead of from the producer's contract. Each false reading feeds the same loop: a finding on correct work leads to a waiver, a hand edit or a scratch copy (#288's `src` symlink, #289's percent-encoding, #278's accepted FAILED), and alarm fatigue then lets real defects through. #270 is the other direction: a missing folder reads as a negative result, so the check passes on absent evidence. Fix rule for every leaf: the sensor reads the producer's declared contract, an absent input is a named refusal, and every leaf proves one correct producer output passes and one planted defect fails.

Shared surface: `design-create-compositions/scripts/lib/candidate-binding.js` serves Gate 12 (#276, #278) and check-extracted-entries (#288). Component path resolution exists in three map-dir copies (`check-candidate-bindings.js:202,275`, `check-extracted-entries.js:464,505-509`, `verify-composition-coverage.js:328-330`) and one project-root copy (`rendering-checks.js:162,289-294`).

## #242 coverage metadata (open fork)
New option O3 (A): skip by the contract's shape, not by key name. `SectionImage` is `{slot, src, alt, source, treatment?}` (`dev-build-astro/kit/contracts.md:300-317`), and every image metadata key reported (source, treatment and its children) sits inside it. The extractor skips a record that carries `src` as a whole, so new image metadata keys never need a list entry. O1 (grow the key list) repeats the miss on the next key. O2 (content-owned visible fields) needs a content marker that no contract has (none found). Pick O3. Proof: a fixture with image treatment metadata passes, and one with a real body paragraph removed fails.

## #265 font variables (open fork)
Pick the bounded resolver. The browser option rests on a wrong premise: `page-measure.mjs` reads `document.fonts` only, never computed `font-family` (:69-71, :721, :750), and finalize runs no browser (`variant-assembler.md:192`). Resolver scope per file: collect every declaration of each custom property in that file and check the union of their families, so no cascade or inheritance model is needed and a font declared anywhere but never delivered still halts. Nested `var()` fallbacks resolve recursively. An unresolvable `var()` halts with its own code naming the property. Real inputs: `variant-count-proofs/cases/*/plan/variant-*.html`.

## #270 noindex scan base
No fork. Both callers (`deploy-core.ts:2172-2174`, `:3035`) resolve the built folder through the same base `assetsDirectoryFor` uses (`:409-424`), via one function, and a missing folder halts with the resolved path instead of reading as "not all noindex" (`:752-757`). Open: whether prep can run before the build in a normal flow (prep also checks the build script). If it can, prep's missing-folder case needs its own named state rather than a halt. Doc conflict to fix in the same leaf: `emit-deploy-config.md:49-50` calls `project_root` the repo root.

## #271 mockup dependencies
No fork. Classify by element and relation, not by attribute name: resource loads (img/source/video/audio/script src, srcset, poster, link rel stylesheet/icon/preload/modulepreload/manifest href, CSS url() and @import) are dependencies, while `<a href>`, `<link rel=canonical|alternate>` and `form action` are navigation. Parse with the existing `node-html-parser` dependency (`package.json:229`, used by `mockup-extractor.ts:2`). No tests exist for `mockup-dependencies.ts`.

## #272 motion probe
No fork. Pass `behavior: "instant"` to the three `scrollIntoView` calls (`motion-probe.mjs:172`, `:195`, `:218`), as `playback-probe.mjs:169,190,202` already does. The spec comment at `motion-probe.spec.ts:59` claims the spec uses the probe's reach path, but it uses a wheel. Noted only.

## #276 empty astroComponent
No fork. Read the map entry by its contract (`design-create-components/kit/contracts.md:173`, `:200`): a non-matched status, or an empty value, means no component file, which is the existing `props-unavailable` state. A path that resolves to a directory is the same state, checked with `isFile`, not `existsSync`. Real producer map with empty values: `hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-map.json`. Precedent: `scan-section-shape-alignment.ts:372-373`.

## #278 Gate 12 anchors and labels
Fork. Anchor source: (a) section ids the composition declares, or (b) ids read from the approved mockup HTML. A prefers (a): the composition is the artifact Gate 12 already reads, and the page renders its section ids. Reading mockup HTML adds a second input that can drift. Label headings: (c) the checker treats a landing-copy H2 that is a section marker label as structure, or (d) write-draft-landing-copy stops writing those labels. A prefers (c) if the copy contract marks section labels, since (d) changes a producer other steps read. Needs B's facts on what the composition declares and on the landing-copy section marker format.

## #286 reviewed media path
Fork on where the form is converted: (a) the assignment writes the identity in the bundle-relative form the publisher keys (`site-media-publisher.ts:334`, `:390-392`), or (b) the publisher accepts the repo-relative form. A prefers (a): one canonical identity at the producer, so every consumer keys the same way. Same leaf: `image-slot-assignment.ts:332` silently drops a slot whose bytes are missing. A missing reviewed file halts with its path.

## #287 fidelity library authority
No fork. Read the library component the way the contract builds it (`design-create-components/kit/contracts.md:138-148`): when the `comp-*` element is the wrapper, the compared tag and class come from the element inside it carrying `data-section`. The existing fixture `internal-gate-function/recordings/fidelity/_component-library.html` has no wrapper and cannot show the bug, so the proof needs a library built by the contract.

## #288 extracted entries
One leaf, six readings. Shares candidate-binding.js with #278.
1. Secondary units without a composition (`check-extracted-entries.js:532-538`) are skipped by name in the report, not halted. Whether they should be checked against another source is open.
2. Component path base: fork. (a) project root `src/components`, as `rendering-checks.js:162,289-294` and the seed expect, or (b) keep the map dir and require the map to sit in the component tree. A prefers (a) through one shared resolver for all four callers, removing the second convention.
3, 6. Image fields and extractor keys written by design (`:629-634` builds props from all keys): reuse the #242 contract shape rule for `SectionImage`, and read dev-extract-batch's declared bookkeeping keys from its contract.
4. Markdown-bearing values: compare rendered text, not raw Markdown.
5. `unbound-unit` for units present under nested data (`notes[]`, `bridge`): the unit search must walk nested values.

## #289 body links
No fork. Parse links with the existing `markdown-it` dependency (`package.json:228`, used by `dev-render-satellite/scripts/render-page.ts:8`) instead of the regex at `content-weaver-contract.ts:988`, so every CommonMark link form, including balanced parentheses, is read the way the renderer reads it. Proof: a dilutor URL with parentheses passes, and a body without the link fails. No real fixture holds such a URL, so the parenthesized case is labelled synthetic with the seed's URL.

## Overlaps
- #276, #288 and #278 share candidate-binding.js and the component resolver. #276 and #288-2 belong in one resolver change.
- #242 and #288-3 share the `SectionImage` shape rule.
