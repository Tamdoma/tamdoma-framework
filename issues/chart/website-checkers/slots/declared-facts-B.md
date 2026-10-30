# Declared facts: blind notes, Slot B

Reviewed 2026-10-29. No other slot's website-checkers file was read. Evidence tiers below mean T1 operator-provided material, T3 inspected primary code/documentation or a direct scratch experiment. Costs are relative implementation and maintenance costs, not measured prices.

## Q1. Composition page, data and component resolution

### Pick, reason and cost

D1: Use declared identity once across checks 16, 17, 18 and composition coverage. Delete their filename/folder/component-name guesses. Keep the three architecture checks and their distinct obligations.

- CUSTOM: composition `page` joins the normalized page-map `route`. Read `data_file` directly. Select the route source from the entry's `sources`, not `template`. Check 18 then verifies that this source is a dedicated, non-dynamic Astro page.
- TEMPLATE: `pages[]` contains writer unit IDs, not routes or data filenames. Join those IDs to the writer manifest's declared `route`, then to page-map entries. Inspect every distinct declared dynamic route, including `[hub]/[slug].astro`. Read each member's declared data file. No singular/plural family-directory inference.
- COMPONENT: resolve `component` plus the declared variant through the component map, including its `imageVariant` relationship, then `astroComponent`. Compare the actual imported source and local render alias. Do not replace one PascalCase guess with an `Image` suffix guess.
- OVERFLOW: inspect the executing page and the resolved component for the relevant section. Accept partitioning inside the component. Preserve the strategy and sanitization obligations. A split in an unrelated section cannot prove this section's overflow handling.

Cost: medium, concentrated in one resolution path and its consumers. The missing template join needs an explicit gate input. Prefer passing the existing writer manifest over adding another identity manifest or extending page-map with a second copy of membership. No producer page-map format change is needed for the route/data/source lookup.

### Rejected options

O1: Broader nested-route, basename and pluralization heuristics. They still cannot identify a family in `[hub]/[slug].astro`, and still reject a valid data-folder choice.

O2: Drop checks 16/18 or accept any Astro file containing the component name. This loses order, coverage and dedicated-CUSTOM-page checks, contradicting the carried X3 decision.

O3: Treat page-map `template` as the composition type or dynamic route. Its documented meaning is the imported layout. This would silently inspect the wrong file.

O4: Keep the old guesses as a missing-map fallback. That preserves two competing definitions and makes fixtures pass without exercising the new contract.

### Evidence and proving tests

E1, T1: INTAKE.md, #483 and Agent findings, supplied 2026-10-29. The reported nested routes, image variant and component-owned overflow are intake observations, not a reproduced consumer-site run.

E2, T3: `dev-build-astro/scripts/lib/architecture/composition-checks.js:19,68,248,477` contains the component-name conversion and three separate route guesses. `verify-composition-coverage.js:135,549,831` separately guesses CUSTOM and TEMPLATE data locations.

E3, T3: `subroutines/phases/page-assembly.md`, CUSTOM step 7 and named-template step 8, defines `template` as the layout and `sources` as route/data/layout sources. `kit/pattern-page-map-writer.cjs:54` copies those declarations. `verify-page-map.js:38,87` already owns shape and built-route coverage. It does not establish one unique route source, duplicate-route exclusion, or template membership.

E4, T3: `design-create-compositions/kit/contracts.md`, Required Fields (page-level), Optional Fields (per section), and Required Fields (template-level), declares `page`, variants and unit-ID membership. `design-create-components/kit/contracts.md`, _component-map.json Schema, declares `astroComponent`, `imageVariant`, `imageVariantOf` and component states. The existing `_shared/libraries/component-loader/index.js:25` handles matched/inline/needs-creation states and bound component roots. Reuse that source resolution.

E5, T3: `_shared/scripts/family-membership.ts:206` already reads writer `unit_id` and `route`. `write-content/kit/contracts.md`, Manifest Schema, declares that association. Current coverage/architecture gate arguments do not supply the writer manifest. Its path must be wired explicitly, not discovered by a new folder search.

