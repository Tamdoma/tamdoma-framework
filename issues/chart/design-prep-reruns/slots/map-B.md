# Slot B independent territory map

Inspected 2026-10-29, checkout HEAD `654f303d19`, current renderer `1.13.2`. No other slot's map was read. Consumer networks and their reported counts were not available here. Verdicts concern this repository, not whether the consumer observations happened.

Evidence notation: **T1 = better-than-training, inspected code/docs or executed checks, 2026-10-29**. **H = model inference from named T1 evidence**, not practitioner testimony. Practitioner questions below remain unanswered. Searches were local `rg` searches of the named producers, consumers, validators, tests and blueprint. No web research or search-engine detection claims underpin this map.

## 1. Report verdicts

| Code | Report | Verdict and evidence |
|---|---|---|
| F1 | #496 | **Confirmed.** `design-satellite-homepage/scripts/design-prep.ts:displayCopyHandoff` hardcodes generation `-1`. Both display-copy emission branches preserve an existing handoff solely because its file exists. `planGeneration` already advances past DONE logs, but display copy does not use that mechanism. **[T1]** |
| F2 | #497 | **Partly, with the reported reproduction unsupported upstream.** `page-measure.mjs:JS_CHROME_ROOT`, menu expressions and phone toggle lookup still require shipped hooks or `details.site-menu`. However, `site-design.ts:checkPackageRender` requires exactly one `{{{nav}}}`, and `site-package-render.ts:expandPackageBindings` rejects `{{{nav_links}}}` as unexpanded. There are no `nav_links` matches in current renderer source/bundles or the package contract. `captureMenuOpen` now records missing-menu failure instead of clicking an absent summary. `JS_PINNED_COVER` already uses computed sticky/fixed positioning. `EXPR_HEADER_FIT` returns null for unidentified chrome, not the report's unconditional zero pass. `satellite-site-capture.ts:measurementIdentity` hashes the measurement sources, and prep includes it in request and peer freshness. The remaining limitation is real: package chrome outside the recognized header/menu arrangement cannot be measured correctly. Do not implement consumer-only binding support accidentally. **[T1]** |
| F3 | #498 | **Confirmed, and broader than reported.** `page-measure.mjs:EXPR_HEADER_FIT` counts distinct `li.offsetTop` values. Both `rendered-satellite-review.md`'s state rules and `verify-rendered-review.ts:measuredStateFailures` reject desktop rows above one. Direct execution returned `["rows is 4"]` for `{rows:4, overflow_px:0}`. A rubric-only repair cannot fix this now. **[T1]** |
| F4 | #499 | **Confirmed.** `design-prep.ts`'s renderer-upgrade selection uses only this invocation's `designUnits`, then unconditionally overwrites the intent. `render-sites.ts:resolveRendererVersion` retains a built site's recorded renderer unless the upgrade explicitly lists it. A subsequent zero-unit prep therefore removes the required override. `record-design-step.ts` records effort, not a durable upgrade selection. **[T1]** |
| F5 | #500 | **Partly.** `site-package-render.ts:packageMenuHtml` still emits one closed native disclosure at every viewport, including frozen `1.13.2`. The package validator requires that binding. But the current renderer supplies an empty icon span and no boxed hamburger styling. `templates/styles.ts:packageStylesheetLines` leaves layout to package CSS. The exact visual identity of ten consumer menus is unverified, and “no possible desktop treatment” overstates the restriction. The structural disclosure constraint is confirmed. **[T1]** |
| F6 | #501 | **Confirmed.** `schema-mapper.ts:renderSiteSchema` binds answer identity to client name/expert, and the question-detail/about templates bind client URLs. `audit-core.ts:networkQAChecks` derives expected answer-author type from `config.client.expert_name`, so a publisher-Organization workaround conflicts with the audit when that field is set. Attribution is an explicit producer/checker contract, not an isolated template mistake. **[T1]** |
| F7 | #502 | **Partly.** `link-allocator.ts:allocateEligibleDilutors` has no sibling reservation or overlap budget. `network-plan.ts` passes a site-specific seed, so identical eligible pools do not imply identical draws, but repeated URLs remain permitted. Update runs preserve existing dilutors and skip fresh fit allocation. The claimed absence of any sanctioned update route is false: `update-cycle.ts:UpdateIdea` includes `dilutor_refresh`, publish cadence proposes those updates, and `network-plan.ts:checkDrift` explicitly permits recorded swaps. The gap is coordinated whole-network redistribution, especially before deployment, not total absence of updates. The reported 105/5/10 URL counts are unverified. **[T1]** |
| F8 | #503 | **Confirmed signatures, unverified claimed consequence.** Current source and frozen `1.13.2` retain the CSS banners, carrier classes, native menu markup and fixed 404 text. `site-package-render.ts:packageHead`, `copyPackageFonts`, `renderSitePackage`; `site-dist.ts:copyHashedAsset`/photo copying; `templates/styles.ts:packageStylesheetLines`; and `render-page.ts`'s Markdown rules account for the named output. All declared font faces are copied, not a measured used-face subset. This establishes shared implementation, not that standards-shaped robots/sitemaps or license files cause a search penalty. `audit-core.ts:structuralHash` hashes tags, so renaming classes/comments would not change that metric. **[T1]** |
| F9 | #504 | **Partly.** `build-providers.ts:rankGeography`, `rankWithOverride`, and `validateProviders` require the client to be strictly best. `generate-sitemap.ts:generateSitemap` retains fixed thank-you title/path. Required content coverage remains in `page-kind-parts.ts` and page-kind instructions. However, `network-plan.ts` replaces a new home's draw-time `Home` title with `persona.business_name`, preserving snapshot titles on replans. Page-kind instructions explicitly make `direction.section_intents` authoritative and forbid part labels as headings. `verify-network.ts:collectCopyEvidence`/`routeCopyVerdict` and `shared/cross-site-copy-rule.md` already cover repeated headings, opening patterns and client framing. No `15 categor` definition was found in provider/content sources. The source-line example exists, but is not the only permitted citation form. **[T1]** |

