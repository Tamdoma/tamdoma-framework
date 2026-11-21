# Intake: extraction-lane

## Scope

Chart 7 of 14 in the 2026-11-20 full-autopilot session (signposts Taken 1 in forks/signposts.md, original in issues/chart/verify-red-tests). Seeds #746, #749, #750, #753, #758: kit declarations, extracted-entry checks, extraction finalize blame, page-assembly prep and architecture compliance. Per the signposts N1 correction (2026-11-20), this chart owns the internal-gate-function re-record leaf (fidelity and pre-page stages), blocked also by assembly-finalize leaves `status-page-schema-graph`, `forms-declared-by-script` and `form-component-wiring`. Seed-decision forks for any mirror holding a `## Operator decision` heading are written by fresh A at import after the account check.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#746
- GitHub: Tamdoma/tamdoma-framework#749
- GitHub: Tamdoma/tamdoma-framework#750
- GitHub: Tamdoma/tamdoma-framework#753
- GitHub: Tamdoma/tamdoma-framework#758
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#746

# dev-build-astro declares no kit.contracts, so dev-extract-batch workers never receive kit/contracts.md and invent their own data-file shapes

Source: Tamdoma/tamdoma-framework#746
URL: https://github.com/Tamdoma/tamdoma-framework/issues/746

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19 the local-business-website blueprint ran development-data-extraction: 17 dev-extract-batch batches on the sonnet slots.

- Workers reported that the contracts file was not in their context. One said: "The entry structure is my own choice, since the contracts file wasn't in my context."
- The rendered worker context (`inject-context.ts --render meta-batch-slot-6 <handoff>`, pages 1-8, about 82 KB) has Handoff, Principles, Quick reference, libraries, `## Subroutine: phases/content-extraction` and Log facts. It has no `## Contracts` section.
- That subroutine says: "See `kit/contracts.md` for the component-to-parser registry, data file output schema, and key derivation precedence rules."
- The data files the batches wrote differ in shape across the same template family. Across 43 `service-location*` files:
  - hero: 5 prop sets
  - faq: 4 prop sets, with 9 files holding the Q&A only as `blocks` and no `items`
  - cta-banner: 3 prop sets
  - Top-level metadata keys vary too (`unit_id`, `template`, `type`).

## Location

- `.claude/skills/dev-build-astro/SKILL.md` frontmatter: `kit:` declares only `quickref: kit/quickref.md`.
- `.claude/skills/_shared/scripts/context-build.ts` around lines 250-256 adds the Contracts section only when the emitting skill's frontmatter has `kit.contracts`.
- `.claude/skills/dev-extract-batch/SKILL.md` line 48 says "The injected context carries the parent's quickref, contracts, libraries…".

## Reproduction

`bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-6 <any dev-extract-batch handoff> --page N` for N in 1-8, then grep for `## Contracts`. It is absent. Frequency: every dev-extract-batch dispatch (and any other dev-build-astro batch worker).

## Expected behavior

Batch workers get the parent's `kit/contracts.md`, as dev-extract-batch's own text promises, so every batch writes the same data-file schema.

## Urgency

High. Data files across batches drift in shape. Downstream finalize, verify and assembly must absorb or repair the drift.

Local workaround, verified: adding `contracts: kit/contracts.md` under `kit:` in dev-build-astro SKILL.md. The render then carries `## Contracts`, and `batch-lane.ts fit` passes all 17 batches at about 101.5 KB each. `bun run hooks:verify` result: 5496 pass, 1 fail. The failure is in `driver-failure-mode.test.ts`, which also fails with the original SKILL.md, so it is unrelated (reported separately).

## Suspected cause

