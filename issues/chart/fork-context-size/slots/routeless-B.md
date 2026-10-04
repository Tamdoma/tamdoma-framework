# Routeless phases — B

Use explicit `route:` on each ordinary skill phase, with the skill owning the ordered subroutine list and conditional library mappings. Keep scope as phase identity and input meaning. Do not turn scope into a second route mechanism. This removes implicit whole-skill fallback without removing conditionals.

Research tier: operator for the carried decisions and delivery lock. Better-than-training for inspected framework code at HEAD `89714d0ae` and the measurements below. No outside behavior is asserted, so no external documentation or model-knowledge fallback is needed. Source was read only. No peer response was read.

## 1. Fix shape

**D1. Recommend explicit routes.** `inject-context.ts:104-110` currently chooses command-line override, handoff override, blueprint route, then default. `handoff-route.ts:75-80` uses scope to match phase identity. Scope is not interchangeable with a route: redirect inventory has phase scope `redirect-inventory` but input scope `crawl` (`.claude/extensions/redirect-continuity/extension.yaml:7-15`). A scope-as-route rule would add ambiguity and still miss phases with no scope.

The route belongs in blueprint frontmatter or the extension's `extension.yaml`, not just explanatory prose. The ordered entries and per-entry libraries belong in the skill's `SKILL.md`. The injector already selects, deduplicates, and loads those libraries before subroutines (`.claude/skills/_shared/scripts/inject-context.ts:168-179,219-222`). Preserve conditional execution inside the selected procedure.

**D2. Make the boundary explicit.** Ordinary blueprint phases must declare a route. Manual/system-only phases do not need one. Batch skills select from unit and repair mappings rather than routes (`inject-context.ts:127-148`), so they need their existing batch contract, not a dummy route. A genuinely full phase may explicitly select a reviewed full route. That is different from accidentally inheriting default.

## 2. Commit-time prevention

**D3. Put route coverage in `contracts:verify`.** Extend `runBlueprintCoverageChecks` in `.claude/workflow/scripts/contracts-verify.ts:853-877`. Its findings already make verification exit nonzero (`:923-928`). For every ordinary skill phase, require an explicit declared route, existing ordered subroutine files, and declared library mappings with existing files. Validate the raw blueprint and extension declarations as well as composed selectable phases. Use `parseAllSelectablePhases` for the composed view (`.claude/hooks/infrastructure/phase-actor.ts:554-569`). Check extension definitions even if none of today's blueprints selects them.

Include `_template.md` examples. Its actual frontmatter still teaches omitted routes (`.claude/workspaces/global/blueprints/_template.md:10-22`), and its component-build example also omits one (`:78-81`). Placeholder skills need an explicit template exemption, not a blanket exemption for routeless real phases.

Reject an unknown route rather than accepting an empty target list. Today `subroutine-registry.ts:160-162` silently returns empty entries for an unknown route, while the injector rejects it (`inject-context.ts:150-154`). Keep those consumers consistent. The commit-time check should report blueprint/extension, phase, skill and route.

A check can prove explicit selection, existence and size. It cannot prove that a procedure contains every relevant rule. The per-phase preservation review below is still required. A filename containing `whole-skill` is not a sound definition of excessive loading.

## 3. Verified scan and proposed routes

Measurements are JavaScript string length of the assembled injection with handoff `{}`, including headings, separators, principles, kit and mapped libraries. They preserve source CRLF. Current default/crawl builds were cross-checked against the real injector using `/dev/stdin`. Proposed lists were assembled using the same section order and library deduplication in `inject-context.ts:156-179,219-237`. No proposed route was added to source. Real handoff content adds to these totals. These are injection sizes, not tokens or total skill prompt sizes.

The scan's categories are useful, but its quoted sizes are not exactly reproducible with `{}`. Current Astro default is 207,171 characters, technical SEO default 65,006, component design default 37,942. That does not change the routing defect.