Paths in this table are under `.claude/skills/`, except the named `update-cycle.ts` under `.claude/workspaces/seo/satellite-network/lib/`.

## 2. Proposed destinations

| Code | Chart slug | Reports and observable outcome | Grouping and independence |
|---|---|---|---|
| C1 | `satellite-design-repeatability` | #496, #499. A second design cycle dispatches fresh display-copy work and keeps its pending renderer upgrade through prep reruns until built. | Same resumable design-to-build transaction. Independent of visual/copy choices. |
| C2 | `satellite-navigation-contract` | #498, #500, residual #497. Valid desktop bars, rails and phone menus render and receive accurate review without prescribing one desktop arrangement. | Renderer binding, package authoring and measurement must agree. Do not add `nav_links` merely to reproduce an unsupported consumer extension. Independent of attribution/citations. |
| C3 | `satellite-answer-attribution` | #501. Built answer/about schema names the actual accountable author or publisher, with corresponding visible attribution, and passes the same contract's audit. | One producer-renderer-audit invariant. Independent of navigation and outbound allocation. |
| C4 | `satellite-citation-allocation` | #502. Relevant citations are allocated with an explicit sibling-sharing policy, and approved changes use the existing recorded update route. | Fresh allocation and later repair must preserve the same policy. Independent of author identity and content outlines. |
| C5 | `satellite-public-render-output` | #503. Public output omits internal commentary and unnecessary renderer-owned presentation constraints while retaining required functional output. | Separate build-artifact outcome. Do not silently make “unidentifiable common implementation” its acceptance criterion. Can ship independently of C2 if it leaves menu hooks unchanged. |
| C6 | `satellite-editorial-coverage` | #504 outline/title/thank-you portions. Page kinds meet factual coverage without imposing one outline, and existing title/copy mechanisms determine reader-facing output. | Group the fixed content recipe and labels. New-home branding is already solved. Independent of factual ranking. |
| C7 | `satellite-evidence-ranking` | #504 ranking portion. Provider rankings reflect the chosen sourced criterion even when the client is not first. | Split from C6: ranking is a factual-selection policy, not a copy-variety treatment. It changes research admission and client-link expectations. |

C5 may reduce to a small direct change after its intended outcome is settled. C7 needs an explicit policy decision before implementation. No report justifies random ranks, artificial citation irrelevance, or invented authors.

## 3. Material forks, practitioner questions, pitfalls

### C1: design repeatability

- **D1:** Derive display-copy generation from existing DONE logs, or introduce another persistent counter? Reuse `logIsDone`/generation semantics. A second counter can disagree after a partial run. Outstanding work must retain its identity.
- **D2:** Retain the prior pending upgrade intent until its build record reaches the target, or derive selection from recorded completed design work? Retaining the existing intent is smaller. A naive union against today's `RENDERER_VERSION` can silently retarget an older pending operation, while “upgrade every package” violates the current narrow selection.
- **Q1:** If framework HEAD changes between design completion and build, should the pending operation keep its original target? What explicitly cancels that intent?
- **R1:** A first-run-only test misses both reports. Remove the blind spot with one sequence through prep, completion, repeated prep and version resolution, plus outstanding-handoff identity. Existing build records, handoffs and DONE logs already carry the needed evidence. No new lifecycle service is needed.

