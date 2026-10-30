# Territory map, slot C: seeds 496-504

Evidence key. `[code]` = better-than-training, inspected in this repo at HEAD `654f303d`, 2026-10-29. `[pract]` = practitioner judgment. `[model]` = model knowledge, searches named inline. File paths are under `/home/ivan/Work/infra/tamdoma/framework/`.

## 1. Per report

### 496 Second design cycle cannot dispatch display copy: CONFIRMED
- `design-satellite-homepage/scripts/design-prep.ts:displayCopyHandoff` hardcodes id `...-1`; both emit sites (the binding-repair branch and the no-display-copy branch in the per-site loop) write only `if (!existsSync(...))`. `[code]`
- The fix pattern already exists in the same file: `planGeneration` counts past DONE logs via `logIsDone`; `siteHandoff` puts cycle+revision in its id. Display copy is the one handoff kind left out. `[code]`
- Nothing else needs the generation: `record-design-step.ts` matches evidence by handoff path, and the design manifest lists design units only. The fix is local to design-prep plus a test. `[code]`

### 497 Rendered-review capture fails on custom {{{nav_links}}} chrome: PARTLY (core mismatch real, three sub-claims already fixed or off-contract)
- `{{{nav_links}}}` does not exist in this repo. `_shared/libraries/site-design.ts:checkPackageRender` requires exactly one `{{{nav}}}` in chrome.html, and `site-package-render.ts:HTML_BINDING_RE` expands only body/items/nav/logo/client_link. `{{{nav}}}` always becomes `details.site-menu` via `packageMenuHtml`. The consumer ran renderer `1.12.1-local`: its custom menus are off-contract here, not a permitted variant. `[code]`
- The crash is already fixed: `page-measure.mjs:captureMenuOpen` returns an all-false measured failure when no summary exists, never throws. `[code]`
- The stale-capture claim is disproved at HEAD: `_shared/libraries/satellite-site-capture.ts:measurementIdentity` hashes the bytes of page-measure.mjs (plus capture and prep sources) into both the request fingerprint and per-peer recapture in `prepare-rendered-review.ts:requirementsFingerprint/peerCaptureCurrent`. No `CAPTURE_CONTRACT_VERSION` remains. `[code]`
- `JS_PINNED_COVER` already derives pinned from computed `position: sticky|fixed`, not a `data-behaviour` selector. `[code]`
- What stays true: every measure resolves chrome through `JS_CHROME_ROOT` (`.site-topbar ?? .site-header ?? details.site-menu.closest('header')`) and `EXPR_MENU_STATE`/`EXPR_PHONE_HEADER` query `details.site-menu`. Chrome outside those hooks measures as failure fields (empty brand, toggle false, `rows: null`), and `verify-rendered-review.ts:measuredStateFailures` fails null rows. One vacuous pass remains: root found but no rendered menu `ul` returns `rows: 0, overflow_px: 0` in `EXPR_HEADER_FIT`. `[code]`