| Phase | Proposed route and ordered subroutines | Measured injection | Libraries |
|---|---|---:|---|
| development-component-build | `component-build`: `phases/component-library-analysis`, `phases/component-build`, `phases/plugin-dependency-setup` | 90,805 | astro-syntax-quickref, mockup-to-components-guide, tailwind-integration, content-separation-patterns, islands-patterns |
| redirect-rebuild | `build-verify`: `phases/build-verify` | 47,793 | astro-syntax-quickref, performance-checklist |
| seo-spider-crawl | existing `crawl`: `phases/whole-skill-crawl` | 50,296 | severity-classification, crawling-indexation-guide, international-seo-guide, mobile-indexing-guide, on-page-elements-guide, schema-structured-data-guide, security-technical-guide, site-architecture-guide |
| redirect-inventory-crawl | `redirect-inventory`: `prep/redirect-inventory` | 6,388 | none |
| design-components, local-business | `component-library`: `phases/whole-skill-default` | 37,942 | component-taxonomy, tailwind-rule, naming-convention, aesthetic-doctrine |
| design-system-impeccable-audit and design-components-impeccable-audit | `artifact-audit`: `phases/whole-skill-default` | 15,353 assembled | shared impeccable-design-contract/INDEX.md |
| composition-maps-impeccable-audit | `composition-slots`: `phases/composition-slot-audit` | 16,197 | shared impeccable-design-contract/INDEX.md remains unconditional today |

All ordinary library names in the table mean `libraries/<name>.md` relative to the skill. The shared index is `../_shared/libraries/impeccable-design-contract/INDEX.md`. Keep today's library mappings for this route correction. Reducing the broad crawl mappings or moving the composition index out of `always` is separate content work.

**F1. Component build needs a preservation check before this candidate is final.** The single component procedure would be 78,262 characters. It does not include the plugin installation procedure, while the whole procedure makes installation blocking before page assembly (`dev-build-astro/subroutines/phases/whole-skill-default.md:846-857`). The proposed ordered set includes it and the library-authority analysis (`phases/component-library-analysis.md:68-106`). However, the whole procedure also carries conditional CSS preservation and the strict fidelity gate (`whole-skill-default.md:805-844`). `component-build.md:110-120,153-167` is not a verbatim replacement for those rules. Preserve the applicable rules or explicitly place their checks in the foundation phase before declaring this route lossless. Do not inject all of `verification-gates` indiscriminately: it includes post-build work (`verification-gates.md:105-107,206-229`). The 90,805 figure is the existing-file candidate, not the size of a completed preservation fix.

**F2. Rebuild is a real narrow phase.** The extension already declares `phases/build-verify` as intended work (`redirect-continuity/extension.yaml:50-59`), but it lacks `route:`. The procedure includes runtime-script precheck, production build, output and data-size verification, and optional coverage (`build-verify.md:121-191`). No initial-project creation, extraction or component construction is needed for this phase. Preserve its conditionals and verify its required inputs through the resolved route manifest.

**F3. Crawl does not need all four modes.** The skill's default loads setup, crawl, planning and validation (`test-audit-technical-seo/SKILL.md:277-286`). The crawl procedure performs pull, checks latest/manifest/raw output, and creates the analysis directory (`subroutines/phases/whole-skill-crawl.md:36-51`). Setup is a separate preflight phase (`.claude/workspaces/seo/blueprints/technical-seo-audit.md:10-19`). Selecting `crawl` preserves the crawl procedure. Do not delete the existing library conditionals as part of this fix.

**F4. Inventory needs its inventory procedure, not the generic crawl route.** The extension already declares that procedure (`extension.yaml:14-15`). `prep/redirect-inventory.md:23-31` invokes the established pull path, validates crawl artifacts and projects the schema-valid URL inventory. The generic crawl procedure does not produce that inventory. Do not add a second pull by composing both procedures. The extension's input `scope: crawl` remains an input, not permission to substitute the crawl route.

**F5. Component design is not safely replaced by prep or targeted.** Its full phase requires content-driven inventory, IA navigation, ecommerce page types, image eligibility, content specimen and styling validation (`design-create-components/subroutines/phases/whole-skill-default.md:193-258,365-383`). The smaller routes are preparation or repairs, not complete library creation (`SKILL.md:138-146,167`). Give this phase an explicit full extraction route. Removing or repartitioning its process belongs to the rewrite chart.