### C2: navigation contract

- **D3:** Keep renderer-owned disclosure behavior with package-owned layout, or let packages own semantic desktop/phone navigation while the renderer supplies link data? The first keeps today’s restriction. The second removes the structural bottleneck but requires the validator and measures to share the new minimal accessibility contract. Adding both APIs without a decision invites two diverging menu systems.
- **D4:** Teach the measured shape whether the nav is a bar/rail, or remove row count as an unconditional failure and judge actual wrapping/visibility? Prefer direct defect evidence, with orientation only if needed to interpret it. An orientation declaration alone could excuse a broken wrapped bar. Both the rubric and executable verifier must change together.
- **Q2:** Must every site have a collapsed phone menu, or may a short inline phone nav be valid? Which existing package forms must remain supported across renderer upgrades?
- **R2:** Broad selectors such as the first `header` or `details:has(nav)` can select article headers or unrelated disclosures. Remove ambiguity at the package contract boundary, then measure that contract. Reuse `measurementIdentity` for invalidation. Prove a bar, rail, overflowing bar and phone menu through the current frozen-bundle/browser path from the first delivery.

### C3: answer attribution

- **D5:** Use an actual per-site author, use its real publisher, or omit optional author fields when there is no supported author? Client data is valid only when that person actually authored/reviewed the answer. Automatically assigning a fictional satellite persona removes one shared value by creating a false claim.
- **D6:** Change planning templates only for future networks, or normalize package-rendered schema at its consumer for recorded networks too? Template-only changes cannot repair drift-locked schemas. Consumer normalization needs one explicit identity rule used by the audit, including the about node and stale references.
- **Q3:** Who actually writes or reviews these answers, and where is that accountability visible to readers?
- **R3:** Replacing only JSON-LD templates leaves old networks unchanged and can make replans fail. `network-plan.ts:checkDrift` already protects recorded schema. Choose future-only scope or the renderer-consumer approach explicitly. Prove actual output and `networkQAChecks` together.

### C4: citation allocation

- **D7:** Forbid reuse, impose an overlap budget, or allow authoritative common sources while avoiding near-identical whole sets? Full exclusion can make relevant links impossible. Set-level judgment preserves common primary sources without demanding different evidence for the same fact. A hard cap requires source capacity proof before allocation.
- **D8:** Improve the shared pool plus joint allocation, or source independent pools per site? Joint allocation can reuse the current fit evidence and deterministic draw. Per-site sourcing adds research cost and duplicate probing without guaranteeing useful difference.
- **D9:** Extend recorded `dilutor_refresh` operations to coordinated redistribution, or add a separate replan route? Reuse the existing operation if it covers the required before/after evidence. Bypassing the ledger invites body, evidence and plan drift.
- **Q4:** Which common authoritative URLs are desirable, and what observable overlap is unacceptable? Must this repair deployed networks, predeploy networks with update entries, or both?
- **R4:** Picking a fresh URL without repairing body links and evidence breaks provenance. Carry changes through the existing choice, assembly, verification and recorded-swap path. Test target-scale eligible capacity, not just a two-site unrestricted pool. `allocateDilutors` already has an exclusion parameter and the QA draw already demonstrates shared allocation, but the fitted allocator must preserve page relevance.

### C5: public renderer output

- **D10:** Remove unnecessary internal banners and fixed presentation, or randomize all output signatures? Removal reduces public implementation text. Random head order, hash formats and robots variants add behavior with no demonstrated reader benefit and can break reproducibility or asset references.
- **D11:** Retain semantic carriers, or replace them with one shared semantic mapping across render/check? Arbitrary class rewriting breaks contrast, measurement, package styles and pinned output. A new anonymization pass recreates the legacy extra build stage.
- **Q5:** Which specific output causes an observable failure beyond sharing a renderer? Is standard platform output intentionally in scope, or only internal vocabulary and imposed presentation?
- **R5:** Do not remove font licenses as cosmetic cleanup or claim all copied fonts are unused. Package manifests already decide the face set. Keep required notices and make any smaller font selection at that owner. Keep functional robots/sitemap syntax and accessibility hooks. Freeze a new version instead of modifying historical bundles.

### C6: editorial coverage

