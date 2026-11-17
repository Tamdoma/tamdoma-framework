# Intake: framework-proxy-gates

## Scope

Framework gates, verifiers, hooks and tests that decide a model's quality call by count, share, text match, shape pin or per-item operator stop, under the akrogon standing line "A script decides only what has one right answer" (akrogon release 39e203a7). Scope is limited by operator decision D3 to groups with a recorded refusal of correct output.

## Provenance

- Handed by the akrogon chart door t126 by hc message on 2026-11-17, with handover file copied to slots/handover-t1xr.md. Not typed in this door's terminal.
- Audits by akrogon consultants B and C: slots/audit-B.md, slots/audit-C.md.

## Source: operator 2026-11-17, relayed by t126 (verbatim as quoted in slots/handover-t1xr.md)

"D1 t1xr, D2 keep, D3 trigger"

t126's reading of it, from the handover:
- D1: the framework door (t1xr) charts this in the framework repo.
- D2 keep: framework-model-judgment's rejection of model-accepted residue (4a) stands. audit-C.md C2 is off route.
- D3 trigger: chart only the groups with a recorded refusal of correct output now. A consumer build's report that a gate refused correct output counts as the touch for the rest, which wait for such a report. Group P13 (chrome-copy MAX_LABEL_LENGTH 22, home-display 3 lines, network-text WORD_FLOOR 4) needs the operator to name a source or drop the bound.

## Already owned elsewhere (from the handover)

