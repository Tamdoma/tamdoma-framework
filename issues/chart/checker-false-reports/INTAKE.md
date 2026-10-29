# Intake: checker-false-reports

## Scope

framework group 1 (operator-approved grouping, 2026-10-28): website-build checkers that report correct content as defects: #448, #449, #452, #453, #455, #458.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#448
- GitHub: Tamdoma/tamdoma-framework#449
- GitHub: Tamdoma/tamdoma-framework#452
- GitHub: Tamdoma/tamdoma-framework#453
- GitHub: Tamdoma/tamdoma-framework#455
- GitHub: Tamdoma/tamdoma-framework#458
- Operator: door pane wA:pMT, 2026-10-28T20:34Z

## Source: Tamdoma/tamdoma-framework#448

# check-extracted-entries reports unresolved-ref on a plain-text heading like "Dvojnica: muhara" because candidate-binding.js EXTERNAL_SCHEME reads any "word:" as a URL scheme

Source: Tamdoma/tamdoma-framework#448
URL: https://github.com/Tamdoma/tamdoma-framework/issues/448

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

In dev-build-astro `data-extraction-finalize`, `finalize/coverage`, `check-extracted-entries.js` reports `unresolved-ref` on two lookalike-warning sections whose `heading` is plain text copied verbatim from the writer H2:

```
blagva lookalike-warning unresolved-ref heading=Dvojnica: muhara dev-extract-batch
muhara lookalike-warning unresolved-ref heading=Dvojnica: blagva dev-extract-batch
```

The finding count stays above zero, so `approved-page-data.js save` is not run and finalize ends PARTIAL.

## Location