**F6. Split the impeccable scan row by behavior.** Ordinary artifact audits legitimately need the whole artifact-audit procedure. Composition audits branch before that process (`test-audit-design-impeccable/subroutines/phases/whole-skill-default.md:57-59`) into a different slot checklist (`phases/composition-slot-audit.md:31-40`). An explicit composition route should inject that procedure itself. Preserve its startup, findings/repairs outputs and halt behavior. Update the hard-coded default route log at `composition-slot-audit.md:126` and skill dispatch prose at `SKILL.md:87`; otherwise route verification and logs disagree. Merely using `rendered-variants` would run the wrong audit.

## 4. Missed and misleading scan cases

**F7. `_template.md` is an example, not a fifth executable component-build phase.** `parseAllSelectablePhases` reads frontmatter, so the component-build row in its body is not selectable. Still correct the example at `global/blueprints/_template.md:78-81`, or it will recreate the bug. Actual component-build phases are in the four website/landing blueprints, for example `national-brand-website.md:134` and `advertising-landing-page.md:104`.

**F8. Redirect procedures are missed by the WHOLE filename filter.** `dev-build-redirects/SKILL.md:56-60` maps default to proposal, review-and-freeze and emission together. The extension dispatches them as separate phases (`redirect-continuity/extension.yaml:16-49`). Add routes `proposal` → `phases/propose-map` (4,832), `review-and-freeze` → `phases/review-and-freeze` (5,178), and `emission` → `phases/emit-map` (4,238). No mapped libraries. Combined default is only 7,842, but size does not make executing another phase's work correct.

**F9. Extension subroutine declarations are not injection routes.** The parser preserves extension declarations (`extension-registry.ts:298-307`), but the injector chooses `phase.route`, not `phase.subroutines` (`inject-context.ts:104-110`). Correct redirect routes at the extension owner. Do not assume those declarations already narrow loading. Include fixture extension phase `fixture-evidence-review`, which also omits its route (`.claude/extensions/fixture-extension-proof/extension.yaml:16-18`), in explicit-route coverage. Its intended subset needs review rather than an arbitrary route copied from the capture phase. Contributions also declare extra work (`:20-24`), so validation must check that selected route coverage does not discard that work.

The composed scan reproduced all six original WHOLE categories and found no additional ordinary WHOLE-name category. It included selectable extension insertions through `parseAllSelectablePhases`. That does not establish that every smaller default is phase-correct, as F8 demonstrates. Audit those defaults by actual work, not their filenames.

## 5. Direct mode, pitfalls and locks

**D4. Keep full defaults for legitimate direct work.** Without a blueprint and without an explicit override, the injector still chooses default (`inject-context.ts:104-110`). Full build/extraction defaults have a purpose. Narrow direct requests should carry a declared route before injection. Current prose promises local planning only when the resolved route has no entries (`dev-build-astro/SKILL.md:420-422`; technical SEO `SKILL.md:360-369`). A populated default therefore does not magically shrink after looking at scope. Changing direct-mode selection is a remaining material decision if narrow direct requests must automatically avoid full loading. Do not silently introduce scope-as-route to accomplish it.

**R1. Input and output contracts change with the route.** Check the resolved subroutine input manifest, produced artifacts and log route for every correction. A smaller prompt that halts for an absent component-map input or omits inventory output is not a successful fix.

**R2. Do not solve routing by deleting conditionals.** Preserve offer-scoped paths, CSS source, navigation, ecommerce and image branches. Route additions and necessary rule preservation are in this chart. General trimming and rewriting remain in `skill-model-rewrite`.

**R3. Respect delivery.** Ten live pages of 28,000 JS characters, loud overflow beyond 280,000, no snapshot. Keep the fixed builder sequence and ascending page order. The new route coverage check complements the taken route-size/page reconstruction checks. It does not replace them or prove relevance from size alone (`forks/delivery.md`, Answer).

**Challenge check.** A new ordinary phase with only `scope: component-build` must fail commit verification. Adding a valid explicit route must load only that ordered set and its conditional libraries. An inserted redirect inventory phase must produce the inventory through one pull. A composition audit must produce slot findings/repairs rather than run artifact smell rules. A deliberate direct full build must retain its full default and receive it in page order.