Existing tests to retain and extend:

- `bun run test:page-map`: existing `pass`, `pass-no-route-field`, missing/malformed/bad-shape/empty-route, missing/extra-route, data-route-mismatch and data-unparseable cases. Passed in the scratch baseline. These prove map validation, not the proposed composition join.
- `bun test --isolate ./.claude/hooks/tests/reader-consistency.test.ts`: architecture boundary and coverage boundary tests. The former tests checks 16/18. The latter checks authoritative `pages[]` membership and stale data. Neither currently proves arbitrary route/data locations or component-owned overflow.
- `bun run test:canonical-data-sources`, `test:n1-content-source`, `test:section-required-fields`, `test:section-content-purity`, and `test:image-prop-wiring`: preserve the existing content, variant, image and orphan checks while replacing their data-file selection. These are regression suites, not evidence that the new selection already works.
- `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`: preserve the shared component-loader cases for inline, needs-creation, unreadable matched entries, and flat/category-relative component paths.
- `test:approved-page-data` and the page-map writer integration in `.claude/hooks/tests/writer-proof.test.ts`: preserve approved-mirror provenance and actual writer/build output. Requiring page-map will require fixture bindings where absent.

Required additions: a renamed composition with unchanged `page`, nested CUSTOM route and arbitrary declared data path, image-variant import with an alias, a shared `[hub]/[slug]` route serving multiple declared families, split/markup inside the selected component, missing/reordered sections, dynamic CUSTOM source, missing/ambiguous page binding, missing member binding, and real orphan content. No dedicated check-17 self-test was found. Existing green tests alone cannot prove D1.

### Pitfalls and what removes them

R1: Blindly trusting the map could let a declaration name an unrelated source. Require its route-source selection to be unambiguous and compare imports/rendering in that file. Let the existing page-map gate own its current shape/dist/data-route guarantees rather than duplicating its entire validator.

R2: Source-path rewiring can break `verify-astro-architecture.js:983,997,1011`, direct callers in reader-consistency, existing coverage fixture runners, and `.render-coverage-report.json` consumers. Update callers and fixture bindings together. Preserve report keys unless a consumer change is explicitly included.

R3: Removing directory scans can accidentally remove stale-member/orphan detection. Preserve authoritative member-set comparison and per-data-file orphan checks. Do not claim a file is stale solely because it sits in a particular folder. The reader-consistency stale-member test needs an equivalent declared-membership failure, not deletion without replacement.

### Question missing from the fork

Q1a: Confirm the writer-manifest input used for TEMPLATE unit-ID-to-route joins. The current four-field page-map alone does not contain that association. This must be settled before a leaf is called ready.

## Q2. Footer consent action

### Pick, reason and cost

D2: Admit a closed link-or-action union for footer entries: ordinary `{label, href: string}` entries and `{label, href: null, action: "consent-open"}`. The existing `action` field distinguishes the forms, so a second discriminator is unnecessary. Reject unknown actions and an action combined with a navigable href. Keep desktop parent/item types unchanged unless separately requested.

Render the action as a native button wired to reopen the site's existing consent UI. Give that reopen control a declared marker, such as `data-consent-open`, in the same consent contract that declares `data-consent-accept`. Reuse the current consent state and persistence. Do not introduce a second consent manager.

Cost: small-to-medium. Validator acceptance is small, but renderer and projection consumers must change in the same leaf. Closure itself already skips null hrefs and needs no new action-specific branch.

### Rejected options

O5: Skip anything with any action string. Misspelled or unsupported actions become apparently valid navigation with no working control.

O6: Use `href: "#consent"` as the contract. A fragment does not declare the reopen behavior, although closure accepts it. That conceals the missing contract instead of fixing it.

O7: Only loosen `invalidLink`. A valid footer spec would then crash related-page projection or produce a null-href anchor.

