# Design: shown-rule-one-definition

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

1. 1a. One shared predicate in `_shared/libraries/binding-resolution/index.js`, called by `check-extracted-entries.js` and `section-contract.js` `shownFieldErrors` (reached also from `extract-template-family.ts` `extractPage` before an entry is written). A blank ref-bound shown non-heading prop passes only when another prop of the same section carries non-heading body text from the same writer source; a blank shown heading always fails. Where the caller holds writer evidence (entry checker, template extractor), the exemption also requires the source's H1/H2 text in an entry prop outside `blocks`; that heading test is a condition of the exemption only, never a standing check (final-check-D K2). Wrong-source body fails, proven through the template extractor with its writer evidence (final-check-B F1). Gate 12 `checkBinding` is not a call site and the design kit sentence is not ported. Step 3c of `content-extraction.md` HALTs `SECTION_FIELD_EMPTY` when the predicate fails, not on any blank shown prop (final-check-B F1); dev-build-astro kit section G states the same rule. Reason: Buffalo's two copies disagree on a blank heading (B, D ran both); one definition removes the class (standing design: writer and checker share one rule). Rejected 1b: carries the hole. Rejected dropping the coverage gate's shown check: `extract-template-family.ts` uses it as its only halt (D).
8. 8a. Families and owners:
   - internal-gate-function (fidelity, pre-page): re-record here, blocked by kit-contracts, shown-rule-one-definition, loader-props-forms and assembly-finalize status-page-schema-graph, forms-declared-by-script, form-component-wiring.
   - writer-proof extract: re-record here, blocked by kit-contracts, shown-rule-one-definition; before the paid launch the capture driver stages its declared inputs inside the consumer (final-check-B F3) and the synthetic compositions carry bindings the new Step 3c accepts (final-check-B F4).
   - composition-spine stage-6 then stage-10: the held assembly-finalize draft widens and adds kit-contracts, shown-rule-one-definition; a verified stage 6 is checkpointed locally before stage 10 (final-check-B F5); the verified set also keeps `extracted-entries-regressions.test.ts` and `conditional-consumer-ts-binding.test.ts` green (final-check-D R3).
   - schema-spine worker: the held draft adds kit-contracts, shown-rule-one-definition.
   - gate-route-binding, context-delivery, unit-outcome, design families: no re-record from this chart; their replays assert gate commands and order, delivery classification, outcome-store mechanics, or design text this chart leaves unchanged (final-check-B F6, final-check-D R1).
   - Grants (N1, operator-only, pending), per family in paid sessions, each stage at most 2 attempts counting every session that starts whatever its outcome (final-check-D R2): internal-gate-function `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record`, at most 4 sessions; writer-proof `capture-writer-proof.ts --extract`, at most 2; composition-spine `capture.ts --stage 6` then `--stage 10`, at most 4; schema-spine `capture.ts --stage worker`, at most 2. Launcher pin unchanged, clean worktree at a head holding the blockers, commit only a verified set.

Split: `batch-kit-contracts` (#746: kit-contracts); `extracted-entries-truth` (#749: shown-rule-one-definition, media-value-assets, loader-props-forms, variant-component-lookup, path-like-copy, joined-step-order, check16-used-imports); `extraction-finding-owners` (#750: finding-producer, producer-defect-stop, checker-command); `lane-manifest-paths` (#753: extraction-manifest-path); `layout-import-closure` (#758: check16-layout-follow); `extraction-recordings` (unsourced, held on N1: internal-gate-function-rerecord, writer-proof-rerecord). Blocked-by only where named above.

Excluded here: signposts 1 (chart order) and 7 (new capabilities). Contracts picks 2, 3, 4, 5, 6, 7 belong to other leaves or record declined work.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: new behavior shown by fixture cases that fail on main; wrong data shown failing by the listed break cases. No model stage runs in this leaf; a changed model-facing text is re-captured by the re-record leaves under N1 (signpost 5a). The rule owner is this leaf: writer instruction (Step 3c, kit G) and checkers share one predicate.

## Leaf architecture

Owned surfaces: `_shared/libraries/binding-resolution/index.js` (new export), `check-extracted-entries.js` blank-shown handling, `section-contract.js` `shownFieldErrors`, the `extract-template-family.ts` `extractPage` to `checkRequiredFields` call path (B LR4), `content-extraction.md` Step 3c, dev-build-astro `kit/contracts.md` section G, fixtures under `dev-build-astro/test/` and the heading-only suite.

State the change alters and its consumers: the shown-field verdict read by finalize coverage (`finalize/coverage.md`), the `composition-coverage` gate and `extract-template-family.ts` `extractPage`. `section-contract.js` `entryInventory` credits each entry field and block to every declared source (B R2, final-check-B F1), so it cannot certify provenance alone. Open for the plan: the evidence record each caller passes to the predicate, and how `shownFieldErrors` gets writer evidence where `extractPage` has it.

Exclusions: Gate 12 `checkBinding` and `design-create-compositions/kit/contracts.md` stay unchanged (pick 1); producer labels (`finding-producer`); path and media classification (`path-like-copy`, `media-value-assets`).

Dependencies: none. File overlap only with the other #749 and #750 leaves in `check-extracted-entries.js`.