Supported hypothesis: dev-build-astro is the one parent batch skill that omits `kit.contracts`. arch-create-ia, arch-create-wireframe, arch-create-analytics-config, design-create-mockup, design-create-compositions, write-content and write-satellite-content all declare it. The injector includes contracts only from frontmatter. A possible contributing cause: it was left out to keep the context under the page budget, which may have been smaller in the past (see Tamdoma/tamdoma-framework#122).

Whose view: both. The workers reported the missing file, and the agent confirmed it from the render and the frontmatter.

Not inspected: whether other dev-build-astro forked routes (dev-assemble-batch) are affected in the same way. They are very likely, because they share the parent.

Related reports: Tamdoma/tamdoma-framework#122 (closed). It is about forked context over about 30 KB being persisted to a file, a different mechanism. Searched Tamdoma/tamdoma-framework, all states: "dev-build-astro contracts inject" and "dev-extract-batch contracts" (limit 6 each), plus the filer's reports since 2026-11-17.

## Source: Tamdoma/tamdoma-framework#749

# check-extracted-entries fails correct data: template list-or-prose sections, image candidate URLs, imported prop types, image variants, '...' quotes, and {title, body} steps

Source: Tamdoma/tamdoma-framework#749
URL: https://github.com/Tamdoma/tamdoma-framework/issues/749

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-20)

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

## Observation

On 2026-11-19, local-business-website data-extraction-finalize ended PARTIAL with 581 findings after the worker repaired what it could. Most were false positives on correct data:

- 395 `blank-shown items|steps` and 11 `intro|content|outro`. Example: `templates/service-location.json` section property-types has `shown: ["heading","items"]` and a rationale saying prose members render as intro. Member `ants` has a one-paragraph writer section, so `items` is empty. At composition time a `ref` resolves to the whole section text, so Gate 12 cannot see the shape need.
- 14 `unresolved-ref images[0].candidates[n].url=/media/...`, although the files exist under `website/public/media/`. The `url` leaf under candidates fell to the route check. 8 more came from an ambiguous `--asset-root` (see the routing report).
- 3 `props-misfit`: `cta?: CtaProp` read as object; the homepage `variant: "image"` hero checked against `SectionHero` instead of `SectionHeroImage`.
- 2 others: a quote starting "...They" read as a relative path, and `{title, body}` steps reported `broken-relation` step-order.

## Location

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`
- `.claude/skills/_shared/libraries/component-loader/index.js`
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` and `scripts/lib/candidate-binding.js`
- New fixtures under `.claude/skills/dev-build-astro/test/check-extracted-entries/`: ref-prose-member (with blank-heading run), media-candidates, image-variant, dots-quote-split-steps, producer-routing.

## Reproduction

Any template family whose members' writer sections differ in shape, any image-wired page, any component using an imported type alias or `type Props`, and any variant-resolved section. Frequency: every website run.

## Expected behavior

Correct data passes. Broken data (missing body, missing heading, missing file, reversed steps) fails.

## Urgency

High. Finalize could not save approved page data, and a worker spent a full run repairing nothing. With the local fix, all 16 composition families of the 131-page project check at 0 findings on current data. The extraction-check fixtures (40) and `hooks:verify` (5498 pass) pass, apart from the unrelated recorded-gate hash (reported separately).

## Suspected cause

Supported hypothesis: the checker infers requirements from names (prop names, leaf names, Props types) instead of from what the binding and the value show. Contributing conditions:
- Per-prop rules ignore that one template serves members of different writer shapes.
- The loader treats every named type as an object.
- Its join logic had no notion of an array item.

Whose view: agent, with both consultants' file:line evidence.

Not inspected: `type Props = A & B` (non-literal) still reads as `{}`. 6 components in this project use it.

Related reports:
- Tamdoma/tamdoma-framework#288 (closed): earlier false positives in the same checker, different cases.
- Tamdoma/tamdoma-framework#645 (closed): ecommerce false positives.
- Tamdoma/tamdoma-framework#650 (open): scripts making quality calls.
- Searched "check-extracted-entries", "blank-shown" and "component-loader", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#750

# Extraction finalize blames dev-extract-batch for composition and component defects, ends PARTIAL instead of routing them, and component build never rechecks bindings against built Props

Source: Tamdoma/tamdoma-framework#750
URL: https://github.com/Tamdoma/tamdoma-framework/issues/750

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-19)

Same consult and delegation as Tamdoma/tamdoma-framework#748 and #749. Applied locally:

1. **Real producer per finding.** `check-extracted-entries.js` names each finding's real producer instead of the hard-coded `PRODUCER = 'dev-extract-batch'`:
   - binding-missing, binding-invalid, n1-unresolved and shown-not-in-Props go to `design-create-compositions`.
   - props-misfit and props-unavailable go to `dev-build-astro`.
   - Everything else goes to `dev-extract-batch`.
   - `REPAIR_OWNERS` in `_shared/scripts/gate-repairs.ts` gains `composition -> design-create-compositions / apply-change`.