### Evidence and proving tests

E6, T3, 2026-10-29: `scripts/lib/navigation/index.js:102` rejects null hrefs before closure. `addHref:54` already excludes non-string hrefs. `projectRelatedPageRoutes:21` normalizes every footer item without distinguishing actions. A scratch call using the reported action failed validation, and direct projection threw `TypeError: Cannot read properties of null (reading 'split')`.

E7, T3: composition contracts, Navigation Spec Schema, and `libraries/typed-nav-rendering.md`, Dispatch Table, currently describe links and menu parents, not a consent action. `subroutines/analytics/consent-lifecycle.md`, Dispatch Mode Closure, declares the accept control, but no reopen control.

Existing tests:

- `bun run test:nav-closure`, passed in scratch. Retain closed-graph, root-route, trailing-slash, orphan-page, declared-exclusion, noindex-auto-exempt, stale-exclusion, malformed-spec/manifest and spec-absent cases.
- `bun run test:canonical-data-sources`: extend `pass-related-page-routes`, `fail-related-page-routes-family-of-one` and `fail-related-page-routes-non-resident` to prove actions are excluded before normalization and never appear in related-link datasets.
- `bun run test:composition-rules` and `test:sb-consent-lifecycle`: preserve composition and consent lifecycle behavior. The latter passed its scratch baseline but does not prove reopening works.

Add accepted consent action, unknown/blank action, mixed href/action and ordinary bad-link cases. A browser fixture must accept or reject consent, dismiss the UI, activate the footer button by keyboard, and reopen the same UI without changing the stored choice merely by opening it. No existing fixture inspected proves this behavior.

### Pitfalls and what removes them

R4: `projectRelatedPageRoutes` is a concrete breaking consumer, even though closure already tolerates null. Filter action entries before container matching and sibling projection. Retain its existing link behavior.

R5: A marker-only button can be inert. Test the actual reopen interaction. Keep ownership with consent lifecycle and have the footer renderer invoke it. Q3's accept behavior does not require this new opener, so it creates no dependency between those leaves.

### Question missing from the fork

Q2a: Limit this change to the reported footer action. A general action registry or actions inside every menu type is additional scope.

## Q3. Consent-aware script execution

### Pick, reason and cost

D3: Keep the runtime gate. Read the existing consent mode/default. On deny-first builds, navigate in a fresh browser state, establish the pre-grant state, exercise the declared grant path, then poll the existing provider global and loader request.

For `simple_banner`, activate `[data-consent-accept]`. For `external_cmp`, exercise the existing `window` `consent_update` event bridge. Do not assume a `dataLayer.push` invokes that listener. Report this as bridge coverage, not proof of the external vendor's entire UI. `none/granted` keeps the current immediate-load path.

Prove that the provider loader has not been requested before grant. Do not require `window.gtag` to be absent: the consent-default stub legitimately defines it before the analytics library loads. Reuse the same runtime session and network evidence for before/after checks.

Cost: medium, a small mode dispatch plus runtime fixtures. Keep static consent-lifecycle checks for their different job. No new runtime gate or consent storage convention.

### Rejected options

O8: Skip consent sites. A loader that never runs after acceptance would pass.

O9: Preseed storage. This skips the grant wiring that is most likely to be broken and requires knowing project-specific storage keys.

O10: Send consent directly to `gtag`. That can bypass a broken accept/CMP bridge.

O11: Add another browser-based consent checker beside script-execution. It duplicates navigation, process ownership and evidence collection.

### Evidence and proving tests

E8, T3, 2026-10-29: `verify-script-execution.js`, `verifyScriptExecution`, navigates and immediately polls the two provider checks. It already reads analytics YAML and writes `.script-execution-report.json`. `verify-consent-lifecycle.js:280` consumes `config.privacy.consent`.