- **D12:** Keep fixed ordered parts, or make them factual coverage duties under the existing per-site editorial direction? Prefer the existing direction as the sole outline authority. Adding more outline pools leaves the same conflict between generated direction and required recipe.
- **D13:** Vary thank-you paths/titles, or retain a conventional noindex utility route unless readers need a different label? The latter is simpler. If changed, propagate routes through forms and plan consumers rather than rewriting URLs after rendering. Snapshot entries cannot be silently renamed.
- **Q6:** Does “different” require alternate utility routes, or just distinct authored pages? Can the current copy-review mechanism reproduce and reject the reported outline collision without another checker?
- **R6:** A new heading detector duplicates existing work. `shared/cross-site-copy-rule.md`, `verify-network.ts:collectCopyEvidence`/`routeCopyVerdict`, and `check-editorial-direction.ts` already carry cross-site review and intent checks. Remove conflicting page-kind sequence instructions and exercise those existing mechanisms. Do not re-fix fresh homepage branding or promise to change recorded `Home` titles without a drift-compatible consumer decision.

### C7: evidence ranking

- **D14:** Retain the policy that research admits only client-best geographies, or accept evidence-ranked geographies regardless of client position? The latter removes the forced first-place outcome. Randomly changing rank would corrupt the evidence. Per-site criteria are valid only when independently relevant and sourced.
- **Q7:** Is dropping the client-first requirement authorized as a product policy change? What should a rank-placed client link do when the client falls outside the displayed list?
- **R7:** Removing one `CLIENT_NOT_RANKABLE` branch is incomplete. `validateProviders` also enforces best rank, and `page-kind-provider_review.md` tells the writer to justify first place. Change that invariant and its consumers together, preserving sourced order and attribution. Do not invent a scoring scale to satisfy variety.

## 4. Feedback loop and existing mechanisms

**H1:** These reports recur because generation advertises freedom while hidden contracts constrain it. One package menu structure plus row-count failure pushes designs back toward bars. Per-site editorial direction competes with fixed page-kind recipes. Client-derived schema and client-first ranking are then enforced by audits. Adding variants or weakening only one checker keeps the conflict alive. **Basis [T1]: F2, F3, F5, F6, F9.**

**H2:** Lifecycle checks mostly prove individual invocations, while consumers repeat the workflow. DONE identity, persistent renderer pins and drift-locked plans expose defects after the initial success. The existing 26 design-prep tests pass despite F1/F4. **Basis [T1]: tests below, `design-prep.ts`, `resolveRendererVersion`, `checkDrift`.**

**H3:** No single new mechanism removes all nine reports. The common correction is one owner per real invariant, exercised through its existing consumer. Keep design intent until build records confirm it. Let package design own presentation. Let editorial direction own outlines. Let actual evidence own authorship, citations and ranking. The current package validator, renderer, measurement identity, copy review, update ledger and network audit already provide the boundaries. Connect or simplify those owners instead of adding another global variety or anonymization layer. **Basis [T1]: C1–C7 surfaces.**

Existing chart destinations support this split: `satellite-generated-design` already promises model-owned whole-site design, `satellite-copy-variety` already owns independent outlines and copy review, and `satellite-review-render` already promises measuring package chrome as rendered. `satellite-content-output` explicitly leaves existing-network repair to rerun/repin/rebuild. `satellite-identity-spread` explicitly excludes disguising common ownership. Treat these as scope/history evidence, not permission to widen these reports. **[T1: each prior CHART.md, Destination and Off route only, 2026-10-29.]**

The inspected `LESSONS.md` entries “stored plan values … are drift-locked” and “integration deferred to the last leaf” apply directly: planner fixes do not migrate recorded networks, and each changed producer/checker contract needs a thin real pipeline proof at its first delivery. **[T1: named lesson entries, 2026-10-29.]**

## 5. Verification and contradictions that affect routing

- **V1:** `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`: **26 pass, 0 fail**. This is baseline evidence, not reproduction of a completed second-cycle repair. **[T1, 2026-10-29.]**
- **V2:** `satellite-site-capture.test.ts`, filtered to `manifest records the measurement_hash`: **1 pass, 0 fail**. Confirms hashing of all three measurement sources. **[T1, 2026-10-29.]**
- **V3:** `verify-rendered-review.test.ts`, filtered to `measuredStateFailures returns`: **1 pass, 0 fail**. Direct `measuredStateFailures('header', {rows:4, overflow_px:0})` returned a row failure. **[T1, 2026-10-29.]**

The most consequential contradictions are upstream's rejection of `nav_links`, already-fixed capture freshness, already-enforced desktop row failures in code, existing brand-led fresh home titles, existing cross-site copy review, and the sanctioned `dilutor_refresh` update path. Do not chart those as missing systems. The actionable defects are the surviving owner conflicts and repeated-run failures identified above.