2. **Stop and route non-data findings.** `dev-build-astro/subroutines/finalize/coverage.md`: a finding whose producer is not dev-extract-batch is not data residue. Finalize stops with HALT naming the finding lines and producer, so the orchestrator's producer-defect repair (`.claude/workflow/orchestrator/halt.md`) re-dispatches that producer.
3. **Exact checker command.** coverage.md now gives the full checker command line, including `--asset-root <output_path>` (the Astro project root, because `/media/x` maps to `/public/media/x`).
4. **Shift left to component build.** `dev-build-astro/subroutines/phases/fidelity-gate.md` gains one item: after components are built, rerun Gate 12 (`check-candidate-bindings.js ... --component-root <output_path>/src/components`), so Props-vs-binding defects surface in the phase that made them.

Not in scope: dev-extract-batch workers cannot run the checker themselves within their two-turn budget (`dev-extract-batch/SKILL.md` line 48 vs `phases/content-extraction.md` line 234), so data defects still first appear at finalize. Fable flagged this. It is left open.

## Observation

On 2026-11-19, data-extraction-finalize ended PARTIAL with 581 findings. Every finding line ended `dev-extract-batch`, though almost none were data defects. Causes:
- the composition form binding (#748)
- checker false positives (#749)
- composition hero CTA bindings

The worker could only change data, so it could not clear them, and saved no approved page data. Composition finalize had passed. The component build had passed. Neither ran the binding rules against the built components, where they would have shown the same defects with no data at all: 150 findings at Gate 12 with `--component-root`.

`coverage.md` gave no command line, so the worker guessed `--asset-root` as the repo root, which added 8 false `unresolved-ref`.

## Location

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (`PRODUCER`)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (`REPAIR_OWNERS`)
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md`
- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md`

## Reproduction

Any composition or component defect that only extracted data exposes. Frequency: every run with one.

## Expected behavior

A defect is caught in the phase that made it, and a later phase routes it back to its producer instead of leaving operator residue.

## Urgency

Medium to high. It costs one wasted finalize run plus operator triage per occurrence.

Note: the `HALT: PRODUCER_DEFECT` code used in coverage.md is not yet listed in `halt.md`.

Changing fidelity-gate.md breaks `internal-gate-function.test.ts` "recording fidelity gate text matches the recorded hash" until a paid live re-record. That is reported separately.

## Suspected cause

Supported hypothesis: the checker was written for data defects and stamps one producer on every finding. The binding rules run at composition time (Props unknown, map entries not yet matched) and at extraction finalize, but never at component build, the first point where both bindings and built Props exist.

Whose view: agent and both consultants.

Related reports:
- Tamdoma/tamdoma-framework#748 and #749 (the defects this routing missed).
- Tamdoma/tamdoma-framework#746 (extraction workers missing the contract).
- Tamdoma/tamdoma-framework#650 (open): batch phases cannot close on a model judgment.
- Searched "PRODUCER dev-extract-batch" and "check-extracted-entries", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#753

# dev-build-astro page-assembly prep overwrites the data-extraction manifest: both lanes write <output_path>/manifest.yaml

Source: Tamdoma/tamdoma-framework#753
URL: https://github.com/Tamdoma/tamdoma-framework/issues/753

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-19)

The operator asked for systemic fixes with the lead agent's decisions recorded. Applied locally:

1. Each lane owns its own manifest path.
   - The extraction lane writes its manifest to `/.spec/workspaces/[workspace]/context/development/[project]/manifest.yaml`, beside `_content-batch-assignments.yaml`. This is what the `offer_slug` branch already did. Page assembly keeps `<output_path>/manifest.yaml`.
   - Edited `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (Step 4.5, the offer note and the `batch-lane.ts fit` note).
   - Edited `test-verify/subroutines/verify/content-extraction-coverage.md`, whose fallback derivation now points at the context path.
2. For this project, the extraction manifest the worker had saved aside was moved to the context path.

Not in scope: an orchestrator-level `manifest_path_pattern` for dev-build-astro's two lanes. The extraction finalize handoff had no `manifest_path` and had to be given one by hand.

Done when: page-assembly prep leaves the extraction manifest intact, and extraction-unit repair resolution after page assembly still finds extraction units. `bun run hooks:verify` passes locally (5499 pass, 0 fail).

## Observation

On 2026-11-19, local-business-website `page-assembly-prep` wrote `website/manifest.yaml` (18 page-assembly units). That replaced the data-extraction manifest at the same path (131 extraction units, `skill: dev-build-astro`), which is not tracked in git.

The worker noticed and copied the old file to `.temp/` first. A worker that did not notice would leave every later extraction-unit lookup reading assembly units. Those lookups are foundation data verify reruns, render-verify data findings routed to `dev-extract-batch`, and `content-extraction-coverage`'s fallback derivation of `<output_path>/manifest.yaml`.

## Location

- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (Step 4.5 "Write `manifest.yaml` to `output_path`")
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (line 178, same path)
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md` (line 61, fallback derivation)

## Reproduction

Any website run without `offer_slug`. It happens every time page-assembly prep runs.

## Expected behavior

Page-assembly prep never overwrites another lane's manifest.

## Urgency

High. Silent loss of the record that later repair routing depends on. No error is raised.

## Suspected cause

Supported hypothesis: the framework rule "always `[output_path]/manifest.yaml`" (`.claude/workflow/guides/skill-partitioning-migration.md` line 237) assumes one batch lane per skill. dev-build-astro has two lanes, extract and assemble, with the same `output_path`. The offer branch already moved the extraction manifest to the context directory to avoid offer-on-offer overwrites, but the plain website branch was left on the shared path.

Whose view: agent and the prep worker (who flagged it).

Not inspected: other skills with more than one batch lane on one `output_path`.

Related reports:
- Tamdoma/tamdoma-framework#750 (finalize had no manifest_path; same missing ownership).
- Searched "manifest.yaml output_path overwrite", all states, limit 6. None found.

## Source: Tamdoma/tamdoma-framework#758

# architecture-compliance check 16 reports 'missing import' for every template-family member page (1686 lines) because pageImports does not follow the shared layout the page renders

Source: Tamdoma/tamdoma-framework#758
URL: https://github.com/Tamdoma/tamdoma-framework/issues/758

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`architecture-compliance` check 16 reports 1686 `missing import for <Section>` lines on an ecommerce site whose template-family member pages render a shared layout. Counts: PRODUCT 150 x 10, CATEGORY 26 x 6, COLLECTION 6 x 5. Each member page file (`src/pages/proizvodi/<handle>.astro` and similar) imports only its layout (`ProductPage.astro`, `CategoryLayout.astro`, `CollectionLayout.astro`). The layout imports the composition's sections (for example `CategoryLayout.astro` has 3 `import Section…` lines). Korvat, 2026-11-20, Linux. Before page-map entries carried `unit_id`, the same check reported 3 hits (one per family). Now each member resolves to its own page file and the count is per member.

## Location

- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js:160-163`: `missing import` when no import of the page file matches the section component.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js:89-111`: `pageImports` reads the page file's own `import X from '….astro'` lines only and does not follow an imported layout.

## Reproduction

Build template-family members as page files that render one shared layout, which imports the sections. Then run architecture-compliance. Deterministic.

## Expected behavior

Sections imported by the layout a page renders count as imported for that page, or check 16 is evaluated once per family layout.

## Urgency

The blocking gate fails at `development-page-assembly-finalize` on sites using the per-member file shape. That shape is the only one the batch lane accepts today (see #649). Workaround: operator residue acceptance. Inlining layouts into 182 page files would duplicate code.

## Suspected cause

Agent view. Import resolution is one level deep (the page file only), so any composition delivered through a layout reads as missing.
Files read: the installed copies above in the consumer repo (not the destination source), and the consumer log `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-20-korvat-development-page-assembly-finalize-r2.md` (G4 check 16 section).
Not inspected: whether other checks (order checks) share `pageImports`.
Related reports: Tamdoma/tamdoma-framework#649 (open). It is the batching conflict that forces per-member page files, not this check. Search: "composition-checks missing import", all states, limit 8.

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".
