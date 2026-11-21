# Design: loader-props-forms

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Source decision: #749 lead agent (starting recommendation under signpost 3a)

#### Decisions (lead agent, delegated by Ivan Juras, 2026-11-20)

Items 1 to 6 were decided 2026-11-19. Items 7 and 8 were added 2026-11-20, after page-assembly finalize failed on both on Buffalo Exterminators (handoff fdd621f8).

The operator asked for systemic fixes after consulting AGY (gemini-4-neon-high) and Claude Fable 5.2 high, and for the issues to carry the lead agent's decisions. Applied locally and verified:

1. **Template list-or-prose (Fable's option d, chosen over "shown lists only heading" and over splitting families).** A blank `shown` prop bound by `ref` to a writer source is a finding only when the entry renders no body unit from that source, or the source's section heading (H1/H2) is missing from the entry's own props (`blocks` does not count). Literal and `outside` props keep the per-prop rule. One sentence was added to `design-create-compositions/kit/contracts.md`. Compositions do not change, and composers do not predict each member's writer shape.
2. **Media by value shape.** A root-relative value with a media extension resolves as media under the public root, so `images[].candidates[].url=/media/...` is no longer route-checked.
3. **Loader.** An unresolved named type (imported alias such as `CtaProp = string | CtaLink`) has no shape and is never shape-rejected. `type Props = {...}` is read like `interface Props`.
4. **Variant lookup.** Both checkers resolve the section component through `sectionComponent` (`variant: "image"` follows `imageVariant`).
5. **Path-like text.** Path-like means `/^(\/|\.\.?\/|#)/`, so copy starting with "..." is a literal.
6. **Steps.** A step stored as `{title, body}` certifies jointly, but only from values of one array item. Matched units keep the order of the values that claimed them. Fragments across items never certify (the existing `joint-step-order.test.ts` stays green). A consultant's suggestion to simply add `ordered-step` to JOINABLE was rejected because it let reversed steps pass.

7. **Coverage gate uses rule 1 too.** `dev-build-astro/scripts/lib/composition/section-contract.js` `shownFieldErrors` (the `composition-coverage` gate) still applied the per-prop rule, so 90 correct SERVICE-LOCATION entries failed `SECTION_FIELD_EMPTY` (for example pest-signs with intro text and `items: []`, where the built page renders the intro). A blank `shown` prop bound by `ref` now passes when another prop from the same writer source holds non-blank body text. A value equal to that source's heading does not count. Tests: `heading-only-extraction.test.ts` 'list and prose members of one writer source' (prose passes, heading-only fails).
8. **Check 16 uses the variant lookup too.** `dev-build-astro/scripts/lib/architecture/composition-checks.js` `checkCompositionParity` matched each page import to the first component-map entry with that file. A base entry and its `imageVariant` share one `.astro` file, so `variant: "image"` sections were reported as 'extra imported component'. A composition `wrapper` that names a map component (`"sheet"` → `comp-sheet`) was reported the same way. Now an import counts as used when any map entry for its file is used, and a declared wrapper marks its component used. Verified on the real homepage (check 16 passes). No new fixture yet.

Done when: each case has a fixture that fails on the old code and passes now, and wrong data still fails (heading-only, blank heading, missing file, reversed steps).

### Taken: contracts.md (A, under full autopilot)

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words. Final-shape check: slots/final-check-B.md, slots/final-check-D.md; their corrections are applied in these picks.

2. 2a. One leaf per independently checkable outcome (signpost 5a; B R4): items 2, 3, 4, 5, 6 and 8 of #749 each a leaf; #750 item 1 `finding-producer`, item 2 `producer-defect-stop` blocked by `finding-producer` (consumes its producer labels), item 3 `checker-command`. Rejected 2b and D's grouped L3: a loader or step-order failure would hold the unrelated media fix.
   - `path-like-copy`: `candidate-binding.js` `looksLikeRef` takes `/^(\/|\.\.?\/|#)/`; `check-extracted-entries.js` `checkLeafTargets` takes `/^\.?\.?\//`, no `#`, so a `#` value on an asset-role leaf keeps passing (final-check-D K1).
   - `loader-props-forms`: the loader returns its unreadable result for `A & B` with a named part, `import type { Props }` and `interface Props extends Base`; the checkers surface it as the existing `props-unavailable`. Producer stamping is `finding-producer`'s (final-check-B F2). `component-build.md` Step 2 states the Props forms the loader reads.
   - `checker-command`: the checker resolves each manifest unit's composition from the manifest row (custom by unit id, template by the row's template) so one command covers a mixed manifest; the cohort-manifest option is rejected because the path hook admits only `manifest.yaml` and `_content-batch-assignments[.candidate].yaml` in the context dir and `checkManifestRule` admits one manifest (final-check-D K4). Open for the plan: how the command takes every batch log of the extraction run. Proof by functional invocation (B R7).
7. 7a, as in pick 2 `loader-props-forms`. Reason: nothing else catches a binding to a prop the component lacks (B,D); the producer instruction names the readable forms so the loop closes.

Split: `batch-kit-contracts` (#746: kit-contracts); `extracted-entries-truth` (#749: shown-rule-one-definition, media-value-assets, loader-props-forms, variant-component-lookup, path-like-copy, joined-step-order, check16-used-imports); `extraction-finding-owners` (#750: finding-producer, producer-defect-stop, checker-command); `lane-manifest-paths` (#753: extraction-manifest-path); `layout-import-closure` (#758: check16-layout-follow); `extraction-recordings` (unsourced, held on N1: internal-gate-function-rerecord, writer-proof-rerecord). Blocked-by only where named above.

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 1, 3, 4, 5, 6, 8 belong to other leaves or record declined work.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: 4a, the false pass is removed at its source; the producer instruction names the readable forms so the loop closes. No model stage runs in this leaf; a changed model-facing text is re-captured by the re-record leaves under N1 (signpost 5a).

## Leaf architecture

Owned surfaces: `_shared/libraries/component-loader/index.js`, `component-build.md` Step 2 sentence, fixtures.

State the change alters and its consumers: `componentPropsFor` results read by `check-extracted-entries.js` and `design-create-compositions/scripts/check-candidate-bindings.js`, and by `candidate-binding.js`. Each caller stamps its own producer today (final-check-B F2); producer labels belong to `finding-producer`. No component under `hooks/tests/fixtures` or `dev-build-astro/test` uses an unreadable form (final-check-D), so recorded replays keep their verdicts.

Exclusions: producer stamping (`finding-producer`); variant selection (`variant-component-lookup`).

Dependencies: none. component-build.md Step 2 is a model-facing input of internal-gate-function, re-recorded under N1 by `internal-gate-function-rerecord`.