`.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (used by `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` via `checkBinding`), route `data-extraction-finalize`, blueprint national-brand-website. Log: `.spec/workspaces/website/logs/development/dev-build-astro/2026-10-27-klobuk-data-extraction-finalize-r3.md`.

## Reproduction

Any section whose plain-text prop value starts with a word followed by a colon and a space (here "Dvojnica: muhara"), then run finalize coverage. Seen on both such pages, every run.

## Expected behavior

Prose with a colon after a word is not treated as a link target, as `check-extracted-entries.js` already does.

## Urgency

Blocks the approved-data save on any site with "Label: text" headings or values. Workaround: the operator accepts the findings as residue.

## Suspected cause

`candidate-binding.js:163` defines `EXTERNAL_SCHEME = /^[a-z][a-z0-9+.-]*:/i`, and `looksLikeRef` (line 498-501) returns true for any value matching it, so "Dvojnica: muhara" is checked as a ref, and `refValueResolves` (line 456) returns false for it. `check-extracted-entries.js:85-87` already fixed the same regex as `/^[a-z][a-z0-9+.-]*:\S/i` with the comment that prose like 'Essential: $9/mo' is never a scheme, but the shared library copy was not changed.
Whose view: agent.
Files read: candidate-binding.js lines 160-166, 445-501; check-extracted-entries.js lines 69, 83-89, 620-650, 700-712 (consumer repo's installed framework copy, release 8e87f3ad).
Not inspected: which exact call site in checkBinding emits this finding (line 835 `looksLikeRef` call is the likely one).
Related reports: Tamdoma/tamdoma-framework#288 (closed, earlier check-extracted-entries false positives, different mechanisms). Searched: author @me since 2026-10-25 (limit 30), "EXTERNAL_SCHEME candidate-binding", "URL scheme colon heading", all states, limit 10.

## Source: Tamdoma/tamdoma-framework#449

# check-extracted-entries reports unbound-unit for a writer paragraph holding two links ("[A](/a/) · [B](/b/)") when the data stores it as links: Link[] that the component Props declare

Source: Tamdoma/tamdoma-framework#449
URL: https://github.com/Tamdoma/tamdoma-framework/issues/449

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

In dev-build-astro `data-extraction-finalize`, `finalize/coverage`, `check-extracted-entries.js` reports `unbound-unit` for three homepage feature-grid paragraphs:

```
homepage feature-grid unbound-unit feature-grid#paragraph-3 dev-extract-batch
homepage feature-grid unbound-unit feature-grid#paragraph-6 dev-extract-batch
homepage feature-grid unbound-unit feature-grid#paragraph-16 dev-extract-batch
```

Each writer line holds two markdown links separated by a middle dot, like `[A](/a/) · [B](/b/)`. The extracted data stores each line as `links: [{label, href}, {label, href}]`, which the `Slide` Props declare as `links: Link[]`, and the component renders them with `<TextLink links={links} />`. Paragraphs holding one link pass. The count stays above zero, so `approved-page-data.js save` is not run and finalize ends PARTIAL.

## Location

`.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`, route `data-extraction-finalize`, blueprint national-brand-website. Log: `.spec/workspaces/website/logs/development/dev-build-astro/2026-10-27-klobuk-data-extraction-finalize-r3.md`.

## Reproduction

A writer paragraph made of two or more links with a separator, bound to an array-of-links prop, then run finalize coverage. Seen on all three such lines, every run.

## Expected behavior

A paragraph whose every link certifies as a label plus href pair counts as covered.

## Urgency

Blocks the approved-data save on any page with multi-link lines. Workaround: the operator accepts the findings as residue.

## Suspected cause

Agent hypothesis. The link units inside the paragraph certify through the label/href pair pass (check-extracted-entries.js around lines 441-470). The paragraph unit itself does not: the direct pass needs one value that fits the whole paragraph text, and the joint pass (lines 413-438) joins consecutive values with spaces, giving "A /a/ B /b/", which never contains the stripped text "A · B" because the separator is not in the data and the hrefs sit between the labels. `auditCoverage` (lines 515-541) then reports the paragraph as a gap, since it has no rule for a container whose link children are all covered.
Whose view: agent.
Files read: check-extracted-entries.js lines 17-50, 395-500, 515-541 (consumer repo's installed framework copy, release 8e87f3ad).
Not inspected: how the inventory builder in candidate-binding.js splits this paragraph into link child units. A run with a single value holding the whole raw line would show whether the direct pass alone covers it.
Related reports: Tamdoma/tamdoma-framework#288 (closed, earlier check-extracted-entries false positives incl. unbound-unit on present text, different mechanism), Tamdoma/tamdoma-framework#448 (same finalize run, different checker defect). Searched: author @me since 2026-10-25 (limit 30), "check-extracted-entries unbound-unit", "two links paragraph", all states, limit 10.

## Source: Tamdoma/tamdoma-framework#452

# verify-astro-architecture check 8 fails <p set:html={mdInline(...)}>, which content-rendering-helpers says is the correct use of mdInline

Source: Tamdoma/tamdoma-framework#452
URL: https://github.com/Tamdoma/tamdoma-framework/issues/452

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

In dev-build-astro `page-assembly-prep`, the pre-page gate (`verify-astro-architecture.js`) failed check 8 on 18 components that render `<p set:html={mdInline(x)} />` (e.g. `BlockPullQuote.astro:13`, `SectionHero.astro:35`, `ConsentBanner.astro:17`). The components were built by component-build following the skill's text rules. They were rewritten to `<p><Fragment set:html={mdInline(x)} /></p>` to pass, with identical output.

## Location

`.claude/skills/dev-build-astro/scripts/lib/architecture/rendering-checks.js` (`checkNestedParagraphSetHtml`) versus `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md`.

## Reproduction

Build a component per content-rendering-helpers that uses `mdInline()` directly on a `<p>`, then run the pre-page gate. Every time.

## Expected behavior

The build rules and the gate agree, so a component built to the rules passes the gate.

## Urgency

Blocks page assembly prep until every such component is rewritten. Workaround: wrap the call in a Fragment child.

## Suspected cause

content-rendering-helpers.md line 105 documents `mdInline` as "No wrapping <p>", line 123 says use it "inside existing `<p>`", and hard rule 3 (line 122) bans only `<p set:html={md(...)}>`. The check's pattern is `/<p\b[^>]*set:html\s*=\s*\{md(?:Inline)?\(/g` (rendering-checks.js:16), which also matches `mdInline`, and the file header (verify-astro-architecture.js:13) and the `fail-nested-mdinline` fixture (line 118) treat it as invalid nesting. Since mdInline emits no `<p>`, the rule text and the check disagree.
Whose view: both.
Files read: rendering-checks.js lines 8-33; verify-astro-architecture.js lines 13, 118-122; content-rendering-helpers.md lines 100-123 (installed framework copy, release 8e87f3ad).
Not inspected: component-build.md wording beyond lines 106 and 125, which allow mdInline for inline contexts.
Related reports: none found. Searched all states, limit 8: "mdInline nested paragraph".

## Source: Tamdoma/tamdoma-framework#453

# verify-astro-architecture check 12 never applies the component map proseClasses: it keys them by astroComponent path but looks them up by file basename

Source: Tamdoma/tamdoma-framework#453
URL: https://github.com/Tamdoma/tamdoma-framework/issues/453

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

In dev-build-astro `page-assembly-prep`, the pre-page gate check 12 ("Prose Classes on md() Containers") failed 39 `md()` containers. Components whose prose classes match the component map's `contentArea.proseClasses` still failed. To pass, every container had to show a `contentAreaClasses*` identifier inside `class={...}`: 30 containers were moved from `class:list` to a template `class={`...`}`, and the map's prose class strings were copied into `inner-content-styles.ts` as new `contentAreaClasses*` constants. Log: `.spec/workspaces/website/logs/development/dev-build-astro/2026-10-27-klobuk-pre-page-gate-fixes.md`.

## Location

`.claude/skills/dev-build-astro/scripts/lib/architecture/rendering-checks.js`, `checkContentAreaClasses`.

## Reproduction

A component map whose entries set `astroComponent` to a project-relative path (here `src/components/layout/SectionWhatItIs.astro`) plus `contentArea.proseClasses`, then run the gate. Every time.

## Expected behavior

The map's proseClasses are matched for the component they belong to, as the check's "map parity path" intends.

## Urgency

Blocks page assembly prep, and forces every new component with map prose classes to also name a `contentAreaClasses*` constant. Workaround: restructure the class attributes as above.

## Suspected cause

rendering-checks.js:174-175 builds `proseClassesByFile[entry.astroComponent]` (a full path like `src/components/layout/SectionWhatItIs.astro`), but line 187-188 looks it up with `proseClassesByFile[path.basename(file)]`, so `mapProseClasses` is always undefined for path-valued entries and the map parity path never runs. `findComponentMapEntryForFile` (line 289-294) in the same file already normalizes both forms. Contributing: the tag scan (lines 191-205) walks back counting `>` and `<`, so a class value containing `>` (e.g. a Tailwind `[&>p]:` variant) breaks it, and only `class=` attributes are read, not `class:list`.
Whose view: agent (the build worker reported the same mechanism).
Files read: rendering-checks.js lines 160-230, 285-296; the component map entries for SectionWhatItIs and SectionGuideBody (installed framework copy, release 8e87f3ad).
Not inspected: lines 230-285 of the check, which may also explain the class:list behaviour.
Related reports: none found. Searched all states, limit 8: "checkContentAreaClasses", "prose classes astroComponent basename".

## Source: Tamdoma/tamdoma-framework#455

# check-candidate-bindings always reports props-misfit when a {ref} binding feeds an object-typed prop (e.g. season: Fact, table), because a ref resolves only to a string or string[]

Source: Tamdoma/tamdoma-framework#455
URL: https://github.com/Tamdoma/tamdoma-framework/issues/455

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

`.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` reports `props-misfit` on every composition where a writer-section ref is bound to a prop whose component type is an object:

```
species pages (6): season-habitat props-misfit season
                   season-habitat props-misfit habitat
klobuk-plus:       pricing-tiers props-misfit table
```

`SectionSeasonHabitat.astro` declares `season: Fact; habitat: Fact;` (objects rendered with `<BlockFact {...season} />`), and the extracted page data carries those objects. The findings came back unchanged across three composition rounds, so these compositions never reach zero findings.

## Location

`.claude/skills/_shared/libraries/binding-resolution/index.js` (`resolvePropValue`) and `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (`propsMisfit`, `checkBinding` props-misfit block). Blueprint national-brand-website, composition-maps-finalize and later composition apply-change runs. Log: `.spec/workspaces/website/logs/design/design-create-compositions/2026-10-27-klobuk-species-custom.md`.

## Reproduction

Bind `{ "ref": "<writer section>" }` to a prop whose Props type is an interface or object (shape `object`), then run check-candidate-bindings. Every time.

## Expected behavior

There is a binding form that lets a writer section feed an object-typed prop and pass the check, or the check does not count a ref-to-object binding as a misfit.

## Urgency

Compositions with object props can never pass the binding check cleanly, so every run needs an operator to accept the residue. Workaround: the operator accepts the findings.

## Suspected cause

`resolvePropValue` (binding-resolution/index.js:80-101) resolves refs to unit texts and returns `texts` when `propSpec.shape === 'array'`, otherwise `texts.join('\n')`. A ref value is therefore always a string or string[]. `propsMisfit` (candidate-binding.js:519-521) flags shape `object` when the value is non-blank and `typeof value !== 'object'`, so any ref bound to an object prop is a misfit by construction. `checkBinding` emits it at line 868.
Whose view: agent.
Files read: binding-resolution/index.js lines 80-107; candidate-binding.js lines 505-545, 852-880; website/src/components/*/SectionSeasonHabitat.astro lines 2-22 (installed framework copy, release 8e87f3ad).
Not inspected: whether a per-field binding form (e.g. `season.label` refs) is intended and documented in the section-shape contract.
Related reports: none found. Searched all states, limit 8: "props-misfit object", "resolvePropValue object", "check-candidate-bindings props-misfit".

## Source: Tamdoma/tamdoma-framework#458

# render-paragraph-coverage halts PAIRING_UNMATCHED_FILE on src/data/analytics.public.json, the committed analytics public-ID sink

Source: Tamdoma/tamdoma-framework#458
URL: https://github.com/Tamdoma/tamdoma-framework/issues/458

Origin repo: MDConsultingNY/lily-oak-wellness-spa

Unverified intake.

## Observation

Render paragraph coverage on a built Astro site halted with `RenderCoverageHalt: PAIRING_UNMATCHED_FILE ... src/data/analytics.public.json is not named by any .page-map.json entry`. The file is the analytics public-ID sink, not page content. The consumer worked around it with a local patch to `data-extractor.ts` that skips `analytics.public.json` (reason "analytics config"), the same way it already skips private data modules and `.ts` files. Release 7427df845 still lacks the skip, so `framework:update` lists the patch as a local edit.

## Location

`.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` (`extractDataFiles`), halt thrown in `scripts/lib/route-pairing.ts:20` (`pairDataFilesToRoutes`). Website blueprint, render coverage verification after dev-build-astro.

## Reproduction

1. Run arch-create-analytics-config so the committed sink `src/data/analytics.public.json` exists.
2. Build the site with dev-build-astro.
3. Run render paragraph coverage. It halts PAIRING_UNMATCHED_FILE on that file.

Seen every run on this project until the local skip was added.

## Expected behavior

Render coverage ignores `src/data/analytics.public.json`, since no page renders it as prose.

## Urgency

Blocks render coverage on any site with analytics config. Workaround: the local skip in `data-extractor.ts`, which each framework update overwrites.

## Suspected cause

`extractDataFiles` treats every `.json` under `src/data/` as page data except private modules, and `pairDataFilesToRoutes` requires each one to have a `.page-map.json` route. The analytics contract fixes the sink path at `src/data/analytics.public.json` (`.claude/hooks/tests/analytics-config-contracts.test.ts:427`), so the two contracts collide.
View: agent.
Files read: data-extractor.ts, route-pairing.ts, analytics-config-contracts.test.ts on tamdomasource/release.
Not inspected: whether other non-page JSON files under src/data hit the same halt.
Related reports: #145 and #101 (same halt code, different causes: mockup final.html and nested routes). Searched Tamdoma/tamdoma-framework, all states, "PAIRING_UNMATCHED_FILE" and "analytics.public.json render coverage", limit 10, plus @me reports since 2026-10-26.

## Source: operator 2026-10-28T20:34Z

I agree with your grouping. Do it all on autopilot. Use slot b consultant and slot c consultant. Then tell watch-framework watcher tab when you're done.

Context the operator agreed to (A, previous turn): group 4 housekeeping #447 #460 #461; group 1 checkers #448 #449 #452 #453 #455 #458; group 3 satellite quality #462 #463 #464 #465 #468 #469; group 2 plumbing #450 #451 #454 #457 #459 #466 #467; order 4, 1, 3, 2.

## Agent findings

All six defects exist on main at 867f672f9 (A, B, C; B and C reproduced them in scratch). Full findings and attribution: [slots/map-merged.md](slots/map-merged.md), maps map-A/B/C.md, rebuttals, leaf reviews and final checks under slots/. Picks: [forks/checker-rules.md](forks/checker-rules.md).