E9, T3: consent-lifecycle, sections 2/3, defines deny defaults and mode closure. `scripts/fixtures/consent-lifecycle/external_cmp-denied-pass/dist/index.html:13` uses `window.addEventListener('consent_update', ...)`. That fixture defines `gtag` before consent, proving why global absence is the wrong precondition.

Existing tests:

- `bun run test:script-execution-gate`, passed in scratch: `gtm-pass`, `ga4-pass`, `gtm-missing-fail`, the three open-tab retry cases, `no-config-noop` and `missing-config-path`. These use a stub adapter. None currently proves a consent transition.
- `bun run test:sb-consent-lifecycle`, passed in scratch: simple-banner wiring, missing-marker review, reject-only/cosmetic/expression-listener negatives, external-CMP bridge positives/negatives, denied-with-no-grant and region/default negatives. Preserve the distinction between a review-only missing marker and a blocking lifecycle defect.
- `bun run test:lead-trigger`, specifically `test/lead-trigger/e2e/shared-gtm-deferred.spec.ts`, already clicks `[data-consent-accept]` in a real deferred-GTM fixture. Reuse its fixture approach to prove a real transition, not just a stub returning true.

Add deny-first GA4 and GTM cases, absent/inert accept control, provider loader before grant, no loader after grant, working/missing CMP listener, and legitimate pre-grant `gtag` stub. Keep no-consent and adapter-cleanup behavior. Record new runtime states in the current report without deleting its existing check keys.

### Pitfalls and what removes them

R6: The current adapter fixtures cannot demonstrate browser consent behavior. Extend stub assertions for operation order and add a real browser fixture for the transition. Inspecting network lines only proves the request evidence the adapter actually exposes, not successful analytics delivery to an account.

R7: Static consent-lifecycle currently allows a missing accept marker as a review finding. A runtime test cannot select a control that is absent. Report the missing declared grant path explicitly, without guessed text selectors or storage fallback. Align the contract wording and gate description with that stricter runtime requirement.

R8: Persistent state or old network entries can fake the before/after result. Start with fresh consent state and scope evidence to this navigation. The existing report consumers and gate timeout are the integration surfaces to preserve. No real blepsis operation was introduced or live-tested in this consultation.

### Question missing from the fork

Q3a: Confirm that external-CMP coverage means the declared bridge, not the vendor UI. Also define the fresh-state mechanism using the existing browser adapter rather than a site-specific storage key.

## Q4. Text contrast background

### Pick, reason and cost

D4: Keep the existing numeric scorer where its ancestor-layer model is supported. Report `unresolved` when resolving the backing surface would cross an absolute/fixed/sticky box whose local layers remain transparent. Stop before borrowing an opaque background outside that positioned box. A solid backing within the box remains measurable.

Use the existing unresolved-to-pixel-evidence review path. Do not automatically mark the overlay text as passing. Sticky boxes may be conservatively unresolved even while unstuck. That is an explicit coverage cost, preferable to a false numerical failure.

Visible `aria-hidden` text remains in the census. Do not grant a blanket exemption from that attribute. The reviewer may establish that the particular GLJIVE word is pure decoration. An approved mockup or hidden accessibility-tree state alone does not establish the WCAG exception.

Cost: small code change and focused browser fixtures. Manual work rises for positioned text without its own backing. The current workflow already accepts unresolved evidence, so this adds no new report state or screenshot system.

### Rejected options

O12: `elementsFromPoint` as a paint/background oracle. Hit testing alone does not establish all painted layers, including pointer-events exclusions and pseudo-elements. Sampling corners also misses text-line and mixed-background cases. That needs a larger paint model and more maintenance than this fix warrants.

O13: Automatic screenshot pixel sampling in this gate. Glyph edges, anti-aliasing, images and mixed backings require a more substantial measurement method. Pixel review already exists for unresolved findings.

O14: Ignore all positioned text, or all `aria-hidden` text. The former throws away provable solid-backed cases. The latter can hide real visible-text defects.

### Evidence and proving tests