### 498 Side-rail menus fail header_fit rows: CONFIRMED, with one correction
- `EXPR_HEADER_FIT` counts distinct `offsetTop` over rendered `li`s, so a vertical rail scores one row per link. The rubric line in `rendered-satellite-review.md` (header state) fails `rows` over 1 with no rail exception. `[code]`
- Correction to the seed: the rows rule is not rubric-only. `verify-rendered-review.ts:measuredStateFailures` fails `rows > 1` or non-number in code, and the measured cross-check requires the reviewer to fail what measures fail. A rubric-only exception (the consumer's local fix) conflicts with the verifier. `[code]`

### 499 Prep rerun empties renderer-upgrade.json: CONFIRMED
- `design-prep.ts` builds `upgradeSiteIds` only from this run's `designUnits` and unconditionally `writeJson`s `renderer-upgrade.json`. A zero-unit rerun writes `site_ids: []`. `[code]`
- No other path rescues the version: `dev-render-satellite/scripts/render-sites.ts:resolveRendererVersion` falls back to the build record pin (1.12.1) when the site is not upgrade-listed. `[code]`
- Plan-only runs already leave the file untouched (tested in `design-prep.test.ts`). Only full zero-unit runs clobber. Nothing anywhere clears the file after a build consumes it. `[code]`

### 500 Renderer emits only a collapsed details nav: CONFIRMED at source
- `site-package-render.ts:packageMenuHtml` is the single nav form for every package site; label comes from `chrome.menu_label` (default "Menu"), markup and icon span are fixed. Same string present in frozen `renderers/1.12.0` and `1.13.2` render.js. `[code]`
- The design lane is only told to style the toggle: `design-satellite-homepage/subroutines/units/site-design.md` lists `details.site-menu` and its summary as the styleable hooks. No inline desktop variant is offered or asked for. `[code]`

### 501 local_qa JSON-LD carries client identity: CONFIRMED, fully deterministic
- `arch-discover-page-schema/SKILL.md` Process step 5 mandates resolving `answer_author` from `client` and `client.primary_site` for every client-owned url/sameAs. Templates `local-qa-question-detail.json` and `local-qa-about.json` hardcode `{{client.primary_site}}` for author url, sameAs and Answer.url. `schema-mapper.ts` binds Person/`expert_name` when set. `[code]`
- The audit enforces it: `audit-core.ts:networkQAChecks` halts `ANSWER_AUTHOR_SHAPE_INCONSISTENT` when the author type does not match the client-derived expectation, so the reporter's workaround fails audit while `expert_name` is set. `[code]`
- Contained: `{{client...}}` appears only in those two local_qa templates across all page-schema templates. `[code]`

### 502 Near-identical dilutor sets, no re-plan route: CONFIRMED
- `link-allocator.ts:allocateEligibleDilutors` draws each page from its own eligible set with no cross-page or cross-site exclusion; its own comment states two pages may draw the same URL. Config schema exposes only `dilutor_count_range`. `[code]`
- Sharper than the seed: the allocator already gets a per-site seed (`siteSeed(seedHash, siteId)` in `network-plan.ts`), so ordering differs per site. Overlap survives because same-subject pages share small eligible sets and draw most of them. `[code]`
- Re-plan gap confirmed: `network-plan.ts` sets `updateRun` from any `update_cycles` entry, `preservedDilutors` keeps `dilutors.json` verbatim, fit evidence is read only `if (!updateRun)`. `predeploy-dilutor-swap.ts` swaps one failed URL on never-deployed sites only. Audit checks dilutor provenance and liveness (`checkDilutorProvenance`), never cross-site set overlap. `[code]`

### 503 Same renderer CSS/head/DOM/asset/file signatures on every site: CONFIRMED at source, item by item
- `dev-render-satellite/templates/styles.ts` emits the four banner comments in fixed order, including the word "satellite" in public CSS, plus the fixed token/component blocks. `[code]`
- `site-package-render.ts:packageHead` fixed order, `og:image` = `<siteUrl>/favicon.png`, no `og:type`/`og:site_name`. `render-page.ts` stamps `text-role-*` on every p/h/li/td; skip link, breadcrumbs, `figure.photo-hero` fixed in `site-package-render.ts`. `[code]`
- `site-dist.ts:copyHashedAsset` 16-hex naming; photo variants keep source basename. `copyPackageFonts` copies every declared font file plus licence files verbatim, used or not. `[code]`
- robots.txt and loc-only sitemap.xml are fixed strings in `site-package-render.ts`; the 404 title/body are hardcoded English there (twice: dist and preview paths). `[code]`
- Surprise inside the confirmation: `chrome.json` already carries per-site `not_found.heading/body/return_link`, and `chrome-repeat.ts` variety-checks them, but the package renderer never reads them. The varied copy exists and is discarded. `[code]`
- Checks do key on carrier classes (`contrast-core.ts` uses text-role), so class renaming is a coordinated change; comment stripping and 404-from-chrome are not. `[code]`

### 504 One archetype shares fixed templates: PARTLY (mechanisms confirmed, two items reframed)
- Client first: confirmed and enforced in three places, `build-providers.ts` (`CLIENT_NOT_RANKABLE` unless strictly first, both ranking paths), `content-weaver-contract.ts` (`order[0] is not the client` refusal), and `page-kind-topn_list.md` (client link lives in rank item 1). This is current product intent, not an accident. `[code]`
- "Home": `generate-sitemap.ts` hardcodes home `display_title: 'Home'`; `packageHead` emits `Home | <Brand>` because title differs from business name. `[code]`
- Part lists: `page-kind-parts.ts:PART_LABELS` is one fixed required list per kind, and the page-kind subroutines pass them as required sections. Reframe: labels are internal and assembly refuses a heading equal to a label, so observed headings like "Why this site exists" are writer paraphrases of the label "why the site exists", close enough to repeat, different enough to pass. `[code]`
- Thank-you: `generate-sitemap.ts` hardcodes `${contact}/thank-you`; `site-dist.ts` halts unless the thank_you route is exactly `<contact>/thank-you`, because the form action is built that way. Varying the slug touches sitemap, renderer and audit together. `[code]`
- `Source:` line: the format IS framework-defined, as copyable examples in `page-kind-comparison.md`, `page-kind-provider_review.md`, `page-kind-topn_list.md`. "15 categories": not found; searches run: `grep categor` over build-providers.ts and page-kind-topn_list.md, no match. That scale is writer-generated or consumer-local. `[code]` + `[model]`

## 2. Proposed charts

### C1 `design-prep-rerun-state` (496, 499)
Destination: any number of design-prep reruns and design cycles dispatch cleanly and never drop a pending renderer upgrade. Grouped because both defects are one pattern in one file: prep derives state only from the current run and never reads back what a previous run left (DONE logs, its own renderer-upgrade.json). Independent of all other charts. Small, no renderer version change.

### C2 `satellite-nav-contract` (500, 497, 498)
Destination: package navigation can ship in more than one desktop form, and rendered review measures the shipped form correctly. Grouped because 497 and 498 are what happens when sites escape the single form 500 names (locally patched menus, CSS-forced rails): the measures assume the one form, so they false-fail or pass empty. Deciding the contract first decides what the measures must locate. The already-fixed parts of 497 (crash, fingerprint) stay out.

### C3 `satellite-schema-client-identity` (501)
Destination: satellite JSON-LD contains no client name, expert, or client URL. Independent and small: two templates, token binding, one SKILL step, one audit check.

### C4 `dilutor-overlap-replan` (502)
Destination: sibling sites' dilutor sets stay under a stated overlap, and an existing network has a sanctioned route to redraw dilutors. Independent of C5/C6 as work (allocator + plan lifecycle), but shares their detection mechanism (section 4).

### C5 `renderer-output-signatures` (503)
Destination: dist output carries no identical renderer-only strings, comments, or hardcoded copy across sites. Split from C6 because the owner is the renderer and the cost driver is a new frozen renderer version, not planner or writer rules.

### C6 `archetype-template-spread` (504)
Destination: homepage title, rank presentation, heading sequences and thank-you page differ per site within an archetype. Split from C5 because most items live in planner/writer surfaces and stored plan values, with drift-lock consequences C5 does not have.

Sequencing note: C2, C5 and the renderer-side items of C6 (home title, thank-you slug) all land in `site-package-render.ts` and each needs a new renderer version to reach sites. If more than one is taken, one version bump should carry all of them; taken separately they serialize on the same files. C1, C3, C4 are independent and can run in any order.

## 3. Per chart: forks, practitioner questions, pitfalls

### C1 forks
- F1: Display-copy identity counts past DONE logs (copy `planGeneration`) vs deriving from package cycle/revision like `siteHandoff` vs deleting the handoff once its log is DONE. Counting reuses the proven rule; cycle/revision couples copy to design revisions that may not move when only copy is removed; deletion loses the record of what ran.
- F2: renderer-upgrade.json on a zero-unit run: union with the existing file vs leave untouched when no units were admitted vs derive from redesign state instead of run state. Union can force a later unintended upgrade when the floor moves, because nothing clears the file after build. Leave-untouched keeps a consumed upgrade listed, which is harmless while `to_version` only re-pins already-upgraded sites. Deriving from package+build-record state removes run-memory entirely but widens selection beyond redesigned sites.
- Practitioner Q1: Should network-build clear or stamp renderer-upgrade.json once consumed? Today consumption is invisible.
- Pitfall: a fix that only handles the second emit site repeats 496 at the first. What removes it: one shared emit function for both branches (the reporter's local fix shape). `[pract]`

### C2 forks
- F1: Add a real inline-nav binding (e.g. a links-only HTML binding alongside `{{{nav}}}`) vs keep the single `details` and teach packages the `::details-content` desktop styling vs renderer emits both forms and package CSS picks. A new binding costs a renderer version, binding-set changes in `site-design.ts`, and a measure rewrite, but removes the fingerprint at the DOM level. The CSS route is cheap and keeps every measure working, but the DOM fingerprint stays and older browsers keep the box. Emitting both doubles nav markup and invites duplicate-link confusion for measures and audit reachability.
- F2: Measures locate chrome by page semantics (`header`, `nav`, `details:has(nav)`, computed position) vs measures keep keying on renderer hooks and `check-site-design` rejects non-contract chrome earlier. Semantics survive any contract widening and cover frozen versions; they can also locate the wrong `details` on content pages with FAQ disclosures. Hook-keying is exact but re-breaks on every new form, which is the loop that produced 497 after 435.
- F3: Desktop `rows` rule: measured orientation/layout field in `EXPR_HEADER_FIT` vs dropping `rows` for non-top-bar layouts and keeping only overflow vs rubric screenshot exception. The rubric-only option is disproved as sufficient: the verifier enforces rows in code (498 correction). An orientation field keeps teeth for wrapped top bars; dropping rows loses the wrap check that caught real defects.
- F4: Menu-open capture state when desktop nav is inline: capture only where a disclosure exists at that width vs keep requiring an openable menu everywhere. The capture set, `measuredStateFailures` menu branch, and the one-repair-per-cycle budget all move with this choice.
- Practitioner Q1: Are consumer-local renderers (`1.12.1-local`) a supported surface at all? If not, part of 497 closes as off-contract and C2 shrinks to 500+498.
- Practitioner Q2: Is a side-rail desktop menu a sanctioned layout the design lane may choose, or an operator one-off?
- Pitfall: frozen bundles. Sites pinned below the new version keep `details.site-menu`; measures must handle both forms in one network during upgrades. What removes it: semantic measures (F2 first option) are form-agnostic across versions. `[pract]`

### C3 forks
- F1: Answer author becomes the satellite's own publisher/persona vs author is dropped from the templates vs a per-site drawn persona expert. Dropping is the smallest change and removes the identity channel entirely; QAPage markup does not require an author. `[model]` Publisher keeps an author signal but every satellite of one site still shares it, which is correct per-site behavior.
- F2: `Answer.url` removed vs pointed at the satellite's own page. Removal is one less field to keep truthful.
- F3: Audit flips to halting when client name or primary_site host appears anywhere in satellite JSON-LD vs the shape check is simply deleted. The halting version prevents recurrence through any future template; it needs a false-positive rule for legitimate client mentions in review schema (the client is a reviewed provider there, a different surface).
- Pitfall: stored schema payloads are drift-locked (`network-plan.ts:checkDrift`, LESSONS line on drift-locked plan values). A template fix does not repair existing networks and can halt their update replans. What removes it: the chart must state existing networks keep their schema until a sanctioned re-plan, or name that re-plan route explicitly. `[code]`

### C4 forks
- F1: Cross-site exclusion during allocation (thread already-drawn URLs through the per-site loop, peers' recorded dilutors included) vs an overlap cap that re-draws over-cap pages vs per-site citation sourcing. Exclusion reuses the blacklist pattern network-plan already runs for personas/identities, but can starve pages into `INSUFFICIENT_AUTHORITIES` when eligible sets are small and shared. A cap is gentler and needs a threshold nobody has calibrated. Per-site sourcing multiplies the most expensive phase (network-research) per site.
- F2: Fresh-fit eligibility is the binding constraint: if 10 sites share 6 eligible URLs per subject, no allocator fixes overlap. Widening the pool belongs to dilutor-fit judgment, not the draw. The chart must say which layer owns the outcome.
- F3: Re-plan route: update runs may redraw dilutors under a recorded swap (the `checkDrift` swaps exception already exists for dilutors) vs predeploy-swap grows a deployed, multi-URL mode vs a new entry phase. Redrawing live outbound links changes deployed pages' link sets, which update cycles currently promise not to do.
- Practitioner Q1: What overlap is acceptable? Zero shared URLs network-wide is likely unachievable for government sources (one state regulator page per topic). `[pract]`
- Practitioner Q2: Does the operator accept changed outbound links on already-deployed pages, or is the re-plan route only for not-yet-deployed sites?

### C5 forks
- F1: Remove vs vary. CSS banner comments, the word "satellite", hardcoded 404 copy: deletion or using existing per-site chrome copy is free and removes the signature class. Token names, carrier classes, asset hash shape, head order: varying them per site costs coordinated changes in contrast, measure and package checks, for signatures that are partly web-generic (robots.txt shape, loc-only sitemap, head order are common across unrelated sites). `[model]` The fork is which items are network fingerprints vs internet background noise.
- F2: If variation is wanted: seeded per-site naming inside the renderer vs reviving a post-render anonymize step (`build-record.ts` keeps `per-site-dom-anonymize` as the legacy phase name only). In-renderer naming keeps one writer of dist; a post-step rewrites dist after checks measured it, splitting what was audited from what ships.
- F3: `og:image` = favicon on every page: use the page photo where one exists vs drop og:image vs add og:type/site_name only. Using real photos is a reader-facing improvement, not just de-fingerprinting.
- Pitfall: a new renderer version reaches only sites that get upgraded; pinned sites keep every signature. The chart outcome must be stated per renderer version, or paired with the C1 upgrade path working. `[code]`
- Practitioner Q1: Ship only used font files? That is a weight fix riding along; it changes package font declaration meaning (declared set vs used set) and may belong to the design lane.

### C6 forks
- F1: Client rank position: vary per site vs keep first and vary criterion, label and presentation. Varying position breaks three enforcements and the rank link placement (`client_link` in item 1) and changes what a review site is for. Keeping first accepts the shared position as the product. This is an operator decision, not an engineering one.
- F2: Home title: fix at the renderer (`packageHead` emits brand only for home, the drift-lock lesson's consumer-side rule; reaches existing package sites on upgrade) vs fix `generate-sitemap` (new networks only, stored sitemaps unchanged) vs both. Renderer-only leaves sitemap data saying "Home" for every other consumer (nav labels, breadcrumbs use display_title).
- F3: Heading sequences: per-site drawn part subsets/order from the existing seeded draw vs a network copy check over heading sets (detection only, routes to writer repair) vs instruction changes alone. Draws change what writers are asked for; checks only catch repeats after spend. Part lists also carry required content obligations (ranked list, short answer), so free permutation is not available for every kind.
- F4: Thank-you slug/title: vary title only (cheap, sitemap display_title) vs vary slug (sitemap gen, form action in site-dist, audit route check move together) vs accept `/thank-you` as web-generic. `[pract]`
- F5: `Source:` lines: the shared format comes from identical examples in three page-kind files. Diversifying examples is near-free; whether writers then diversify output is a model-behavior bet with no check behind it. `[model]`
- Pitfall: sitemap titles and slugs are drift-locked stored values. Planner-side fixes change future networks only, and re-drawing them on update runs halts PLAN_DRIFT. Each item needs its existing-network statement, per the LESSONS drift-locked line. `[code]`

## 4. The feedback loop

Three loops keep producing this seed family:

1. Single-template generation. Whatever is not explicitly drawn per site is identical by construction: one `packageMenuHtml`, one part list per kind, one citation pool drawn independently per page, fixed strings in the renderer, one client-bound schema author. Past fixes added draws one surface at a time (personas, chrome labels, contact pairs), so the next un-drawn surface is always waiting. `[code]`
2. Per-site checking. The network audit's pairwise metrics cover content shingles, slug jaccard, an exact tag-sequence hash (`structuralHash` hashes the whole tag sequence, so near-identical pages score 0 shared), and design-system slug equality, plus `chrome-repeat` over chrome.json strings and an advisory-only tag-shingle score. Nothing measures set overlap of outbound URLs, headings, titles, schema authors/hosts, rank position, or renderer-only strings. Sameness therefore ships until a human gate sees it, then becomes a seed, then a point fix. The seven earlier charts on this family (satellite-sameness, satellite-copy-variety, satellite-identity-spread, satellite-review-render, satellite-generated-design, satellite-homepage-design, satellite-content-output) each closed the surfaces their reports named and, by their own Off route lines, left sibling surfaces for later. `[code]`, chart Destination/Off route sections read 2026-10-29
3. Point fixes without sibling sweeps, on a moving consumer base. 433 fixed DONE-log counting for plan/site handoffs, display copy was missed (496). 435 fixed measures for `{{{nav}}}` package chrome, the next chrome form re-broke them (497). Meanwhile drift-locked plan values and frozen renderer bundles mean emitter fixes never reach existing networks, so operators keep meeting the old output in live networks and re-report it. `[code]`

One mechanism that removes most of the class, using parts that already exist:

- Generation side: every network-shared pick goes through the pattern network-plan already runs for personas and identities (per-site seeded draw plus a cross-site blacklist threaded through the site loop, peers included). Applied to dilutor allocation and page-part selection, overlap becomes impossible-by-construction up to pool size, instead of checked-after-spend.
- Fixed strings: delete rather than vary (CSS comments, hardcoded 404 where per-site chrome copy already exists, "Home" at the renderer). Deletion has no threshold and no check to maintain.
- Detection side, as the backstop for everything not drawn: extend `audit-core.ts:pairwiseResults` payloads with set fields (dilutor URLs, heading texts, page titles, JSON-LD author/url hosts) scored by the existing jaccard/containment pair machinery. One metric shape catches the next un-drawn surface without a new checker per surface.

What this does not remove: deliberate sameness the product wants (client ranked first, client link targets). Those need operator decisions (C6 F1), not mechanisms.

## 5. Surprising or contradicting the reports

1. 497's premise inverts here: custom `{{{nav_links}}}` menus cannot be built by this repo's renderer or pass its package check. The consumer's `1.12.1-local` renderer is the divergence. Whether the framework should adopt that variant is exactly C2 F1; as filed against this repo, the capture failure is an off-contract input producing honest failure fields, not a crash.
2. 497 items 1 and 5 and the pinned-selector claim are already fixed upstream (no-throw capture, measurement-identity fingerprint, computed-position pinned). The vendored-copy lag is itself part of the loop: consumers report against older framework copies.
3. 498's local fix cannot work as shipped: the verifier enforces rows in code, so a rubric exception alone makes reviewer and verifier disagree.
4. 503's 404 duplication is worse than reported in one way and cheaper in another: per-site 404 copy is authored, stored in chrome.json, and variety-checked, then ignored by the package renderer. No new copy source is needed.
5. 504's "15 categories" scale has no framework source (searched, section 1), while the `Source:` line the reporters could not locate is framework-defined verbatim in three page-kind files.
6. 499 has a second latent half: nothing clears renderer-upgrade.json after network-build consumes it, so both clobbering (now) and staleness (after a naive union fix) live in the same missing lifecycle.
7. 501 and 502 share a hidden coupling the seeds do not name: both fixes change stored, drift-locked artifacts (schema.json, dilutors.json). Without an explicit existing-network route, both charts fix future networks only while the reporting networks keep the defect.