- C1 batch close: leaf framework-model-judgment/judgment-unit-close.
- C3 authoring quotas: Tamdoma/tamdoma-framework#674, may join this chart as a leaf.
- #645, #647: pending step of framework-model-judgment; inside P1 and P3 here.
- B1-B13 function-check bugs (#642, #646, #651, #654, #655, #657, #660, #661, #662 and four code-read ones): ordinary issues, outside this chart.
- C9 lesson transfers: operator /learn-issues pass, waits on Tamdoma/akrogon#143.

## Proposed split from t126 (proposal only)

1. Data-save and composition P1, P2 (#643, #644, #645, #658, #659). 2. Architecture and mockup P3, P4, P6 (#647, #656, #641). 3. Research counts P15, P16, P17. 4. Satellite copy P9-P12, P14, hook C4, citation C5, only where evidenced. 5. Prose-pin test deletions C6 as one batch. 6. Authoring quotas plus named-source line (C3, #674).

## Source: Tamdoma/tamdoma-framework#635

Provenance: GitHub issue mirrored by akrogon pull at issues/seeds/635-satellite-writers-still-cannot-name.md, copied 2026-11-17.


Origin repo: MDConsultingNY/dream-spine-and-wellness

Unverified intake.

## Observation

On satellite-network-v2 network `dream-spine-aurora-co-2026-11` (release 2981c64), the content-review pass found that most pages cannot name multi-word publishers in prose. `assemble-page` flags "Cleveland Clinic", "at the Cleveland Clinic" and "Cleveland Clinic's" as unknown proper nouns. MyHealth Alberta, Florida Atlantic University, Global Medical Reviews and Arthritis UK fail the same way.

The briefs' `proper_noun_allowlist` holds only the stored publisher strings. `00-network/topic-facts.json` contains:

| Publisher string | Facts |
|---|---|
| `my.clevelandclinic.org` | 61 |
| `Cleveland_Clinic` | 32 |
| `www.orthoinfo.org` | 11 |
| `www.spine-health.com` | 10 |
| `www.arthritis-uk.org` | 2 |
| `Florida_Atlantic_University` | 2 |
| `Global_Medical_Reviews` | 2 |
| `MyHealth_Alberta` | 1 |

The batch writers then printed these raw strings in body prose, for example "the publisher my.clevelandclinic.org" and "Cleveland_Clinic" on two site-5 diabetes pages. Review rewrote them as descriptions such as "an academic medical center in Ohio", because the real name cannot pass. One-word names (MedlinePlus, OrthoInfo, Spine-health, PMC) pass once spelled normally. Only site-3 `home` and `regenerative-injections` allowlist "Cleveland Clinic", via the dilutor-title path from #559.

The capture titles do carry the natural name, for example "Get Rotator Cuff Injuries Treatment | Cleveland Clinic" in `pool-observations.json`.

## Location

- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts:469`: `publisher: citation?.publisher ?? capture.publisher ?? new URL(capture.final_url).hostname`.
- `.claude/skills/arch-discover-providers/subroutines/finalize/topic-facts.md:44`: `--capture --url <url> --publisher <name>`.
- `.claude/skills/write-satellite-content/scripts/page-brief.ts:96-100`: allowlist built from `fact.publisher`.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:1423` (`buildPageProperNounAllowlist`).
- Workflow: satellite-network-v2, network-research to content-writing and content-review.

## Reproduction

1. Run network-research where topic facts come from captures whose citation has no `publisher`, or from targeted-search captures given `--publisher` with an underscored name.
2. Run content-prep and content-writing.
3. Write the publisher's natural multi-word name in a page body that does not link that source as a dilutor.

Seen on most pages of this network, which has 147 pages.

## Expected behavior

A writer can name a topic fact's publisher by its ordinary name, such as "Cleveland Clinic", on any page whose brief carries that fact.

## Urgency

Medium. Every network loses source attribution quality: pages either print hostnames or underscore tags, or describe the source vaguely. The workaround is a review pass that rewrites each mention as a description. Naming the source is not possible today.

## Suspected cause

Main condition: topic-facts falls back to the capture hostname when neither the citation nor the capture carries a publisher. Nothing derives the natural name from the capture title. The brief allowlist then admits only that exact hostname string.

Contributing conditions:
- `--publisher` takes any string, and the research session passed underscored names (`Cleveland_Clinic`, `MyHealth_Alberta`), likely to avoid shell quoting. Nothing normalizes or rejects them.
- #559's fix adds capitalized runs from dilutor titles and publishers of dilutor citations only. Topic-fact sources that are not page dilutors get no natural-name entry.

Whose view: agent.

Files read: the lines above. These are consumer-installed copies, not the destination source.

Not inspected:
- `runEntries` tokenization.
- Whether `extractPageSubjectEntities` or other paths could admit the name.
- How other networks' topic-facts publishers look.

Would disprove: a brief in this network whose allowlist carries "Cleveland Clinic" from a topic-fact source that is not a dilutor.

Related reports:
- Tamdoma/tamdoma-framework#559, closed: the same symptom for dilutor publishers and region names. Its fix covers dilutor titles and publishers only, so topic-fact publishers are still uncovered.
- Tamdoma/tamdoma-framework#634, open: same network, different defect.

Searched Tamdoma/tamdoma-framework, all states, with "publisher allowlist", "proper_noun_allowlist publisher", "publisher hostname", "Cleveland Clinic" and "unknown proper noun publisher" (limit 6 each). I also reviewed my own reports from the last 2 days (#618-#634).

## Source: Tamdoma/tamdoma-framework#641

Provenance: GitHub issue mirrored by akrogon pull at issues/seeds/641-verify-mockup-fidelity-strict-fails.md, copied 2026-11-17.


Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

The dev-build-astro fidelity gate fails the component build with 12 errors of the form `Library authority: ambiguous root "<root>" inside "<comp-id>" (N matches)`. Each named component is shown in the component library in more than one state inside its single `div.comp-wrapper`, and every state specimen carries `data-section="<root>"`.

Errors from the run:

```
Library authority: ambiguous root "price-origin" inside "comp-block-price-origin" (3 matches)
Library authority: ambiguous root "form-field" inside "comp-form-field" (2 matches)
Library authority: ambiguous root "buy-box" inside "comp-block-buy-box" (2 matches)
Library authority: ambiguous root "product-card" inside "comp-product-card" (4 matches)
Library authority: ambiguous root "product-card-image" inside "comp-product-card-image" (2 matches)
Library authority: ambiguous root "departments" inside "comp-section-departments" (2 matches)
Library authority: ambiguous root "breadcrumb-trail" inside "comp-block-breadcrumb-trail" (2 matches)
Library authority: ambiguous root "subcategory-nav" inside "comp-block-subcategory-nav" (2 matches)
Library authority: ambiguous root "empty-state" inside "comp-block-empty-state" (2 matches)
Library authority: ambiguous root "free-shipping-progress" inside "comp-block-free-shipping-progress" (2 matches)
Library authority: ambiguous root "product-gallery" inside "comp-product-gallery" (2 matches)
Library authority: ambiguous root "product-reviews" inside "comp-section-product-reviews" (2 matches)
```

In 11 of the 12 the state specimens have the same root tag and class string, and the built Astro component matches it. `comp-product-gallery` has a real second state (`data-state="no-photo"`) whose root class differs, and the built component handles that state.

The failed gate fails the whole dispatch (`LOG_RESULT_FAILED`), so the `development-component-build` phase cannot close without operator acceptance.

## Location

- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js:406-414` (wrapped-root lookup; `roots.length > 1` pushes the error and skips the comparison)
- Library produced by design-create-components: `_component-library.html`
- Blueprint ecommerce-website, phase `development-component-build`, dev-build-astro route component-build, phase `fidelity-gate`

## Reproduction

1. Build a component library where one `comp-wrapper` holds two or more state specimens of the same component, each with `data-section="<root>"` (for example a buy box with and without the free-shipping note, a product card in default, sale, sold-out and 18+ states).
2. Build the Astro components.
3. From the site folder run `bun .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js . --mockup-path <final.html> --component-library-path <library folder> --strict`.

Seen on both runs of the phase on 2026-11-14 (Linux). Frequency: every run.

## Expected behavior

A component shown in several states inside one wrapper passes when the built component matches the library root. Identical roots across specimens count as one root. Where specimens differ, the checker compares against a declared default specimen or accepts any specimen the build reproduces, instead of failing before the comparison.

## Urgency

Blocks the component build phase on any library that documents component states, which an ecommerce library does for cards, buy box, gallery, cart and empty states. Workaround used: operator acceptance of the failed dispatch through `record-residue-acceptance.ts`. The fidelity script runs only in this phase.

## Suspected cause

Supported hypothesis: the wrapped-root lookup added for #287 assumes exactly one descendant with `data-section="<root>"` per `comp-wrapper`. The design-create-components contract (`kit/contracts.md:140-158`) shows a single inner root and says nothing about state specimens, so the library skill produces several and the checker treats any count above one as ambiguous without comparing them. No wider claim: whether the contract should forbid multiple specimens or the checker should accept them was not decided here.
View: agent, confirmed by reading the code and the library.
Files read: `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (lines 60-72, 395-420, 500-512), `.claude/skills/design-create-components/kit/contracts.md` (grep for state and specimen rules), the project's `_component-library.html` and the build log. The `.claude/` copies are the installed framework snapshot in the consumer repo, not the destination source; no diff against the source was made.
Not inspected or would disprove: the framework source at head (a fix may already exist there); `descendantDataSections` internals; a contract rule elsewhere that limits a wrapper to one specimen.
Related reports: Tamdoma/tamdoma-framework#287 (closed; introduced the comp-wrapper root lookup this rule lives in, different defect). Searched Tamdoma/tamdoma-framework, all states: author @me created since 2026-11-14 (limit 30), "verify-mockup-fidelity", "ambiguous root", "comp-wrapper data-state" (limit 10 each).

## Source: Tamdoma/tamdoma-framework#643

Provenance: GitHub issue mirrored by akrogon pull at issues/seeds/643-check-extracted-entries-js-reports.md, copied 2026-11-17.


Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On the Korvat ecommerce walk (2026-11-16), blueprint phase `development-data-extraction-finalize` (dev-build-astro, route `data-extraction-finalize`, subroutine `finalize/coverage`) ran `check-extracted-entries.js` over 194 units. 150 of its 517 findings are `unresolved-ref` on `product-detail.action=shopify-cart-add`, one per product page. The value is the composition's literal (`templates/product.json` binding `"action": { "literal": "shopify-cart-add" }`) and the built component types it the same way (`src/components/blocks/BlockBuyBox.astro`: `action: 'shopify-cart-add'`, used as `data-action` for the Shopify cartLinesAdd island). The data is correct, but the coverage step needs zero findings before `approved-page-data.js save`, so finalize cannot pass on an ecommerce site without operator residue acceptance.

## Location

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:260` `ACTION_LEAF = /^action$/i`, and `leafRoleOf` (line 269) classifies any `action` leaf as `link`
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:596` `leafTargetVerdict`: a value that is not a route, URL, scheme or placeholder returns `bad`
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:118` `PROVIDER_MARKERS = new Set(['formspark'])`, the only accepted non-route action
- Blueprint `ecommerce-website`, phase `development-data-extraction-finalize`
- Consumer log: `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-16-korvat-development-data-extraction-finalize.md` (class C2)

## Reproduction

Run `development-data-extraction-finalize` on an ecommerce project whose PRODUCT composition binds `action` to the literal `shopify-cart-add`. Every product unit prints `unresolved-ref action=shopify-cart-add`. Seen on one run with 150 product pages.

## Expected behavior

A commerce cart action that the composition declares as a literal and the component types as that literal passes the check, the same way the `formspark` provider marker does for forms.

## Urgency

Blocks the zero-finding condition of `finalize/coverage` on every Shopify ecommerce site, so the approved data snapshot (`src/data/_approved/`) is never saved by the normal path. Workaround: the operator accepts the finding through `record-residue-acceptance.ts`.

## Suspected cause

Agent's view, from the files read: the finalize checker classifies every `action` leaf as a link target and only lets routes, URLs, schemes or placeholders through. The shared provider-marker set that admits non-route actions holds only `formspark`, so a Shopify cart action has no valid value. Contributing condition: the composition gate fix for the same value at `composition-maps-finalize` (see related report) did not reach this second checker, which keeps its own verdict function.

Files read: the three locations above, the consumer's `templates/product.json` and `BlockBuyBox.astro`. The consumer's framework copy is an installed snapshot (last framework update commit 7b6612b29, 2026-10-28), not the destination source, so the current upstream checker may differ.

Not inspected: upstream `check-extracted-entries.js` at HEAD.

Related reports: Tamdoma/tamdoma-framework#557 (closed 2026-11-05), same `action=shopify-cart-add` finding at the composition gates 12/13; its closing commit e6b9a72 cites price-cell evidence only. Searched Tamdoma/tamdoma-framework, states all: "check-extracted-entries action" (limit 10), "shopify-cart-add" (limit 10), and the filing account's reports since 2026-11-14 (limit 30).

## Source: Tamdoma/tamdoma-framework#644

Provenance: GitHub issue mirrored by akrogon pull at issues/seeds/644-check-extracted-entries-js-reports.md, copied 2026-11-17.


Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On the Korvat ecommerce walk (2026-11-16), after re-extracting 185 page data files with one fixed shape per section, `check-extracted-entries.js` (finalize/coverage of `data-extraction-finalize`) still prints 315 `unbound-unit` findings. Nearly all of them are writer markdown table rows whose text is present in the stored data:

1. `product-specs` (150, one per product): `table-row-1`, the header row ("Svojstvo | Podatak"). The section stores `rows: [{label, value}]`, one per data row, which the component (`SectionProductSpecs.astro`, a `<dl>` list) renders without a header.
2. `buying-advice` (52), `listing-grid` (38) and the secondary unit `privatnost` (9): data rows of markdown tables. The section stores the writer markdown, tables included, in a string prop (`body`, `intro`, or the secondary `content`), and the site renders it with `marked`, which turns GFM tables into real tables.

The text is present in each case, but the checker counts the rows as unbound, so the zero-finding condition of finalize/coverage cannot be met on a site whose writer pages contain tables.

## Location

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`: the coverage audit (`auditCoverage`, around line 519) and the per-unit matching loop (around lines 365-400, `textsOf` for `table-row` and `fits`/`sourceFitsValue`)
- Blueprint `ecommerce-website`, phase `development-data-extraction-finalize`
- Consumer report: `.spec/workspaces/website/deliverables/testing/deliverable-audit/korvat-data-repair/2026-11-16-korvat-dr-shape-check.md` (S4, finding F3)

## Reproduction

Writer pages with (a) a two-column spec table extracted to `rows: [{label, value}]` and (b) markdown tables inside a section body extracted as the markdown string. Run the checker per group as in finalize/coverage. Seen once over 194 units: product 150 header rows, category 90 table rows, secondary 9.

## Expected behavior

A table row whose cells appear in the stored markdown string, or a header row of a table whose data rows are all stored as structured rows, counts as bound.

## Urgency

Blocks the zero-finding condition of finalize/coverage on any site whose writer pages contain tables. Workaround: the operator accepts the residue through `record-residue-acceptance.ts`.

## Suspected cause

Agent's view, partly supported. For (1): object keys only certify header rows through the `keyValue` path, so a header row ("Svojstvo", "Podatak") can bind only when the stored row objects use those header words as keys. Rows stored as `{label, value}` never match it. For (2): no supported hypothesis. `textsOf` gives a `table-row` a fuzzy text plus exact cells, and `sourceFitsValue` uses `value.includes(source)`. Why a row whose cells are inside the stored markdown string does not match needs the normalized `unit.text` of a table row (from `buildInventory` in `design-create-compositions/scripts/lib/candidate-binding.js`), which was not inspected.

Files read: `check-extracted-entries.js` (lines 200-215, 286-300, 365-400), the consumer's `SectionProductSpecs.astro`, `SectionBuyingAdvice.astro` and `src/utils/markdown.ts`. These are an installed framework snapshot in the consumer repo, not the destination source.

Not inspected: `buildInventory` table-row text construction, and upstream HEAD of the checker.

Related reports: Tamdoma/tamdoma-framework#643 (same checker, different finding class: `action=shopify-cart-add`); #557 (closed, composition gates, price-cell table rows). Searched Tamdoma/tamdoma-framework, states all: "table-row unbound-unit", "check-extracted-entries table", "markdown table unbound" (limit 8 each), none found.

## Source: Tamdoma/tamdoma-framework#645

Provenance: GitHub issue mirrored by akrogon pull at issues/seeds/645-check-extracted-entries-js-reports-42.md, copied 2026-11-17.


Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

In dev-build-astro `data-extraction-finalize`, `finalize/coverage`, `check-extracted-entries.js` (run per group without `--asset-root`) reports 42 findings on an ecommerce site (194 units) where the stored data matches the writer content. They are separate from the classes already filed in #643 and #644. Four patterns:

- **N1, product / product-detail / unbound-unit (20).** The writer CTA line is the literal `[Dodaj u košaricu]` (square brackets as a writing note). The data stores `submitLabel: "Dodaj u košaricu"` without brackets, which is what `BlockBuyBox.astro` renders. The checker looks for the bracketed line and reports it unbound. Example units: `brusni-kamen-240-1000-kasumi`, `rezac-za-cigare-crni-fox-circle`.
- **N2, product / trust-signal-bar / unbound-unit (17).** The composition binds `heading` to a literal (`templates/product.json`: `"heading": { "literal": "Kupnja kod nas" }`). The writer page carries its own H2 for that section (e.g. "Kupnja i dostava", "Prije narudžbe"), which the data correctly does not store. The checker reports the writer H2 as unbound instead of treating a literal-bound prop as satisfying the heading.
- **N3, category / brusni-kamenovi / unbound-unit (4).** Writer list lines of the form `[label](href): description` in subcategory-nav and related-categories are stored as items `{label, href, description}`, which the component Props declare. No single stored value holds the whole line, so each line is reported unbound.
- **N4, collection / xinzuo / listing-grid / unresolved-ref (1).** `filterIntro=Serije: B5S, B37S, B1H, B37, X03 i SE. ...` is reported as an unresolved reference.

Total finalize count is 467 (150 #643, 249 #644 plus 2 intended empty lists, 24 custom-page baseline, 42 here). Because the count is never zero, `approved-page-data.js save` is not run and the route ends PARTIAL.

## Location

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:163` and `:456`
- Route `data-extraction-finalize`, blueprint `ecommerce-website`
- Consumer log: `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-16-korvat-development-data-extraction-finalize-r2.md` (section 6, N1 to N4 with full unit lists)

## Reproduction

Run `finalize/coverage` on an ecommerce project whose product writer pages carry a bracketed CTA line, whose product composition binds a section heading to a literal, whose category pages use `[label](href): description` list lines, or whose listing intro starts with a word followed by a colon. Every run, deterministic.

## Expected behavior

Not provided by the reporter beyond: correct data that matches the writer content and the composition binding should not count as a coverage finding.

## Urgency

Together with #643 and #644 it keeps the zero-finding condition unreachable on ecommerce sites, so `src/data/_approved/` is never saved automatically and page assembly (which reads only `_approved/`) cannot start without operator-accepted residue. Workaround: the operator accepts the findings as residue and the route is rerun with the save instructed under that acceptance.

## Suspected cause

Agent view.

- N4: `candidate-binding.js:163` defines `EXTERNAL_SCHEME = /^[a-z][a-z0-9+.-]*:/i`, and line 456 returns false (unresolved) for any text matching it, so prose such as "Serije: ..." is read as a URI scheme. The checker's own `EXTERNAL_SCHEME_RE` at `check-extracted-entries.js:87` requires `:\S`. #448 (closed, completed) reported the same regex on a heading ("Dvojnica: muhara"); the shared regex at line 163 is unchanged in this install, so this looks like a recurrence on a non-heading prop.
- N1, N2, N3: no supported hypothesis on the exact code path. The pattern is the same as #449 (closed): the checker matches whole writer lines against single stored values, so lines the data correctly splits (N3), drops as a writing note (N1 brackets) or replaces with a composition literal (N2) stay unbound.

Files read: the consumer finalize log above, `candidate-binding.js:155-170, 450-460`, `check-extracted-entries.js` (EXTERNAL_SCHEME_RE lines 87, 606, 642), `templates/product.json:240-250`. These are installed copies in the consumer repo, not the destination source.
Not inspected: the unbound-unit matching code for N1 to N3, and whether #448's delivered fix touched only headings.
Related reports: Tamdoma/tamdoma-framework#448 (same EXTERNAL_SCHEME regex, closed), #449 (split link paragraphs, closed, different shape), #643 and #644 (other finalize classes on the same run). Searched Tamdoma/tamdoma-framework, states all: author @me created since 2026-11-14 (limit 20), "check-extracted-entries" (limit 15), "EXTERNAL_SCHEME candidate-binding" (limit 10).

## Source: Tamdoma/tamdoma-framework#656

Provenance: GitHub issue mirrored by akrogon pull at issues/seeds/656-default-404-page-written-by-page.md, copied 2026-11-17.


Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

Blueprint `ecommerce-website`, step 34 `development-page-assembly-finalize`. The site had no 404 override, so `finalize/page-assembly-finalize` Step 3 wrote `src/pages/404.astro` from its template (text translated to Croatian, everything else verbatim). The same run's post-build gate G4 (architecture-compliance) then flagged that page:

- Check 2 (composition-only pages): inline `<section>`, `<p>`, `<h1>`, `<a>` at `src/pages/404.astro:4`. Blocking.
- Check 3 (page JSON imports): the page imports no page JSON. Blocking.
- Check 5 (literal text in pages): literal text in the template. Warning.

The template's classes `bg-surface-base` and `bg-surface-elevated` are not tokens in this project's design system, so they emit no CSS.

## Location

- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:111-135` (Step 3 template, "write exactly one page file with this shape").
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js:638-694` (`checkInlineHtmlInPages`, `checkPageImports`, `checkLiteralTextInPages`). No exemption for the default 404 page was found there.
- Template unchanged in release `cdaafb3ca`.
- Log: `/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-korvat-development-page-assembly-finalize.md` (G4, "Not accepted").

## Reproduction

Run `page-assembly-finalize` on a site without `src/pages/404.astro`, then the post-build gate. This happens on every such site.

## Expected behavior

The skill's own default 404 page passes the skill's own architecture checks and uses only classes that the project's design system defines.

## Urgency

The skill's output blocks its own post-build gate, so finalize cannot pass without a project 404 override or residue acceptance. Workaround: the project moves the 404 text into a data file, renders it through components, and replaces the two classes with project tokens.

## Suspected cause

The Step 3 template is a fixed inline-HTML page, while checks 2 and 3 apply the composition-only and one-JSON-per-route rules to every file under `src/pages/` with no carve-out for the framework default 404. The template's surface class names come from a generic token set, not from the project's design system.
Whose view: both.
Files read: `page-assembly-finalize.md` Step 3, `verify-astro-architecture.js` checks 2-5 call sites (installed consumer copy at release 7427df845, plus `git show tamdomasource/release` cdaafb3ca for the template; not the destination source), the written `website/src/pages/404.astro`, `website/src/styles/*.css` (no `surface-base`/`surface-elevated` token).
Not inspected: the check helper bodies (`checkInlineHtmlInPages` and siblings) for an exemption list.
Related reports: Tamdoma/tamdoma-framework#41 (closed; satellite default 404 byte-identical across sites, different blueprint and defect). Searched Tamdoma/tamdoma-framework, states all: "404 page-assembly-finalize" (limit 5), "404.astro architecture" (limit 6), plus own reports since 2026-11-10 (limit 40).

## Source: Tamdoma/tamdoma-framework#658

Provenance: GitHub issue mirrored by akrogon pull at issues/seeds/658-composition-coverage-strict-gate-reports.md, copied 2026-11-17.


Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

Blueprint `ecommerce-website`, step 34 `development-page-assembly-finalize`, post-build gate G2 (composition-coverage, strict) reports 737 `SECTION_FIELD_EMPTY`. Part of them are sections whose content is present and rendered, but stored under a different field name than the shape the composition assigns:

- `breadcrumb-trail`: the template compositions set `"shape": "related-links"`, so the contract requires `links[]`. The data has `items[]` (label, href), which is the prop name of `BlockBreadcrumbTrail` (`items: BreadcrumbItem[]`). Seen as `breadcrumb-trail:related-links:links` on 150 product, 26 category and 6 collection pages.
- `product-specs`: the composition sets `"shape": "stats"`, so the contract requires `stats[]` with value and label. The data has `rows[]` with label and value, which is the prop name of `SectionProductSpecs` (`rows: SpecRow[]`). Seen as `product-specs:stats:stats` on 150 product pages.

The pages build and show the breadcrumbs and spec tables. `data-extraction-finalize` passed this data earlier in the same blueprint. The remaining hits in the 737 are empty Shopify-pending lists, which this report does not cover.

## Location

- Contract: `.claude/skills/_shared/schemas/section-shape-contract.ts` (role `related-links`: `required_fields: ['links']`, `component_props: ['links', 'blocks']`; role `stats`).
- Checker: `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js:262-301` (required-field and stats checks that emit `SECTION_FIELD_EMPTY`).
- Data, for example `website/src/data/_approved/product/blok-za-nozeve-jasen-due-cigni-7x2.json` (`breadcrumb-trail.items`, `product-specs.rows`).
- Composition: `.spec/workspaces/website/deliverables/design/compositions/korvat/templates/product.json` (sections 1 and 5).
- Components: `website/src/components/blocks/BlockBreadcrumbTrail.astro:13`, `website/src/components/sections/SectionProductSpecs.astro:12`.
- Log: `/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-korvat-development-page-assembly-finalize.md` (G2).

## Reproduction

Use a composition that assigns a contract shape to a section whose component's props use different names than that shape's fields. Run extraction, page assembly and the strict composition-coverage gate. Seen on every product, category and collection page of this site.

## Expected behavior

Composition shape, extracted data keys, component props and the coverage checker agree on one field name, so a section with content is not reported empty.

## Urgency

Blocking strict gate on 332 correct sections. Workaround: rename the data keys and component props to the shape's field names on the project side.

## Suspected cause

Three framework steps use different name sources for the same section. The composition step picks the nearest contract shape (`related-links`, `stats`) for a component whose props are `items`/`rows`. Extraction and the batch workers project data to the component props. The coverage checker reads the shape's `required_fields`. No step checks that the chosen shape's fields match the mapped component's `component_props`, and data-extraction-finalize does not run this field check.
Whose view: both.
Files read: `section-shape-contract.ts` (role list and the `related-links` and `child-listing` entries), `section-contract.js` around 262-301, `extract-template-family.ts` (grep for shape handling), the two components, the product template composition and one approved product data file (installed consumer copies at release 7427df845; `section-shape-contract.ts` role list also checked in `cdaafb3ca`, unchanged; not the destination source).
Not inspected: the data-extraction worker subroutines that choose output keys; whether the newer `section-contract.js` (13 lines changed in cdaafb3ca) alters these checks.
Related reports: Tamdoma/tamdoma-framework#644 and #645 (open; finalize-time extraction checker findings on the same site, different checker and mechanism). Searched Tamdoma/tamdoma-framework, states all: "SECTION_FIELD_EMPTY" (limit 8), "related-links shape extraction" (limit 5), plus own reports since 2026-11-10 (limit 40).

## Source: Tamdoma/tamdoma-framework#659

Provenance: GitHub issue mirrored by akrogon pull at issues/seeds/659-composition-coverage-strict-gate.md, copied 2026-11-17.


Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

Blueprint `ecommerce-website`, step 34 `development-page-assembly-finalize`, gate G2 (composition-coverage, strict). After the field-name hits from #658, about 350 `SECTION_FIELD_EMPTY` remain. They sit on sections whose product items, by design, are not in the page data files:

- `product-detail:child-listing:items`, 150. The section is `conditional: false` and present. Its `child-listing` atom is the complete-set list, which the client picks in Shopify and which has no fallback.
- `recommended-products:child-listing:items`, 148. The section is `conditional: true` and present (heading and intro render). Its products come from Shopify. On the 2 pages where the section is absent, the exemption applies.
- Category `listing-grid:child-listing:items` 26 and `listing-grid:related-links:links` 26. The grid's products come from a build-time catalog function (later the Shopify Storefront read) inside the shared layout, never from the per-page data file.

The compositions describe each of these as Shopify-sourced, or as rendering only when Shopify returns products.

## Location

- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js:262-301` (required-field checks that emit `SECTION_FIELD_EMPTY`).
- `.claude/skills/_shared/schemas/section-shape-contract.ts:17` and the other roles: the only exemption is `allows_absent_when: 'conditional composition section is absent'`.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js:831-835` (reads `src/data/<family>/`).
- Compositions: `.spec/workspaces/website/deliverables/design/compositions/korvat/templates/product.json` (sections 2 and 10) and `templates/category.json` (listing-grid).
- Evidence: plan log `/.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-17-korvat-finalize-fixes.md` F12 and F15 (V1-V3). Step 34 log `/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-korvat-development-page-assembly-finalize.md` (G2).

## Reproduction

Build an ecommerce site where product lists (category grid, complete-set, recommendations) come from the commerce backend or a build-time catalog function rather than per-page data, then run the strict composition-coverage gate. It fails on every product and category page.

## Expected behavior

Not provided beyond: the gate can tell an empty list from a list whose items come from a declared non-data source, so a correct ecommerce build can pass.

## Urgency

Blocking strict gate that no data fix can clear, so every ecommerce build needs residue acceptance at finalize. Workaround: none besides residue acceptance.

## Suspected cause

The shape contract and coverage checker assume every required list field is materialised in the page data file at build time. They have no way to declare an atom or section as backend-sourced (Shopify, or a catalog function), and their single exemption covers only a section that is absent altogether, not one that is present with backend-supplied items.
Whose view: both.
Files read: `section-contract.js` (262-301), `section-shape-contract.ts` (role entries and `allows_absent_when`), `verify-composition-coverage.js` (831-835), the product template composition (installed consumer copies at release 7427df845; `section-contract.js` diff against `cdaafb3ca` checked, which touches heading units only; not the destination source).
Not inspected: whether `ecommerce-section-patterns.md` or the composition schema reserves a field for backend-sourced lists.
Related reports: Tamdoma/tamdoma-framework#658 (open; SECTION_FIELD_EMPTY on breadcrumb and spec sections from a field-name mismatch, same gate, different cause), #643 (open; shopify-cart-add unresolved in the extraction checker, same backend-binding gap in another checker). Searched Tamdoma/tamdoma-framework, states all: "composition-coverage shopify" (limit 5), "SECTION_FIELD_EMPTY" (limit 8), plus own reports since 2026-11-10 (limit 40).

## Source: Tamdoma/tamdoma-framework#674

Provenance: GitHub issue https://github.com/Tamdoma/tamdoma-framework/issues/674 (no mirrored seed), read with gh issue view 2026-11-17.

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Framework skill-authoring text requires a minimum number of checks in every new skill and has no rule about when a script should decide versus the model.

- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` (around lines 232, 416-421, 465-467, 499-501, 558-559) requires 7 or more checklist items with 3 or more domain checks, plus a QA rule-pack section.
- The same quota is repeated in `.claude/skills/meta-create-skill/kit/skill-template.md` (around 215-229), `.claude/skills/meta-create-skill/libraries/skill-quickref.md` (around 23), `.claude/skills/_template/SKILL.md` (around 374-388) and `.claude/skills/test-audit-deliverable/libraries/rules/meta.md` (around 40-42).
- `.claude/skills/meta-update-skill-subroutines/subroutines/spec/validate-schema.md` (around 95, 171) halts when a subroutine has fewer than 3 verification items.
- Blueprint authors are told to insert `test-verify` phases (`.claude/skills/meta-create-blueprint/SKILL.md` around 315, `.claude/workflow/orchestrator/verification.md` around 27, `.claude/workflow/orchestrator/parallel.md` around 417).
- No passage in meta-create-skill, meta-create-blueprint or `_template` says a check needs a source with one right answer, or that a quality call is the model's recorded choice. Consumer projects run these skills without akrogon's charting assets, where that rule now lives (akrogon release 39e203a7, standing-design.md).

Line numbers come from a consultant's read on 2026-11-17 and were not all re-opened by the filer.

## Location

meta-create-skill, meta-update-skill-subroutines, meta-create-blueprint, `_template`, test-audit-deliverable rule pack `meta.md`, orchestrator `verification.md` and `parallel.md`.

## Reproduction

Create a skill through meta-create-skill. The phase text asks for at least 7 checklist items and 3 domain checks whatever the skill's work.

## Expected behavior

Not provided.

## Urgency

Low to medium. No record yet shows this path produced a check that blocked valid work. The current cases (THIN_READ, #645, #647) came through lifecycle leaves. It is the framework's own place where new checks are created, so the problem #650 describes can come back through it.

## Suspected cause

Agent and consultant view (framework-model-judgment chart, `issues/chart/framework-model-judgment/forks/shape.md` F2, slots/map-D.md M7, slots/map-c.md M4). A fixed quota asks for checks by count rather than by need, and the authoring text has no line that sends quality calls to the model.
Files read: the paths above, via consultant reads, spot-checked for whole-skill-default.md:232 and _template/SKILL.md:204,212.
Not inspected: every rule pack in test-audit-deliverable.
Related reports: Tamdoma/tamdoma-framework#650 (parent), Tamdoma/akrogon#140.

