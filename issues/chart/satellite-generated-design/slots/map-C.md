# Map C: satellite-generated-design

Slot C, blind map. Sources inspected are named inline. INTAKE.md reports are treated as unverified intake except where the destination source confirms the mechanism.

## 1. Current state

### 1.1 Pool-profile and slot machinery today

- F1: The pool is 16 profiles in `.claude/skills/dev-render-satellite/profiles.json`. Each profile fixes heading and body fonts, type scale, line height, spacing, radius, border, shadow, surface rhythm, section/card/hero padding, hero alignment, and supported theme modes.
- F2: `.claude/skills/dev-render-satellite/scripts/profiles.ts` loads and validates that pool per renderer version (`loadProfilePool`, `profileById`, `assertPoolDistinct`), hydrates font faces from `fonts.json` (`fontFacesFor`), and loads profile-keyed header offsets (`loadHeaderMeasurements`). Frozen copies sit in every `renderers/<v>/` that carries `profiles.json`, `fonts.json`, `fonts/`, and `header-measurements.json`.
- F3: Slots are a second fixed pool. `modules.json` and `render-page.ts` `RENDERED_MODULES` fix 4 header_nav, 4 hero, 2 hierarchy, 4 columns, and 4 footer modules. `variant-assignment.ts` `seededAssignment` picks each slot by `sha256(site|seed|slot|version) mod count`, so the same small set recycles on every network.
- F4: Network spread is name-spread, not look-spread. `variant-assignment.ts` `assignProfiles`, `pickProfileForSite`, `assignNetworkPairs`, and `ensureNetworkAssignments` guarantee distinct profile ids and distinct (hero, columns) and (header_nav, footer) pairs, skipping ids already recorded in sibling `variant-assignment.json` files. Nothing compares rendered pixels, which is the #403 and #407 mechanism.
- F5: The renderer consumes the assignment everywhere. `site-dist.ts` `runPipeline` calls `resolveVariantAssignment`, resolves `fontFacesFor`, passes the profile into `tokensToStylesheet` in `templates/styles.ts`, copies profile fonts (`copyProfileFonts`), and preloads one face (`fontPreload`, body 400 only, the #396 defect). `templates/styles.ts` turns profile axes into `--profile-*` variables and keyed pinned-header offsets. `render-page.ts` `headerModule`, `siteMenu`, `heroModule`, and `footerModule` render the named slots, which is why `nav-minimal` vs `brand-left` and `grid` vs `single-line` can look identical.
- F6: Chrome has no model input at all. Header, footer, and phone menu come from `templates/context.ts` (`nav` built from section roots plus About), `render-page.ts`, and the `styles.ts` menu block. `mobile_menu` comes from the chrome plan in `site-dist.ts`, not from any design.

### 1.2 Model-designed today

- F7: `design-satellite-homepage` designs the homepage only. `design-prep.ts` emits one network-plan unit, then one site-design unit per site (parallel, max 5, per `SKILL.md` Phase lane). `subroutines/units/network-plan.md` writes one distinct industry-derived direction per site. `subroutines/units/site-design.md` gives the designer only industry, direction, home body, display sidecar, and photos, and explicitly forbids a wireframe, house style, fixed sections, or reference catalog.
- F8: The site design output is `05-design-system/homepage-design/` (`manifest.json`, `home.html`, `home.css`, fetched fonts). `homepage-design-render.ts` `resolveHomepageDesign` binds copy, display, nav, route, contact, and photo markers into `home.html`, `verifyDesignFonts` checks font files, and `designStylesheet` emits the design CSS. The renderer still owns head, header, nav chrome, and favicon, and inner pages never see `home.html` or `home.css`.
- F9: The design does leak site-wide in one place. `site-dist.ts` dumps `designManifest.palette` into `05-design-system/tokens.yaml`, so a designed site's inner pages use the design palette through `tokens-css.ts` `parseTokensYaml`, but with the pool profile's fonts, spacing, and slot modules. Homepage and inner pages therefore already disagree in fonts today.
- F10: The design path carries the build-time defects this chart inherits. `homepage-design-render.ts` `designStylesheet` writes `@font-face` with no weight or style and `DesignFontPlan.files` carries only `{src, name}` (#410). `_shared/libraries/homepage-design.ts` `parseHomepageDesignManifest` checks only that `palette` is an object, while `tokens-css.ts` `hexMap` rejects brand keys outside `accent`, `accentHover`, `onAccent` (#411). `site-dist.ts` writes a dark-only palette unchanged while `satellite-tokens.schema.json` requires `semantic.colors.light` and `satellite-tokens.mjs` `projectTokens` reads only the light scheme (#414). `unit-outcomes.ts` `fileBytes` returns null for a directory, so the homepage-design phase cannot close by its documented path (#413), and `record-homepage-chain.ts` `closeDesignPhase` hides that refusal behind a fallback (P5).

### 1.3 Every consumer of profiles and slots found

- Renderer core: `profiles.ts`, `profiles.json`, `fonts.json`, `fonts/`, `header-measurements.json`, `variant-assignment.ts`, `site-dist.ts`, `render-page.ts`, `templates/styles.ts`, `templates/context.ts`, `tokens-css.ts`.
- Assignment and repair: `variant-assignment.ts` (`assignProfiles`, `pickProfileForSite`, `occupiedProfilesForSite`, `pairKeys`), `apply-review-repair.ts` `mergeRepairSlots` and `applyReviewRepair`, `test-audit-satellite-network/scripts/verify-rendered-review.ts` (`profileFinding`, judged profile repair, `REVIEW_PROFILE_BOUND`), and `prepare-rendered-review.ts`.
- Review expectation: `verify-rendered-review.ts` builds the expected `design_profile` from `profileById` (fonts, spacing, radius) and fails captures whose measured block differs. `_shared/libraries/satellite-site-capture.ts` and `homepage-design.ts` `homepageDesignFamilies` already special-case the designed homepage against that profile expectation.
- Tests: `dev-render-satellite/test/design-profiles.test.ts`, `profile-assignment.test.ts`, `profile-repair.test.ts`, `variant-assignment.test.ts`, `variant-geometry.test.ts`, `design-profiles-evidence.ts`, `phone-chrome.test.ts`, `scheme-foreground.test.ts`, plus frozen-renderer suites (`freeze-renderer.test.ts`, `renderer-pair-release.test.ts`, `render-frozen-*.test.ts`, `record-expectations.ts`). The 2026-09-29 LESSONS.md entry on frozen mirror sync says any renderer data change strands these until mirrors sync and expectations re-record.
- Freeze and release: `freeze-renderer.ts` bundles `render-bundle-entry.ts` into `renderers/<v>/render.js` and copies `modules.json`, `profiles.json`, fonts, and asset files, then re-records expectations. A profile removal that does not bump and freeze a new version changes nothing for network-build, which runs frozen bundles.
- Schemas and token generation: `satellite-tokens.schema.json`, `lib/satellite-tokens.mjs`, `design-create-design-system/scripts/generate-satellite-tokens.ts` (persona-generated tokens for undesigned sites, which always writes both schemes), and `verify-satellite-tokens.mjs`.
- Logos and favicons: `design-bootstrap-image-slots/scripts/generate-logo.mjs` picks 1 of 8 families in `.claude/shared/logo-templates/` by seed hash with no network uniqueness, and `_lib/text-rendering.mjs` hardcodes `systemFontStack = 'Arial, Helvetica, sans-serif'` (#399). `dev-render-satellite/scripts/favicon-assign.ts` `planFavicons` takes the first free candidate from `.claude/shared/favicon-marks/catalog.ts` `markCandidates`, which is always `roundel:ring:<letter>` when initials differ (#405). `render-page.ts` `headerModule` brands the header with the favicon PNG plus business-name text and never reads `06-images/logo.svg`, which `site-dist.ts` only hashes for the bootstrap stamp (#406, P8).
- Content templates that fix page shape: `write-satellite-content/subroutines/targeted/page-kind-topic_hub.md`, `page-kind-about.md`, and `page-kind-contact.md` fix section order for every site (#408, #409). The contact template also mandates the no-reply note left by the #297 fix (P3).
- Blueprint and phases: `satellite-network-v2` phases `network-homepage-design`, `network-build`, `network-photo-gate`, and rendered review. `design-prep.ts` also emits `renderer-upgrade.json`, so design and renderer version already travel together.

## 2. Forks

### D1: What replaces the pool

- O1: Extend the homepage design into one per-site design package. One design session per site writes palette, fonts, chrome, and a layout per page kind. The renderer only binds content, photos, links, and tokens into that design and owns head, safety, and accessibility invariants.
- O2: Per-page design sessions. Every page kind on every site gets its own session and its own HTML and CSS.
- O3: Keep a renderer component library but let the model pick and parameterize components per site.

Pick O1. O2 multiplies sessions by page kinds, breaks visual coherence inside one site, and makes network comparison unbounded. O3 is the pool with a model picker and keeps P1 and P6. O1 matches lock 4 if "look different across the network" means sites differ from each other, and it keeps one design system per site, which lock 3's industry fit needs. O1 breaks the current split where the renderer owns chrome, so the binding contract must grow beyond homepage copy markers to chrome and page-kind regions.

### D2: What "your own specific front end design skill" names (lock 2)

- O1: It names `design-satellite-homepage`, the repo's own satellite design skill, extended from homepage-only to the whole site.
- O2: It names the vendored Impeccable frontend design contract at `_shared/libraries/impeccable-design-contract/` (upstream `pbakaus/impeccable`, commit `aee6ce9352b842217b3f57c78296a7a4fa35a7f3`, retrieved 2026-08-08 per its INDEX.md, with Anthropic frontend-design attribution in NOTICE.md), used as the quality rulebook inside the design sessions.
- O3: It names no repo skill. It means the model's own frontend design ability, with the repo supplying only industry, content, and photos.

Pick O1 as the thing being extended and O2 as its rulebook. The operator said designs should use "your own specific front end design skill", and the only satellite-specific design skill in the repo is `design-satellite-homepage`. Its site-design subroutine already states the working method: industry and direction only, no wireframe, no house style, no reference catalog. Impeccable is present only as a deterministic anti-pattern contract with advisory rules, not as a satellite design generator, so it can judge and steer but cannot be the generator. O3 alone repeats the current failure mode where an unsteered model converges on the same safe layout per site.

### D3: How "completely randomly generated" is made real

- O1: Free generation per site with no steering beyond industry. Sessions are independent and blind to sibling designs.
- O2: Free generation per site, plus a network directions step that gives each site a different industry-derived direction before any design session runs, as `network-plan.md` already does for homepages.
- O3: Seeded random picks from generated design tokens (fonts, palette, spacing) assembled by code, with the model only styling.

Pick O2. A language model is not a random source. Left to O1, independent sessions converge on the same hero, card grid, and footer because that is the model's default for an industry. O2 is the existing mechanism that produced the varied results the operator praised in message 1, and it spreads difference at the direction level instead of the slot-name level. O3 rebuilds the pool inside a generator and invites P7. Under O2, difference is checked on rendered pages, not on direction strings, so two directions that render alike still fail review.

### D4: What the renderer still owns

- O1: The renderer owns everything except homepage body (today). Rejected by locks 1, 4, and 5.
- O2: The renderer owns only invariants: head, token and font emission, photo and link binding, form or contact binding, contrast and font-face correctness, no-script and no-raw-HTML rules, 404, sitemap, and asset hashing. All visible layout and CSS come from the site design package.
- O3: The renderer owns nothing. Design sessions write final HTML per page.

Pick O2. O3 makes every correctness defect in section 1.2 unfixable once, at scale: font weights (#410), dark-only tokens (#414), contrast (#415 pattern), CLS (#396 pattern), and contact functionality (#409) would be re-decided per session. O2 removes the whole class of "design check and build disagree" (P2) only if the design-time validator and the renderer share one contract implementation, which is D5.

### D5: One design contract or two

- O1: Keep a loose manifest parse at design time and strict checks at build time (today).
- O2: One shared contract module validates the full design package at save time: palette keys and schemes against the same code the renderer runs, font files with weight and style parsed from the fontsource file name, every page-kind layout present, chrome present, contact method present. Build runs the same validator and adds nothing new.
- O3: Validate only at build, and route every build halt back into a design repair handoff.

Pick O2, with O3's repair route kept for defects only a render can show (contrast on real photos, CLS). #411, #413, and #414 are all one defect: two rulebooks. O2 removes that class. O3 alone keeps halting network-build mid-network, which blocks every later site.

### D6: Fonts

- O1: Keep pool fonts and `fonts.json` for inner pages.
- O2: All fonts come from the design package through `fetch-font.ts`, as homepage fonts already do. `designStylesheet` writes each `@font-face` with the weight and style decoded from the fontsource file name, and preloads the faces the first viewport actually uses (heading 400 and body 400 and 700 at minimum), not one fixed face.
- O3: System font stacks only.

Pick O2. It fixes #410 at the contract, and it removes the one-preload rule instead of patching its pick (P4, #396). Preload count must be bounded and measured, because preloading every face trades CLS for bandwidth. The bound belongs in the audit, not in a fixed number copied from #372.

### D7: Logo and favicon

- O1: Keep the 8 logo families and 24 favicon marks, spread them better across the network.
- O2: Generate the logo and favicon inside the site design session, as part of the design package: the model draws an SVG mark using the site's palette and fonts, and the renderer derives the favicon from that mark. Header brand uses the logo, not the favicon PNG.
- O3: Keep code-generated marks but add network-wide uniqueness and per-site fonts to the existing generators.

Pick O2. O1 and O3 keep a finite catalog, and a finite catalog cannot satisfy "no predictable patterns" for networks larger than the catalog (8 logo families for 10 sites is the #399 arithmetic). O2 also fixes #406 by construction: the header brand and the generated mark become the same artifact, so a generated-but-unused logo (P8) cannot recur. Risk: model-drawn SVG quality varies. The design validator must reject SVG with no viewBox, external references, or text in a font the package does not ship.

### D8: Contact pages

- O1: Keep the no-reply note.
- O2: Every contact page carries a working contact method supplied as a site fact: a published email as `mailto:`, a phone as `tel:`, or a form only if a real endpoint exists in the network config.
- O3: Let the design session invent the contact method.

Pick O2, and it needs an operator answer (Q3). O1 is P3, fixing the broken form by removing contact. O3 invents addresses, which the contact template correctly forbids today. Where no contact fact exists, the honest fallback is the business's own published details from `entity_intake`, never a fabricated form.

### D9: Page-kind layouts and writer outlines

- O1: Design package carries one layout per page kind per site. The writer's fixed section order stays, but its rendered presentation (list vs cards vs editorial index, heading treatment, child excerpts, images) is designed per site.
- O2: Also rewrite writer outlines per site so section order itself varies.
- O3: Renderer keeps one hub, about, and contact rendering for all sites.

Pick O1 for this chart. #408 and #409 are presentation and outline together, but INTAKE.md puts writer outline and phrasing repeats (#397, #398, #400) off route. O1 fixes what a reader sees: a hub can be a card index, an editorial list with excerpts and dates, or a grouped guide, using data the renderer already has (child title, URL, photos). It does not fix identical H2 skeletons. That limit must be stated in the chart, not hidden. Headings that print template part names ("Topic intro", "Linked subtopics") are a validation defect, not a design choice, and belong in O1's validator as a banned-heading check on rendered output.

### D10: How difference across a network is proven

- O1: Keep counting distinct ids (profiles, slots, directions).
- O2: Rendered comparison only. Extend the existing rendered review, which already fails look-alike pairs even when ids differ (`test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`), to every page kind and to chrome at phone width, and make its repair route redesign the site package rather than re-pick slots.
- O3: Automated screenshot similarity scoring with a threshold, no human-style review.

Pick O2. O1 is P1 by definition. O3 needs calibration the repo does not have and would become a second rulebook (P2). O2 reuses the one judge that already sees pixels. Its repair must be a design repair with a stated reason (peer, page kind, region, captures), capped by the existing `DESIGN_REPAIR_ALLOWANCE` of 2 in `homepage-design.ts`, and a second failure on the same pair must block for the operator instead of looping, replacing today's `REVIEW_PROFILE_BOUND` halt with a design equivalent.

### D11: Already-built networks and frozen renderers

- O1: Delete profiles everywhere, including frozen `renderers/<v>/`.
- O2: Freeze a new renderer version with no pool and no slot modules. Frozen versions keep their pools and keep rendering pinned sites byte-identically. A site moves to the new renderer only through the existing `renderer-upgrade.json` path, and only after a design package exists for it.
- O3: Migrate every existing site's `variant-assignment.json` automatically at build.

Pick O2. Profiles are append-only per renderer line by design (`profiles.ts` header: a recorded site profile must still resolve), and sites in the wild pin 1.10.8, 1.11.2, and older. O1 breaks every pinned network on its next framework update. O3 silently changes live sites' looks. Under O2, removal means "the new renderer has no pool", and old records keep resolving against their own frozen pool. That is also what the 2026-09-29 frozen mirror lesson requires: sync mirrors, reseal closures, re-record expectations for shipped versions, bundle logic for old versions untouched.

### D12: Theme modes

- O1: Keep persona-derived theme mode (`siteThemeModeForId`) choosing light, dark, or both, and require the design to supply those schemes.
- O2: The design session chooses the mode as part of the design, and the token schema requires exactly the schemes that mode names (the `allOf` if/then shape the #414 reporter already proved locally).

Pick O2. Persona-hash mode is another seeded pool pick, and it is what makes dark-only designs illegal under the current schema. Under O2, #414 closes at the schema, and `satellite-tokens.mjs` must project the scheme the mode names instead of always reading light.

## 3. Practitioner questions

Tier 1 is a primary standard or the vendor's own docs. Tier 2 is a named practitioner's published system. Tier 3 is repo-local evidence.

- Q-P1 (Tier 1, W3C, WCAG 2.2 Recommendation, 2023-10-05): does every generated palette pass contrast on real rendered text, including text over photos and elevated surfaces, in both schemes? This is the #415 and #367 pattern. Generated CSS makes per-site contrast a design-time check, not a profile property.
- Q-P2 (Tier 1, MDN, `@font-face` and `font-display` docs; Google web.dev, font best practices and CLS guidance): which faces does the first viewport need, and what does preloading all of them cost on a phone connection? #396 shows one preload failing CLS at 0.335 and four preloads passing at 0. Someone who ships generated sites asks for the measured middle, per design, not a rule.
- Q-P3 (Tier 2, pbakaus/impeccable, commit `aee6ce9352b842217b3f57c78296a7a4fa35a7f3`, retrieved 2026-08-08 in the local contract INDEX.md): which anti-patterns does free generation produce most (the contract names ai-color-palette, overused-font, nested-cards, monotonous-spacing, icon-tile-stack)? A practitioner asks whether the design skill's bans are checked on output or only advised. In this repo they are advisory and non-blocking, so free generation will produce them.
- Q-P4 (Tier 3, repo): what stops ten independent sessions in the same industry picking the same font pair and the same hero? The network-plan direction is the only current answer, and `check-homepage-directions.ts` checks direction strings, not rendered results.
- Q-P5 (Tier 3, repo): what is the repair budget per site, and what happens when it runs out mid-network? Today it is 2 design repairs (`DESIGN_REPAIR_ALLOWANCE`), then the site blocks. At whole-site scope every design defect spends from the same budget.
- Q-P6 (Tier 1, schema practice in this repo): where does the design contract live so the design checker, the renderer, the token schema, and the OG and image loaders cannot drift? #411 and #414 are drift between four readers of one palette.
- Q-P7 (Tier 3, repo): what does a design cost when it covers 15 page kinds instead of 1, and who checks the kinds nobody screenshots? Hub, about, contact, thank_you, and 404 are where the current network was rejected.

## 4. Pitfalls over the work's lifetime

Each pitfall names what removes it and its P1 to P9 check.

- R1: Name-only variety returns as direction-only variety. Ten distinct direction strings render as the same layout. Removed by D10 O2 (rendered comparison on every page kind and chrome) plus a done-criterion that a network probe shows screenshot pairs, not id tables. Checks P1, P7.
- R2: Design check and build disagree again on a new field (page-kind layout keys, chrome regions, logo SVG). Removed by D5 O2: one shared contract module used by the design validator and the renderer, plus a probe that feeds a deliberately invalid package to both and requires the same halt code. Checks P2.
- R3: A build halt mid-network strands earlier sites on a new dist and later sites on an old one. Removed by validating every site's package before any site renders (the design checks in `runPipeline` already run before `rmSync(distDir)` per site; extend that to a network preflight), and by keeping the design repair route for render-only defects. Checks P2, P9.
- R4: The contact fix removes contact again under deadline pressure. Removed by D8 O2 as a validator rule: a contact page with no `mailto:`, `tel:`, or real form endpoint fails the design check. Checks P3.
- R5: Font fixes patch one case (preload this face, allow this weight) and keep the bad rule. Removed by D6 O2: weight and style come from the font file name at the contract, and preload is derived from the design's first-viewport faces and measured by the audit. Checks P4.
- R6: Phase-close and outcome recording hide failures again (`fileBytes` null on a directory, `closeDesignPhase` fallback). Removed by fixing `unit-outcomes.ts` to hash a directory's files as the artifact revision, deleting the fallback, and adding a done-criterion that `network-homepage-design` (or its successor phase) closes by its documented `advance-phase` path on a real network. Checks P5. This must land before the design phase grows, or the bigger phase will not close either.
- R7: Fixed outlines survive inside the design package as the model's own default skeleton. Every hub is still intro, list, next steps, now with different CSS. Removed partly by D9 O1 (presentation varies) and by the banned-heading check. The remaining outline risk is off route in this chart and must be named as a known leftover, not claimed fixed. Checks P6.
- R8: First-free and catalog picks return in fonts, directions, or marks. Removed by D7 O2 (marks generated, not catalogued) and by checking font pairs across the network in rendered review, not in a picker. Checks P7.
- R9: Generated assets are produced and never used, as `logo.svg` is today. Removed by a done-criterion that greps each built dist for the logo asset in the header and the favicon derived from it, on every site. Any asset the pipeline stamps must have a named reader in the renderer. Checks P8.
- R10: A repair re-renders one page kind and is rechecked only there, while the design change moved shared chrome or tokens. Removed by making the repair unit the whole site package, and by re-running rendered review on all page kinds and both schemes for a repaired site (P9). Checks P9, P1.
- R11: Frozen renderer suites strand after the new version freezes (2026-09-29 lesson). Removed by D11 O2 plus a leaf that syncs mirrors, reseals closures, and re-records expectations, with old-version expectations unchanged.
- R12: Integration defects surface only on the first real network (2026-09-29 last-leaf lesson: 17 defects found serially). Removed by a thin live probe from the first leaf: one real 3-site network carried from design through build, audit, and rendered review before any leaf is called done, with fixtures built from that real output.
- R13: Model cost grows silently because each repair re-sends full content and photos. Removed by the cost bound in section 6 and a recorded per-network session count in the phase log.

## 5. Already-built networks

- Sites pinned to frozen renderers (1.11.2 and older) keep their pool, slots, fonts, and `variant-assignment.json`. Nothing in this chart edits a frozen `render.js`, `profiles.json`, or expectation file for a shipped version.
- A site gets generated design only when it enters the design phase and a package is saved, then upgrades through `renderer-upgrade.json`. Until then it renders exactly as today.
- Networks with a saved homepage design keep it as the seed of the site package: its palette and fonts already become `tokens.yaml`, so extending it is cheaper than redesigning. Its `home.html` bindings stay valid if the binding contract only grows.
- Networks rejected at the human gate get redesigned by re-entering the design phase, not by repair rounds that re-pick slots. Their recorded review findings become design repair reasons.
- Archived sites and their held favicon marks stay out of any new assignment, as `planFavicons` already handles.

## 6. Cost and speed

- Current cost per network: 1 network-plan session, then 1 design session per site (max 5 parallel per `design-satellite-homepage` SKILL.md), plus display-copy and photo-gate units, plus at most 2 design repairs per site.
- Proposed cost under D1 O1 and D3 O2: the same shape. 1 directions session, 1 design session per site covering homepage, inner page kinds, chrome, logo, and favicon, plus at most 2 design repairs per site. Sessions per network stay `1 + sites + repairs`, bounded by `1 + sites * 3`.
- The naive alternative, one session per page kind per site, costs `sites * kinds` (15 page kinds exist under `write-satellite-content/subroutines/targeted/`) and is rejected in D1.
- What bounds cost: the repair allowance (2), the max-5 parallel dispatch, design sessions reading only spec, direction, content, and photos (no sibling designs), and a rule that a repair changes the smallest region named in the finding rather than redesigning the site.
- Wall-clock: sites are independent, so a 10-site network is 2 parallel waves of design sessions plus repairs. Build and audit stay per site and unchanged in shape, except rendered review now covers more page kinds.
- Risk to the bound: whole-site packages are larger outputs than a homepage fragment. Token cost per session rises even though session count does not. If a session cannot hold all page kinds for content-heavy sites, split by page-kind groups inside the same site session order, never by adding a second design authority for one site.

## 7. Suggested leaves and dependencies

- L1: One design contract. Extend the shared homepage-design module and the token schema so one validator covers palette keys and schemes (D12), font weight and style (D6), page-kind and chrome presence, logo SVG rules, and the contact-method rule. Fixes the #410, #411, and #414 class at save time. No dependencies.
- L2: Directory unit outcomes. Fix `unit-outcomes.ts` so a directory output hashes and completes, and remove the `closeDesignPhase` fallback. Fixes #413 and P5. No dependencies. Land early, because every later leaf closes phases through it.
- L3: Renderer without pool or slots. New renderer version: delete the pool and slot path from the running source, bind the site design package for chrome and every page kind, keep invariants (head, tokens, fonts, photos, links, 404), and keep the logo in the header. Depends on L1.
- L4: Design skill extension. `design-satellite-homepage` becomes a whole-site design skill: directions per network, one package per site (palette, fonts, chrome, page-kind layouts, logo, favicon), using the Impeccable contract as its rulebook (D2). Depends on L1 for the output contract.
- L5: Logo and favicon generation inside the design package, favicon derived from the mark, and retirement of the catalog pickers for new-renderer sites. Depends on L4. The shared catalogs stay for frozen renderers.
- L6: Page-kind presentation and contact. Hub, about, contact, thank_you, and 404 presentation from the package, child excerpts and images on hubs, banned template-part-name headings, and the contact-method validator rule. Depends on L3 and L4. Writer outline changes stay off route.
- L7: Rendered review and design repair. Extend look-alike review to all page kinds and phone chrome, replace slot and profile repair with design repair, cap by the existing allowance, and block to the operator on a repeat pair failure. Depends on L3.
- L8: Freeze, mirrors, and migration. Freeze the new renderer, sync frozen mirrors, reseal closures, re-record expectations, and wire `renderer-upgrade.json` so designed sites upgrade and undesigned sites stay pinned. Depends on L3. Old-version expectations must not change.
- L9: Thin live probe, running from L3 onward and repeated at the end. One real 3-site network in one industry, design to human gate, with screenshot pairs per page kind, Lighthouse and contrast results, session counts, and a dist grep for logo use. Depends on L3 and L4 for its first run.

Real dependency order: L1 and L2 first and parallel. L3 after L1. L4 after L1, parallel with L3 once the contract is fixed. L5 and L6 after L3 and L4. L7 after L3. L8 last in code, but its expectation work starts when L3 freezes the version number. L9 is not a final leaf. It is the integration check the 2026-09-29 lesson requires from the start.

## 8. Questions the locks do not answer

- Q1: Lock 4 says custom page templates must look different across the network. Does different mean per site (one design system per site, its page kinds coherent) or per page (the same page kind on one site may also differ page to page)? Map C assumes per site.
- Q2: Lock 2's "your own specific front end design skill": is that `design-satellite-homepage` extended, the Impeccable contract, or the model's unaided design ability? Map C picks the first, with Impeccable as rulebook. If the operator names a different skill, D2 and L4 change.
- Q3: What contact method may a contact page offer where the client has published none? Email and phone need a real fact source. A form needs a real endpoint and an owner for submissions. Without an answer, D8 cannot close #409 honestly.
- Q4: May a dark-only design ship (lock 3 allows industry fit to choose it), and must every site still pass light-mode audit checks? D12 assumes the design chooses and the schema follows the choice.
- Q5: How many design sessions and repairs per network is the operator willing to pay for, and is max-5 parallel dispatch a hard limit or a default?
- Q6: For already-built networks, is a full redesign of a rejected network acceptable, or must the saved homepage design be preserved and only extended?
- Q7: Are logo and favicon inside "every design", so the model draws them (D7), or does the operator want them kept code-generated and only spread better?
- Q8: What counts as an industry design system where one network holds several site types (`info_or_blog` and others)? One direction per site derived from the network's industry, or per site type?

## Bottom line

Remove the pool by making the per-site model design the only design: one design package per site (palette, fonts, chrome, every page kind, logo, favicon), one shared contract that the design checker and the renderer both run, a renderer that keeps only correctness invariants, and rendered screenshot comparison as the only proof that sites differ. Keep every frozen renderer untouched so built networks do not move. The two things that will sink this if skipped are the single contract (L1) and the thin live probe from the first leaf (L9). Both are cheap early and expensive late.