E10, T3, 2026-10-29: `measure-text-contrast.ts:117,194` collects ancestor backgrounds and composites them over white. Its image/gradient, opacity and pseudo-background branches already return unresolved. `subroutines/verify/text-contrast-measurement.md`, Unresolved handling, already permits pixel evidence or a styling repair.

E11, T3: Scratch fixture with a transparent absolute white-text header over a dark sibling section and white body produced two false `fail` findings at 360/1440. A scratch-only positioned-boundary prototype produced two `unresolved` findings, exit 0. Adding a solid dark backing inside that same positioned header produced zero findings across both widths. All 16 existing self-test cases still passed. This proves these narrow fixtures and compatibility, not a complete CSS paint model.

E12, T3: W3C [Contrast Minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), consulted 2026-10-29, exempts pure decoration and logotypes based on their function. [WAI-ARIA 1.2 aria-hidden](https://www.w3.org/TR/wai-aria-1.2/#aria-hidden) governs accessibility API exposure and can apply to visibly rendered content. My recommendation against an aria-hidden-only contrast exemption follows from those separate meanings.

Existing proof target: `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test`. Both unchanged baseline and scratch prototype passed: six DIST_ROOT negatives, mixed fail/pass/gradient/pseudo/large-text/scheme cases, unresolved-only, root-background and ancestor-opacity. Add absolute/fixed/sticky transparent overlays, an opaque backing inside the positioned box, a real low-contrast solid-backed overlay, and visible aria-hidden text. Do not weaken the existing opacity/image/pseudo cases.

### Pitfalls and what removes them

R9: Turning false fails into unresolved can be mistaken for proven contrast. Preserve explicit unresolved findings and the subroutine's rule that they do not count as measured passes. Existing report readers already accept this state.

R10: A positioned ancestor above an already opaque local backing does not invalidate that backing. Respect the first supported opaque local layer. The prototype retained existing ancestor-opacity conservatism. New fixtures must cover both outcomes.

R11: This narrow fix does not resolve every overlap caused by transforms, negative margins or arbitrary stacking. Do not describe it as full painted-background measurement. No report consumer needs a schema change for D4.

### Question missing from the fork

Q4a: Is the bounded goal to stop false numeric failures, accepting more explicit unresolved results? D4 chooses that goal. A requirement to numerically pass every overlay would require a different, more expensive leaf.

## Q5. Root route spelling

### Pick, reason and cost

D5: Accept `""` at `readBuildOriginRoutes` and let its existing normalization produce `/`. Keep rejection of non-string entries. Leave the kit producer unchanged.

Cost: very small, one rejected-value clause and a regression case. This fixes current installed build-origin copies as well as new ones, without requiring a rebuild or migration.

### Rejected options

O15: Producer-only normalization. Existing consumer repos and already-published artifacts still fail.

O16: Change both producer and reader. The reader change already handles both spellings, so the producer change adds no required behavior.

O17: Introduce a shared origin reader or route-normalization migration. The existing `file-route` helper translates emitted file shapes/URL policy, not this Astro pathname input. Reusing it here would mix different inputs and expand scope.

### Evidence and proving tests

E13, T3, 2026-10-29: `kit/pattern-build-origin.cjs:93` writes `pages[].pathname` verbatim. `_shared/libraries/finished-site-review/site-capture.ts:122` rejects empty strings before its own prefix normalization. `measure-text-contrast.ts:233,238` already accepts this spelling.

E14, T3: Scratch `.build-origin.json` with `routes: [""]` halted before the patch and returned `["/"]` after removing only the empty-string condition. Existing site-capture tests passed before and after, 12/12. The consumer-site 29-route result remains intake evidence, not my reproduction.

Existing tests: `bun test --isolate ./.claude/skills/test-verify/test/site-capture.test.ts`, particularly `readBuildOriginRoutes reads routes[] including /404.html`, `normalizes slashes and rejects non-string routes`, deterministic capture and the DIST_ROOT negatives. Extend normalization coverage with `["", "/", "about/", "/about"]`, expecting one root and one about entry. Retain non-string rejection and missing/non-array routes rejection.

Also retain `test/file-format-capture.test.ts` for flat `.html` routes and `bun run test:file-route` if touching the shared route library. D5 itself does not require touching that library. Neither of those suites was run in this consultation.

### Pitfalls and what removes them

R12: Treating empty string as a missing route would omit the homepage. Normalize it into the same deduplicated `/` entry already accepted today. Preserve `.html` paths and existing trailing-slash behavior.

R13: `captureFinishedSite` is the direct consumer of this reader. Its public route list and capture manifest remain unchanged for valid existing records. No identified valid consumer breaks. Keep the empty routes-array policy unchanged because #491 concerns an entry, not an absent route set.

### Question missing from the fork

Q5a: None required. Do not expand this into general route-policy repair.

## Q6. Leaf split

### Pick, reason and cost

D6: One epic with five leaves, one for each report: composition resolution (#483), footer consent action (#484), consent-aware runtime execution (#485), positioned contrast uncertainty (#490), and root-route acceptance (#491). Carry all five source references for chart traceability, but give each leaf only its own implementation and proving tests.

There is no semantic dependency between leaves. #484 owns reopening. #485 uses the existing accept/CMP paths. #483 does not need the root spelling change because page-map routes already require non-empty route strings. Shared documentation or gate-metadata files can create merge overlap, which is not a reason to combine behavior.

Cost: five bounded reviews and proof sets. Q1 is the largest leaf and needs its manifest input settled first. Q5 is independently ready. No new checker framework, shared registry, or cross-chart cleanup belongs here.

### Rejected options

O18: One broad checker rewrite. It couples static composition identity, navigation rendering, runtime consent and visual measurement without a shared implementation need.

O19: Group by skill or file. The consent/runtime/static checks deliberately prove different properties, and the two test-verify fixes use different evidence. A shared filename is not a behavior dependency.

O20: Make #485 wait for the new footer opener. Acceptance and reopening are separate interactions, and the current accept marker/CMP event already exists.

### Evidence and proving tests

E15, T1/T3, 2026-10-29: The operator's removal/simplicity instruction and carried locks require leaf-owned proof. The inspected consumers above show five distinct defects. The page-map, nav-closure, consent-lifecycle and script-execution self-tests all passed on unchanged scratch copies. Site-capture passed 12 tests, and contrast passed 16 self-test cases before and after their narrow scratch prototypes.

Q6 has no runtime test. Its proof is that each leaf's done criteria name its own real tests and negative cases from Q1-Q5. `cheap` is explicitly insufficient under the carried lock. Do not invent a test that counts five leaves or checks exact prose.

### Pitfalls and what removes them

R14: A five-leaf chart can still conceal missing contracts. Resolve Q1a and Q3a before those handoffs. Include validator, projection and actual reopen behavior together in #484 so it does not close on mere schema acceptance.

R15: Concurrent edits to verification descriptions or consent lifecycle text can conflict. Keep changes local to each leaf's actual behavior and reconcile file overlap at merge. Do not add semantic ordering that the code does not require.

### Question missing from the fork

Q6a: No additional operator choice. Keep report ownership and consumer compatibility explicit in each leaf rather than creating a sixth integration leaf.

## Measurement limits and cleanup

All executions and experimental changes were in `/tmp/declared-facts-B-5ubspksj`, with project dependencies linked from the checkout. Node self-tests used their existing fixture/stub paths. Bun was 1.4.4. The scratch copy initially needed the existing integration/schema files and `CLAUDE_PROJECT_DIR` to reproduce repository imports/root detection, after which the reported baseline suites passed. These setup failures were not source defects.

No real consumer site, production analytics endpoint or external CMP UI was exercised. No Q1/Q2/Q3 implementation was made. The Q4/Q5 scratch prototypes and fixtures were discarded after recording the results. This returned file is the only repository write by Slot B.
