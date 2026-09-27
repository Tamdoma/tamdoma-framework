# Intake: satellite-network-simplify

## Scope
Simplify the satellite-network buildout so fewer phases and agent runs produce the same core outcome, and resolve the live satellite reports through that redesign or through named point fixes inside it. Reports #48 and #51 belong to phase-completion. #58 is proposed for close as delivered. Non-satellite reports are outside this chart.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#39
- GitHub: Tamdoma/tamdoma-framework#40
- GitHub: Tamdoma/tamdoma-framework#41
- GitHub: Tamdoma/tamdoma-framework#42
- GitHub: Tamdoma/tamdoma-framework#44
- GitHub: Tamdoma/tamdoma-framework#46
- GitHub: Tamdoma/tamdoma-framework#47
- GitHub: Tamdoma/tamdoma-framework#49
- GitHub: Tamdoma/tamdoma-framework#50
- GitHub: Tamdoma/tamdoma-framework#52
- GitHub: Tamdoma/tamdoma-framework#53
- GitHub: Tamdoma/tamdoma-framework#59
- GitHub: Tamdoma/tamdoma-framework#60
- GitHub: Tamdoma/tamdoma-framework#61
- GitHub: Tamdoma/tamdoma-framework#62
- GitHub: Tamdoma/tamdoma-framework#63
- GitHub: Tamdoma/tamdoma-framework#64
- GitHub: Tamdoma/tamdoma-framework#65
- Operator: 2026-09-23 session message, direction on systemic fixes
- Operator: 2026-09-25 session message, simplification request

## Source: operator 2026-09-23
Also check with the fable 5.1 medium subagent what it thinks needs to be done. Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs.

## Source: operator 2026-09-25
Before you start, consult with slot B consultant, as well as by spawning fable-5-1 medium subagent (and yourslef, all 3): we need to simplify this process of the datellite network buildout. The core has to stay the same, but the entire process, as I'm told by the operators, is too complex and there are endless bugs and mistakes that are happening. I want to believe it's nit systemic on the framework level, but I'm open for all suggestions. The goal: make the process simpler, elegant with more clarity, fix all the issues, and make it also cheaper to run. Chart that part and see if those bugs we had just pulled can be resolved making it like that.

## Source: Tamdoma/tamdoma-framework#39
# Satellite-network persona names use home-services topics for a medical aesthetics client

Source: Tamdoma/tamdoma-framework#39
URL: https://github.com/Tamdoma/tamdoma-framework/issues/39

Unverified intake.

## Observation

Running the `satellite-network` (PBN) blueprint for a medical aesthetics / med spa client produced site display names built from home-services vocabulary rather than terms fitting the client's vertical.

Phase 2 (`per-site-persona`, `arch-define-entity`) generated these names for an aesthetic-medicine network in Los Angeles:

- `Los Angeles California Heating Journal` — site whose niche was "energy-based aesthetic devices and laser skin tightening"
- `Los Angeles California Doors Guide` — site whose niche was "dermal filler brand and provider comparison"
- `Los Angeles California Kitchens Guide` — site whose niche was "local aesthetic provider reviews"
- `Los Angeles California Reviews Journal` — an `info_or_blog` site, though "Reviews" describes the `review_or_comparison` type
- `Reader Juniper Inspection Ratings` — "Inspection" also reads as home services

The `topics` arrays in `.claude/skills/arch-define-entity/data/name-pools/*.json` carry home-services vocabulary — Heating, Cooling, Roofing, Kitchens, Doors, Drainage, Flooring, Solar, Windows, Baths, Landscaping, Painting, Appliances — and contain no aesthetics or medical terms. The per-site `niche` inputs passed in the handoffs did describe the aesthetics vertical.

A second observation from the same run: 4 of 9 generated names used the identical `{geo} {topic} {Journal|Guide}` skeleton, each including the unelided literal geography string "Los Angeles California". For a satellite network intended to read as unrelated properties, repeated name structure across sites is itself a footprint concern.

Context that may or may not be related: the example config shipped at `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json` is a Chicago HVAC network.

## Location

- Skill: `arch-define-entity`
- Surface: `renderBusinessName()` in `.claude/skills/arch-define-entity/scripts/generate-persona.ts`
- Data: `.claude/skills/arch-define-entity/data/name-pools/*.json` (12 files, one per brand archetype)
- Blueprint: `.claude/workspaces/seo/blueprints/satellite-network.md`, phase `per-site-persona`
- Invoked via: `bun .claude/skills/arch-define-entity/scripts/generate-persona.ts <handoff-path>`

## Reproduction

Observed while running the `satellite-network` blueprint for a 10-site network in the aesthetic-medicine vertical (`network_id` `my-aesthetic-doctor-2026-q3`, geography "Los Angeles, California").

Each site dispatched one handoff to `arch-define-entity` with `inputs.niche` describing an aesthetics topic (for example "energy-based aesthetic devices and laser skin tightening", "dermal filler brand and provider comparison"), `inputs.geography` "Los Angeles, California", `site_type` one of `info_or_blog` / `review_or_comparison` / `local_qa`, and no `business_name_override`.

Reported as consistent rather than intermittent: the generator is documented as deterministic with no LLM calls, and the off-vertical names appeared across multiple sites and multiple brand archetypes in the same run.

## Expected behavior

Generated display names should use vocabulary appropriate to the network's vertical as supplied in `inputs.niche`, so that a medical aesthetics network does not produce names reading as HVAC, roofing or kitchen-remodeling publications.

## Urgency

Impact: site identities are consumed by later blueprint phases (IA, schema discovery, content weave, build), so off-vertical names propagate into published satellite properties. For a satellite network the names are the public-facing identity, and an implausible or wrong-vertical name undermines the property's purpose. The repeated name skeleton compounds this.

Known workaround: pass an operator-supplied `business_name_override` per site. In `renderBusinessName()` the override short-circuits the name-pool path entirely, so the home-services vocabulary is bypassed; overrides are still validated against the display-name contract. This was used successfully for all ten sites in the run above.

## Source: Tamdoma/tamdoma-framework#40
# satellite-network per-site-ia is unrunnable: persona archetypes and anatomy route keys are disjoint

Source: Tamdoma/tamdoma-framework#40
URL: https://github.com/Tamdoma/tamdoma-framework/issues/40

Unverified intake.

## Observation

Running the `satellite-network` blueprint for a 10-site aesthetic-medicine network, phase 3 (`per-site-ia`) could not be dispatched. Three separate observations were made while preparing that dispatch.

**1. The persona archetype vocabulary and the anatomy route-key vocabulary are disjoint.**

`arch-define-entity` emits `brand_archetype` from `BRAND_ARCHETYPES` in `scripts/generate-persona.ts` (lines 12-25):

`family_owned, clinical, editorial, local_expert, luxury, eco, pragmatic, disruptor, master_practitioner, patient_teacher, field_veteran, methodical_diagnostician`

`arch-differentiate-satellite-anatomy` routes slug-pool selection on `data/archetype-route-keys.json`, whose `brand_archetypes` array is:

`family_owned, high_tech, budget, premium, eco, technical, corporate, traditional, emergency_ready, neighborhood_expert, education_first, no_pressure`

Both lists have 12 entries; they overlap on `family_owned` and `eco` only. `archetype-route-keys.json` declares `"source_leaf": "persona-generator"` and `"status": "v1 route-key contract for arch-differentiate-satellite-anatomy"`.

In the observed run, the ten generated personas used `family_owned` (x2), `luxury` (x2), `local_expert`, `editorial`, `pragmatic`, `eco`, `methodical_diagnostician`, `patient_teacher`. Eight of the ten carry an archetype absent from the route-key list.

**2. The blueprint phase points at a client-website IA skill.**

`.claude/workspaces/seo/blueprints/satellite-network.md` declares `per-site-ia` with `skill: arch-create-ia` and no `route:` (by contrast `per-site-design-system` carries `route: satellite`).

`arch-create-ia` declares required inputs `business_info_path` ("Structured business info file") and `output_path`; its `routes:` are `default`, `ecommerce`, `national-brand`, `targeted`; its declared deliverable is an "Information architecture document defining site structure and navigation" in markdown. It accepts no persona input.

`.claude/workspaces/seo/satellite-network/phase-input-map.json` lists `per-site-ia` as consuming `01-persona/persona.json`, and `per-site-design-system` as consuming `03-ia/site-tree.json`.

`arch-differentiate-satellite-anatomy` declares required inputs `site_type`, `niche`, `geography`, `seed`, `persona_path` ("Path to the persona JSON containing id and brand_archetype"), and its description states it produces `03-ia/sitemap.json`. Note `sitemap.json` against the `site-tree.json` named in the phase-input-map.

**3. The anatomy data layer is single-vertical and single-city.**

Under `.claude/skills/arch-differentiate-satellite-anatomy/data/`:

- `slug-pools/` contains only `hvac/` (102 files, keyed `<page_kind>/<route_key>.json`, 50 slugs each)
- `topic-pools/` contains only `hvac.json`
- `qa-topics/` contains only `hvac/`
- `neighborhoods/` contains only `phoenix-az.json`
- `provider-pools/` contains only `phoenix-az.json`
- `qa-geo-scopes/` contains only `phoenix-az.json`

The SKILL.md input description reads "Niche key, with hvac supported in v1." A missing pool raises `SitemapGenerationError('SLUG_POOL_MISSING', ...)` at `scripts/generate-sitemap.ts:261`.

The skill declares `optional: []` for its inputs, so there is no niche, geography or route-key override.

## Location

- Blueprint: `.claude/workspaces/seo/blueprints/satellite-network.md`, phase `per-site-ia` (phase 3 of 18)
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (BRAND_ARCHETYPES, lines 12-25)
- `.claude/skills/arch-differentiate-satellite-anatomy/data/archetype-route-keys.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/data/` (slug-pools, topic-pools, qa-topics, neighborhoods, provider-pools, qa-geo-scopes)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:261`
- `.claude/skills/arch-create-ia/SKILL.md` (inputs and routes)

## Reproduction

Observed on a `satellite-network` run, `network_id` `my-aesthetic-doctor-2026-q3`, 10 sites, vertical aesthetic medicine, geography "Los Angeles, California", site-type mix 0 partner_business / 5 info_or_blog / 3 review_or_comparison / 2 local_qa.

Phases 1 (`foundation-init`) and 2 (`per-site-persona`) completed; all ten personas were generated by the `arch-define-entity` core with ten distinct `{brand_archetype, temperament}` cells.

At phase 3 the persona archetypes were compared against `archetype-route-keys.json` before dispatch and eight of ten had no route key. The anatomy data directories were then listed and found to contain only `hvac` and `phoenix-az`. No dispatch of phase 3 was attempted, so the `SLUG_POOL_MISSING` path was read from source rather than triggered.

Frequency: not established by repeated runs. The vocabularies and data directories are static files, so the mismatch is expected to be present for any network whose personas fall outside `family_owned`/`eco`, and the data gap for any network outside the hvac niche or the phoenix-az geography.

## Expected behavior

A `satellite-network` run should be able to progress from `per-site-persona` to `per-site-ia`, with the archetype emitted by the persona phase resolving to a route key the anatomy phase can use, and the phase dispatching to a skill that accepts the persona artifact and emits the JSON artifact the downstream phases consume.

## Urgency

Impact: blocks the `satellite-network` blueprint at phase 3 of 18 for the observed network. Phases 1-2 complete and produce artifacts, so the blueprint appears to start successfully before stopping.

The archetype mismatch appears independent of vertical: it would also affect an hvac network whose personas land outside `family_owned`/`eco`, since the persona generator can emit any of its twelve archetypes.

Known workaround: none identified. `arch-differentiate-satellite-anatomy` declares `optional: []`, so no niche, geography or route-key override is exposed. This differs from the related business-name issue, where `business_name_override` provided an escape hatch.

Downstream scope, for context: of phases 4-14, `write-network-link-plan` carries a six-niche default table (HVAC, plumbing, dental, legal, roofing, landscaping) plus an operator `niche_stopwords_override` that replaces the default list, and `design-bootstrap-image-slots` has a `geo_descriptors.default` alongside `geo_descriptors.phoenix-az`. Other hvac/phoenix matches in those phases were in fixtures and examples rather than live data.

## Source: Tamdoma/tamdoma-framework#41
# satellite-network: the mandated default 404 page is byte-identical across every site, and the network audit counts it as cross-site content overlap

Source: Tamdoma/tamdoma-framework#41
URL: https://github.com/Tamdoma/tamdoma-framework/issues/41

Unverified intake.

## Observation

In the `satellite-network` blueprint, every site in a network ships the same 404 page, and the network audit then measures that page as cross-site content duplication. The framework both mandates the uniformity and penalises it.

Four reported facts:

1. **The default 404 copy is fixed by the framework.** `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` Step 3 says "write exactly one page file with this shape" and supplies literal copy: `Page Not Found`, `The page you are looking for is not available.`, `Return Home`. Step 2 leaves an override path (if `src/pages/404.astro` already exists it is not modified), but nothing directs a satellite operator to create a per-site one.
2. **A blocking gate requires the page on every site.** `default-404` in `.claude/skills/dev-build-astro/verification-gates.json`, `blocking: true`, script `scripts/verify-404.js`, which rejects a missing, empty, or meta-refresh-stub `dist/404.html`.
3. **The audit counts it.** In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `htmlFiles(dist)` filters on `.html` only, and `404.html` is not special-cased anywhere in that file. It therefore enters `content_shingles` and the `cross_site_content_overlap` pairwise metric.
4. **The blueprint is silent** on per-site 404 variance. `phase-input-map.json` and the blueprint phase list say nothing about it.

Reported severity driver: `cross_site_content_overlap` is `maxContainment` — `|intersection| / min(|left|, |right|)` over 5-word shingles, after `suppressInvariantShingles` removes only shingles present on *every* page of a site. A 404 page is short, so once the shared boilerplate survives suppression it dominates that page's shingle set and containment inflates sharply.

Reported measurement from a live ten-site network, on built `dist`:

- With `404.html` included: network maximum **0.7778**, and **45 of 45 site pairs over threshold**. Every top-ranked pair was `404.html / 404.html`.
- With `404.html` excluded: network maximum **0.0507**. The worst genuine pair was two sites sharing a `what-to-avoid-after-filler` slug.

So the 404 page alone moved the metric by more than an order of magnitude and was the sole cause of a total audit failure.

Reporter's disclosure on causation: in the affected run the ten sites did not ship the framework's literal default copy. They shipped a different uniform string, because the orchestrator instructed each per-site build agent to reuse an already-completed reference build. The reporter states this does not change ownership, since using the framework default would have produced the same outcome — ten byte-identical 404 pages — and considers the instruction to have substituted one uniform string for another rather than to have introduced the uniformity.

Reported wider point: for this blueprint specifically, identical error-page copy across sites presented as unrelated is itself a footprint signal, independent of whether the audit flags it.

## Location

Tamdoma framework, `satellite-network` blueprint.

- Copy and override rule: `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (Steps 2 and 3)
- Blocking gate: `.claude/skills/dev-build-astro/verification-gates.json` (`default-404`), `.claude/skills/dev-build-astro/scripts/verify-404.js`
- Metric: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `htmlFiles`, `contentShingles`, `suppressInvariantShingles`, `maxContainment`, `pairwiseResults`
- Phase wiring: `.claude/workspaces/seo/blueprints/satellite-network.md`, `.claude/workspaces/seo/satellite-network/phase-input-map.json`

## Reproduction

Run the `satellite-network` blueprint to `per-site-build` for two or more sites without hand-authoring a per-site `src/pages/404.astro`. Then compute `cross_site_content_overlap` over the built `dist` trees for any pair.

Reported frequency: every site pair in the network, 45 of 45 in a ten-site run.

Supporting commands reported:

```
grep -rn "404" .claude/skills/test-audit-satellite-network/scripts/audit-core.ts
grep -rn "404" .claude/workspaces/seo/blueprints/satellite-network.md
```

The first returns nothing, showing 404 is never excluded; the second returns nothing, showing the blueprint never addresses it.

## Expected behavior

One of the following, per the reporter, who did not express a preference between them:

- `cross_site_content_overlap` excludes `404.html` and any other framework-mandated system page, on the grounds that the framework requires those pages to be identical; or
- the `satellite-network` blueprint requires per-site 404 copy, and the default writer derives it from the site's persona or voice guide rather than a fixed string; or
- the two are reconciled some other way, so that a blueprint-compliant network is not failed by a page the framework told it to make uniform.

## Urgency

Reported as blocking for the `per-site-audit` phase of any multi-site satellite network: total pairwise failure of `cross_site_content_overlap` while all article content is well within threshold. Reported as invisible until the metric is computed against built output, since every per-site build gate passes and the page is correct in isolation.

Workaround applied downstream: distinct 404 copy authored per site in each site's own voice, replacing the byte-identical `07-build/src/data/pages/not-found.json`, followed by a rebuild of all ten sites. Reported result: network maximum fell from **0.7778 to 0.0571**, 0 of 45 pairs over threshold. The reporter notes this is a per-network manual step that every operator would have to discover and repeat.

## Source: Tamdoma/tamdoma-framework#42
# per-site-dom-anonymize is unreachable: three unmet contracts between dev-build-astro, dev-anonymize-dom and test-audit-satellite-network

Source: Tamdoma/tamdoma-framework#42
URL: https://github.com/Tamdoma/tamdoma-framework/issues/42

Unverified intake.

## Observation

Running the `satellite-network` blueprint, phase `per-site-dom-anonymize` (`dev-anonymize-dom`) could not be dispatched without three operator-side workarounds. Each is a contract mismatch between framework skills that are adjacent in the blueprint's own phase sequence. None is caused by operator configuration; the third is caused by the framework's own build template.

**1. `network_config_path` is a required input with no producer.**

`dev-anonymize-dom/SKILL.md` declares `network_config_path` required, and `schemas/handoff.schema.json` lists it in `required`. It must match `schemas/network-config.schema.json` (`additionalProperties: false`, seven required keys), so `satellite-network-config.json` cannot serve as it.

`dev-anonymize-dom/data/network-config-coordination.json` names the consumer as `foundation-workspace-and-config` and gives a default for every field except `network_filename_ledger_path` (`owner: orchestrator`). But no skill writes such a file. Grep across `.claude/skills/` and `.claude/workspaces/` finds `network-config.schema.json` referenced only inside `dev-anonymize-dom` itself. `satellite-network.md` and `phase-input-map.json` never mention the input, and no default location is documented anywhere.

This is the same shape as the `layout-plan.json` gap reported earlier: a required input with a named owner that no wired skill produces.

**2. The anonymizer's artifact root and the audit's required-input path cannot both be satisfied.**

`dev-anonymize-dom/scripts/run-pipeline.ts`:

```js
const artifactRoot = (distPath) => path.dirname(distPath);
// summaryPath = join(root, "anonymizer-summary.json")
```

`test-audit-satellite-network/scripts/audit-core.ts` `requiredInputPaths()` requires both:

```js
join(siteRoot, 'dist', 'index.html')
join(siteRoot, '07-build', 'anonymizer-summary.json')
```

If `dist_path` is `<siteRoot>/dist` (what the audit requires of the built tree), the summary lands at `<siteRoot>/anonymizer-summary.json` and the audit blocks on a missing required input. If `dist_path` is `<siteRoot>/07-build/dist` (what `dev-anonymize-dom/kit/quickref.md` documents), the summary lands correctly but the audit reads an un-anonymized tree at `<siteRoot>/dist`. The two demands are mutually unsatisfiable for any single `dist_path`.

**3. `dev-build-astro` and `dev-anonymize-dom` disagree on the asset directory name, and the anonymizer crashes on the difference.**

`dev-build-astro/kit/pattern-astro-config-template.mjs:92` sets:

```js
assets: '_assets',
```

`dev-anonymize-dom/scripts/hash-asset-filenames.ts`:

```js
const oldDir = path.join(distPath, "_astro");
const newDir = path.join(distPath, assetDirPrefix);
await rename(oldDir, newDir);
```

No existence check. `hashAssetFilenames` is called unconditionally from `runPipelineFromParts`. A site built with the framework's own unmodified config template has `dist/_assets` and no `dist/_astro`, so the rename throws ENOENT and the pipeline fails on the first site and every site after it.

**3b. A related ordering defect, reached once (3) is worked around.**

After renaming the directory to `_astro`, `re-salt-inner-content-hashes.ts` corrupts references to Astro's own client-router bundle. `replaceRefs` applies mapping entries in insertion order with `split(from).join(to)` over whole attribute values, and `combinedMapping` is `{...directoryMapping, ...innerMapping}` — so `{"_astro": "_a-<hash>"}` is applied before the full-filename entry.

Astro names that bundle `ClientRouter.astro_astro_type_script_index_0_lang.<hash>.js`, which contains the literal substring `_astro`. Given `href="/_astro/ClientRouter.astro_astro_type_script_index_0_lang.CDGfc0hd.js"`, the directory replacement rewrites both the path segment and the substring inside the filename, after which the inner-filename entry no longer matches. The result is a dangling script reference.

It fails silently: the residual checks at the end of the function look for `_astro/` (gone) and for the original inner filename (also gone, having been mangled), so neither `haltResidualAstroReference` nor `haltResidualInnerFilenameReference` fires.

## Location

Blueprint `satellite-network`, phase boundary `per-site-build` → `per-site-dom-anonymize` → `per-site-audit`.

- `.claude/skills/dev-anonymize-dom/SKILL.md`
- `.claude/skills/dev-anonymize-dom/schemas/network-config.schema.json`
- `.claude/skills/dev-anonymize-dom/data/network-config-coordination.json`
- `.claude/skills/dev-anonymize-dom/kit/quickref.md`
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`
- `.claude/skills/dev-anonymize-dom/scripts/hash-asset-filenames.ts`
- `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` (line 92)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`requiredInputPaths`, `artifactRoot` consumers)
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`

## Reproduction

Every run, all ten sites, deterministic.

1. Run `satellite-network` through `per-site-build` using `dev-build-astro`'s shipped config template.
2. Attempt to author a `per-site-dom-anonymize` handoff. It cannot be completed: `network_config_path` is required and nothing produced a conforming file. (Finding 1.)
3. Supply one hand-authored from `data/network-config-coordination.json` defaults and dispatch. `hashAssetFilenames` throws ENOENT on `dist/_astro`, which does not exist — the build emitted `dist/_assets`. (Finding 3.)
4. Rename the directory to `_astro` and dispatch again. The pipeline completes, but `/_astro/ClientRouter.astro_astro_type_script_index_0_lang.<hash>.js` references are rewritten to a filename that does not exist on disk, with no halt raised. (Finding 3b.)
5. Whichever `dist_path` was chosen, `per-site-audit` then either blocks on a missing `07-build/anonymizer-summary.json` or audits an un-anonymized `dist`. (Finding 2.)

## Expected behavior

1. A wired skill (or a documented blueprint phase step) produces the anonymizer's network config, or the skill falls back to the documented defaults in `data/network-config-coordination.json` when no file is supplied.
2. `dev-anonymize-dom`'s artifact output location and `test-audit-satellite-network`'s `requiredInputPaths()` agree on one layout, and `kit/quickref.md` matches whichever is chosen.
3. `hashAssetFilenames` resolves the asset directory from the build's configuration (or discovers it) rather than hardcoding `_astro`, and guards the rename; alternatively `dev-build-astro`'s template stops overriding Astro's default. Either fix alone closes it.
3b. `re-salt-inner-content-hashes.ts` applies the longest/most-specific mapping keys first, or anchors the directory replacement to a path-segment boundary, so an inner filename containing `_astro` is not partially rewritten. The residual checks should also be able to detect a reference that was mangled rather than only one left intact.

## Urgency

Blocking for the phase as shipped; every operator in every industry hits findings 1 and 3 on the first site, and 3b ships a broken client-router reference without raising a halt.

Worked around locally for a ten-site run: the network config was hand-authored from the documented defaults; the client-router bundle was renamed to a basename containing no `_astro` substring and its references rewritten; `dist/_assets` was renamed to `dist/_astro` with references rewritten and all references verified to resolve; the three emitted artifacts are relocated from `<siteRoot>/` into `<siteRoot>/07-build/` after each run. None of these touch framework code.

Reporter note on finding 2: this run builds with `outDir: '../dist'`, a deviation from `dev-build-astro`'s default adopted because `requiredInputPaths()` reads `<siteRoot>/dist`. That deviation determines which half of the contradiction is hit first, but not whether the contradiction exists — the two paths are hardcoded independently in the two skills and cannot both be satisfied either way.

## Source: Tamdoma/tamdoma-framework#44
# dev-anonymize-dom cannot process any Astro site that uses <ClientRouter />, which dev-build-astro's layout enables by default

Source: Tamdoma/tamdoma-framework#44
URL: https://github.com/Tamdoma/tamdoma-framework/issues/44

Unverified intake.

Related to #42, which covers four other contract mismatches on the same `per-site-build` → `per-site-dom-anonymize` → `per-site-audit` boundary. Filed separately because this one is not fixable on the producing side without removing a framework-enabled feature from the shipped site.

## Observation

`dev-anonymize-dom`'s `hash-css-classes` pass rewrites JavaScript by AST and halts with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` whenever a class or selector token is not a plain string literal at the call site. From `scripts/hash-css-classes.ts`:

- `selectorCallReplacement` — `querySelector` / `querySelectorAll` argument 0 must be a `StringLiteral`, else `haltAmbiguousJS`.
- the `classList` branch — every argument to `classList.add/remove/toggle/contains` must be a `StringLiteral`.
- `isSetAttributeClassCall` — the second argument to `setAttribute("class", ...)` must be a `StringLiteral`.
- `unknownClassApiNames = new Set(["addClass", "removeClass", "toggleClass", "hasClass", "matches", "closest", "getElementsByClassName"])` — rejected outright.

The pass walks **every** `.js` file under `dist` (`files.filter((value) => value.endsWith(".js"))`, ~line 325), not only first-party scripts.

Astro's view-transitions runtime, `ClientRouter`, is emitted into `dist/_astro/ClientRouter.<hash>.js` and is built from constructed selectors:

```js
querySelector(`[${y}="${n}"]`)
querySelectorAll(`[${y}]`)
querySelector(`[${H}="${n.getAttribute(H)}"]`)
.matches(...)
.closest(...)
```

Every one of those is a halt. So `dev-anonymize-dom` cannot complete on any Astro site that includes `<ClientRouter />`.

`dev-build-astro`'s own layout is what puts it there. `src/layouts/BaseLayout.astro` as produced by that skill contains:

```astro
import { ClientRouter } from 'astro:transitions';
...
<ClientRouter />
```

So phase 11 emits a bundle that phase 12 is structurally unable to process. Neither skill mentions the other's constraint.

## Measurement

A detection-only sweep of the ten-site network, replicating the four checks above against every `.js` file and every inline script in `.html` / `.svg` under each `dist`:

```
site-1   7 would-halt call site(s)
         querySelectorAll (TemplateLiteral) — _astro/ClientRouter.CDGfc0hd.js
         querySelector   (TemplateLiteral) — _astro/ClientRouter.CDGfc0hd.js
         matches         (unknown-class-api) — _astro/ClientRouter.CDGfc0hd.js
         closest         (unknown-class-api) — _astro/ClientRouter.CDGfc0hd.js
... identical for sites 2-10 ...

70 call site(s) would halt hash-css-classes.
```

**70 of 70 are inside `ClientRouter.<hash>.js`.** After first-party sources were cleaned (see #42's fourth finding) not one halt site remained in code this project authors. The bundle is also byte-identical across all ten sites, so it is a cross-site fingerprint in its own right until anonymized — which it cannot be.

## Location

- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`selectorCallReplacement`, the `classList` branch, `isSetAttributeClassCall`, `unknownClassApiNames`, the `.js` file filter)
- `.claude/skills/dev-build-astro` — the `BaseLayout.astro` it produces (`import { ClientRouter } from 'astro:transitions'` and `<ClientRouter />`)
- Blueprint `satellite-network`, phases `per-site-build` and `per-site-dom-anonymize`

## Reproduction

Every run, every site, deterministic, independent of content, niche or industry.

1. Build any satellite site with `dev-build-astro`'s layout as shipped.
2. Confirm `dist/_astro/ClientRouter.<hash>.js` exists.
3. Dispatch `per-site-dom-anonymize`.
4. `hash-css-classes` halts with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` pointing into that bundle.

## Expected behavior

Some combination of:

- `hash-css-classes` skips or allowlists vendor bundles it did not author, rather than halting on them. First-party class tokens are what need rewriting; Astro's internal `data-astro-transition-*` attribute selectors are not site classes.
- The pass tolerates a `TemplateLiteral` whose quasis contain no class-selector syntax, instead of requiring `StringLiteral` unconditionally.
- `dev-build-astro` does not enable `<ClientRouter />` for satellite builds, and says why in the layout.
- Failing all of the above, the two skills state the incompatibility explicitly so it is hit at authoring time rather than at phase 12.

## Urgency

Blocking, and unavoidable through configuration alone — an operator following both skills exactly cannot complete the phase. It is reached only after the four mismatches in #42 are already worked around.

Worked around locally by removing `<ClientRouter />` from `BaseLayout.astro` on all ten sites and rewiring motion initialisation from `astro:page-load` to a direct deferred call, since without the router those events never fire. Rebuilt and re-swept: **zero halt sites across all ten sites**, 190 HTML pages intact, all 30 operator-supplied SVGs byte-identical, `dist/_astro/` now stylesheet-only with no JavaScript at all. The cost is losing cross-page view transitions, which for a static content network is acceptable; it would not be for every consumer of this blueprint.

Reporter note: the sweep tool is detection-only. It does not anonymize, and it was written because each dispatch otherwise surfaces exactly one halt site per run, making the true scope invisible until several rounds in. Something equivalent run as a gate between `per-site-build` and `per-site-dom-anonymize` would turn this class of failure from a mid-phase halt into a build-time error.

## Source: Tamdoma/tamdoma-framework#46
# arch-differentiate-satellite-anatomy: question_detail slug and question_text are drawn independently

Source: Tamdoma/tamdoma-framework#46
URL: https://github.com/Tamdoma/tamdoma-framework/issues/46

Unverified intake.

## Observation

In `arch-differentiate-satellite-anatomy`, `local_qa` `question_detail` pages get their slug from the slug pool and their `question_text` from a separate, independent draw. The URL and the question rendered on that page therefore describe different things.

Observed output before a local patch:

```
/under-eye-versus-cheek-filler
   "Can filler be dissolved if the result looks wrong?"
/can-filler-migrate
   "What is the youngest sensible age for preventative Botox?"
```

`question_detail` appears to be the only content-bearing kind that does this. Every other kind derives its slug from the value it displays — `slugify(providerNames[index])`, `slugify(topicNames[index])`, `slugify(serviceCities[index])`, `slugify(geoScopes[index])` — in the same expression in `scripts/generate-sitemap.ts`.

A related issue: `question_detail` pages are parented round-robin under whichever `topic_cluster` shares their index, so questions land under unrelated topics (`/rosacea-management/dissolving-filler-after-bad-result`).

The shipped `hvac` pools hide both, because their question and slug text is generic enough that a mismatch is not visible.

## Location

`.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, in `buildPages` — the `rawSlug` ternary and the `questionTexts` draw. Affects `site_type: local_qa` only. Downstream, `url_path` is the canonical page identity for the schema, links, images, and content phases, so the mismatch propagates into published pages.

## Reproduction

Run the skill for any `local_qa` site whose `qa-questions` pool has recognisably distinct questions, then compare each `question_detail` page's `slug` against its `question_text`. Reproduces on every seed; the two draws are never correlated.

## Expected behavior

A `question_detail` page's slug should describe the question shown on it, the way every other page kind's slug describes its own content. Ideally the question's topic should also determine its parent cluster.

## Urgency

Medium. Not a crash — output is schema-valid and deterministic. But it silently produces incoherent published pages, and it is invisible until a niche has distinctive question text, so an operator can ship a whole network before noticing.

Workaround used locally: let a `qa-questions` pool supply `pairs` of `{question, slug, group}` and a `qa-topics` pool supply `groups`; draw the pair together and parent each question under its own group's cluster. Pools without `pairs`/`groups` keep the current behavior, so existing networks stay byte-identical (verified against hvac / phoenix-az: sha256 unchanged).

## Source: Tamdoma/tamdoma-framework#47
# arch-differentiate-satellite-anatomy: pool-smell gate misses qa-* pools and numbered filler defeats phrase repetition

Source: Tamdoma/tamdoma-framework#47
URL: https://github.com/Tamdoma/tamdoma-framework/issues/47

Unverified intake.

## Observation

The pool-smell gate in `test/acceptance.test.ts` has two gaps that together let obviously formulaic pool content pass.

**1. Several pools are never scanned.** `validatePoolSmells()` builds its file list from `slug-pools`, `topic-pools` and `provider-pools` only. These are not scanned at all:

- `qa-questions/<niche>/default.json`
- `qa-topics/<niche>/default.json`
- `qa-geo-scopes/<geo>.json`
- `neighborhoods/<geo>.json`

Three of those four are rendered as visible page copy — question text, cluster titles, geo scope labels — so they are exactly the surfaces where formulaic text is most damaging.

**2. A numeric suffix defeats the phrase-repetition check.** `validatePoolValues()` builds its repetition key from the first five word-tokens:

```
values.map(v => v.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).slice(0, 5).join(' '))
```

A trailing number lands *inside* that five-token window, so numbering a single stem produces 60 distinct keys and repetition computes as 0.00:

```
why-aesthetic-care-answer-01   ->  "why aesthetic care answer 01"
why-aesthetic-care-answer-02   ->  "why aesthetic care answer 02"
```

That pool is in `slug-pools`, so it *is* scanned — and still passes, despite being one stem repeated 60 times.

Content that passed both gates locally:

```
"How long do injectable results usually last number 8?"
"Injectables Topic 01"
"Los Angeles service area 01"
```

## Location

`.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` — `validatePoolSmells()` (file list) and `validatePoolValues()` (repetition key). Ban list at `data/llm-tic-bans.json`.

## Reproduction

1. Author a `slug-pools/<niche>/question_detail/default.json` of one stem with `-01`..`-60` suffixes.
2. Author a `qa-questions/<niche>/default.json` whose entries end in "number N".
3. Run `bun .claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` — passes.

## Expected behavior

The gate should scan every pool that reaches a page, including the `qa-*` and `neighborhoods` pools, and the repetition key should not be satisfiable by appending a number. Stripping trailing numeric tokens before building the key, or taking the key from the first five *non-numeric* tokens, would catch the numbered-stem case.

## Urgency

Medium. No crash and no invalid output, but the gate's purpose is to stop formulaic content reaching a satellite network, and this content is exactly what it is meant to catch. An operator authoring a new niche gets a green gate on pools that are visibly machine-padded.

## Source: Tamdoma/tamdoma-framework#49
# test-audit-satellite-network's Lighthouse check cannot run: it passes file:// URLs, which Lighthouse rejects on both versions preflight allows

Source: Tamdoma/tamdoma-framework#49
URL: https://github.com/Tamdoma/tamdoma-framework/issues/49

Unverified intake.

Fifth finding from the `satellite-network` blueprint, first one in `per-site-audit` (phase 13). Related to #42 and #44, which cover the `per-site-build` → `per-site-dom-anonymize` boundary.

## Observation

`test-audit-satellite-network` runs Lighthouse against built pages as a `file://` URL. From `scripts/audit-core.ts`, `runLighthouse`:

```js
const output = commandOutput(
  ['lighthouse', `file://${resolve(filePath)}`, '--output=json', '--quiet', '--chrome-flags=--headless'],
  'LIGHTHOUSE_VERSION_MISMATCH'
);
```

Lighthouse rejects `file://` in `core/lib/url-utils.js` `normalizeUrl`, which requires an http/https protocol:

```
Runtime error encountered: The URL you have provided appears to be invalid.
LighthouseError: INVALID_URL
    at UrlUtils.normalizeUrl (.../lighthouse/core/lib/url-utils.js:274:13)
    at gatherFn (.../lighthouse/core/gather/navigation-runner.js:272:67)
```

Preflight constrains the version to major 11 or 12:

```js
if (!majorInRange(lighthouseVersion, 11, 12)) throw new AuditHalt('LIGHTHOUSE_VERSION_MISMATCH', lighthouseVersion);
```

Both endpoints of that range were installed and tested. **Both reject `file://`**, so there is no version satisfying preflight on which the check can run.

Because the failure surfaces through `commandOutput(..., 'LIGHTHOUSE_VERSION_MISMATCH')`, a working, in-range Lighthouse reports a *version mismatch*, which points an operator at the version pin rather than at the URL scheme.

## Measurement

| Lighthouse | preflight verdict | `file://` audit |
|---|---|---|
| 11.7.1 | in range | `INVALID_URL` |
| 12.8.2 | in range | `INVALID_URL` |

Tested against a minimal space-free page under `/tmp` as well as real built pages, with `CHROME_PATH=/usr/bin/chromium` and `--chrome-flags="--headless --no-sandbox"`. The minimal case isolates it from any path-encoding question: the rejection is the scheme, not the path. Percent-encoding the path does not change the result.

## Location

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `runLighthouse` (the `file://` invocation) and the preflight version range
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-lighthouse.md`
- Blueprint `satellite-network`, phase `per-site-audit`

## Reproduction

Every run, every site, any in-range Lighthouse.

1. Install `lighthouse@11` or `lighthouse@12`; confirm preflight accepts it.
2. Dispatch `per-site-audit` in `per-site` mode for any site with a built `dist/`.
3. `check-lighthouse` invokes `lighthouse file://<abs path> --output=json --quiet`.
4. Lighthouse exits with `INVALID_URL`; the audit reports `LIGHTHOUSE_VERSION_MISMATCH`.

## Expected behavior

- `runLighthouse` serves `dist/` over a local HTTP origin for the duration of the sample and audits `http://127.0.0.1:<port>/<path>`, which is also closer to how the pages are actually delivered — several Lighthouse categories behave differently over `file://` even where it is accepted.
- The halt code distinguishes "Lighthouse could not audit this URL" from "Lighthouse is the wrong version", so the message points at the real cause.
- `subroutines/validation/check-lighthouse.md` states the serving requirement in its Inputs.

## Urgency

Blocking for `per-site-audit`, which is the blueprint's deploy-readiness gate — nothing downstream of it can run. No operator-side workaround exists: the URL is constructed inside the skill with no configuration hook, so the only routes are editing the skill or supplying `handoff.inputs.lighthouse_recorded_output`. The latter is a test fixture path, and feeding pre-written scores into a deploy gate defeats the gate; it has not been used here.

Environment: Lighthouse installed via npm into a user-local prefix, Chromium 1:141 at `/usr/bin/chromium`, no `google-chrome` binary. `exiftool` 13.55, `node-html-parser` 6.1.13, `sentence-splitter` 4.4.1, `.claude/browser-core` present — every other preflight prerequisite passes.

## Adjacent observation, not yet a failure

`lighthouse_sample_size_per_site` must be `>=` the number of distinct page kinds on a site:

```js
if ((config.lighthouse_sample_size_per_site || 0) < pageKindCount) throw new AuditHalt('LIGHTHOUSE_SAMPLE_TOO_SMALL', ...);
```

This network is configured at 5, and the two `local_qa` sites have exactly 5 page kinds (`about`, `geo_cluster`, `home`, `question_detail`, `topic_cluster`). It passes with zero headroom, so adding one page kind to a `local_qa` site would halt the audit with no other change. Worth a note in the config documentation.

## Source: Tamdoma/tamdoma-framework#50
# arch-discover-page-schema: three unpinned derivations cause divergent output across parallel forks

Source: Tamdoma/tamdoma-framework#50
URL: https://github.com/Tamdoma/tamdoma-framework/issues/50

Unverified intake.

## Observation

`arch-discover-page-schema` leaves three derivations unpinned, so parallel forks of the same blueprint phase produce divergent output for equivalent inputs.

1. **Intake-absent identity hash preimage.** `entity-intake.md` step 5 defines `_identity_binding_hash = sha256(canonical_json(entity_intake) || "|" || persona.id || "|" || geography_canonical_string || "|" || seed_hex)`, but never defines the case where `entity_intake` is absent — which is every non-`partner_business` site. Forks must each invent a filler for the intake slot.

2. **Editorial reviewer draw encoding.** The draw is specified as `index = sha256(...) % pool_len` without pinning the hash-to-integer encoding. Two sibling `review_or_comparison` sites in one network independently chose different encodings — full 64-hex digest vs truncated 12-hex — and drew different reviewer names for the same provider name. Reviewer names are visible page content, not internal identifiers.

3. **local_qa node ordering contradicts the purity gate.** `mapping.json` sets `top_entity: CollectionPage` for `local_qa` `topic_cluster` and `geo_cluster`, but both templates (`templates/local-qa-topic-cluster.json`, `templates/local-qa-geo-cluster.json`) list the `Organization` publisher node first in `@graph`. `process.md` step 27 asserts `payload[0].@type == mapping.json.cells[site_type][page_kind].top_entity`. As shipped, every `local_qa` site must silently reorder `@graph` nodes to pass its own gate.

Separately: the skill's handoff notes and `kit/quickref.md` state that `test-audit-satellite-network` re-derives `_identity_binding_hash` from operator intake. A grep of `.claude/skills/test-audit-satellite-network/` returns no reference to `_identity_binding_hash`, so the hash appears to be inert downstream.

## Location

`.claude/skills/arch-discover-page-schema/` — `entity-intake.md` (step 5, and the editorial reviewer draw section), `mapping.json` (`local_qa.topic_cluster.top_entity`, `local_qa.geo_cluster.top_entity`), `templates/local-qa-topic-cluster.json`, `templates/local-qa-geo-cluster.json`, `process.md` (step 27), `kit/quickref.md`. Observed in blueprint `satellite-network`, phase `per-site-schema-discovery`.

## Reproduction

Observed while running `per-site-schema-discovery` across a ten-site network with no `partner_business` sites.

- (1) and (2): dispatch the skill for two sibling `review_or_comparison` sites as separate forks. Each fork independently resolves the intake-absent preimage and the reviewer-draw encoding; the two encodings produced different reviewer names for the same provider string. Reproduced once, across two sites, and the divergence was visible in the two execution logs.
- (3): dispatch for any `local_qa` site and compare the template `@graph` node order against `mapping.json` `top_entity` and `process.md` step 27. Deterministic from the shipped assets, no run required.

## Expected behavior

The skill's assets should fully determine its output for a given handoff. Specifically: `entity-intake.md` should define the preimage for the intake-absent case; the reviewer draw should pin its hash-to-integer encoding; and `mapping.json`, the `local_qa` cluster templates, and the step 27 gate should agree on which node leads `@graph`. The documented downstream consumer of `_identity_binding_hash` should either re-derive it or the claim should be corrected.

## Urgency

Affects reproducibility and cross-site consistency of generated schema, including visible page content (reviewer names). No output is wrong in isolation — each fork's choice is internally consistent and schema-valid — but sibling sites in one network disagree, and re-running a site can change its published reviewer names.

Workaround in use: the orchestrator pins all three decisions explicitly in each handoff's `objective` (canonical JSON `null` in the intake slot; `Number(BigInt('0x' + sha256hex.slice(0, 12)) % BigInt(pool_len))` with linear-probe advance, matching the house convention at `arch-define-entity/scripts/generate-persona.ts:365`; and leading the cluster payloads with the `CollectionPage` node). One site was regenerated to bring it into line.

## Source: Tamdoma/tamdoma-framework#52
# test-audit-satellite-network resolves pages by bare leaf slug against a route-keyed map, so every page below depth 1 is invisible to it

Source: Tamdoma/tamdoma-framework#52
URL: https://github.com/Tamdoma/tamdoma-framework/issues/52

Unverified intake.

Sixth finding from the `satellite-network` blueprint, second in `per-site-audit`. Related to #49, and upstream of it — this halts the audit before the Lighthouse check is reached.

## Observation

Two functions in `scripts/audit-core.ts` build a map keyed by `slugForHtml()`, which returns the **dist-relative route**, then look pages up by the **bare leaf slug** that `link-plan.json` and `03-ia/sitemap.json` actually carry. Every page below depth 1 misses.

`slugForHtml` (~line 620):

```js
const relative = filePath.slice(dist.length + 1)...replace(/\/index\.html$/, '').replace(/\.html$/, '');
```

For `dist/straight-talk-on-botox/anti-aging-products-that-do-nothing/index.html` that returns `straight-talk-on-botox/anti-aging-products-that-do-nothing`. The corresponding `link-plan.json` entry is `{"slug": "anti-aging-products-that-do-nothing", ...}`.

**1. `checkLinkPayload` — halts the audit.**

```js
const filePathBySlug = new Map(htmlFiles(dist).map((filePath) => [slugForHtml(dist, filePath), filePath]));
```

`evaluateClientLink` then does `filePathBySlug.get(builtSlug)` where `builtSlug` is `planned.slug` (with a `home` → `index` special case), returns `planned_page_missing` on the miss, and `checkLinkPayload` throws `CLIENT_LINK_PAYLOAD_MISSING`.

`check-link-payload` is the first entry in `perSiteCheckIds()` and `runPerSiteStrict` maps the list in order, so the audit stops there: **zero of eleven per-site gates are evaluated** and no `per-site-comparison-payload.json` is emitted, which also blocks `network-comparison`.

**2. `pageKindEntries` — silently truncates instead of halting, which is worse.**

```js
const entries = pageRows.flatMap((page) => {
  const filePath = htmlBySlug.get(page.slug);
  if (filePath === undefined) return [];
  ...
```

Same mismatch, but `flatMap` drops the misses, so consumers receive a shorter page set with no error. `sampledPageFiles` — the Lighthouse page-kind sampler — is one of those consumers. Even with #49 fixed, it would sample a set containing no `article` pages at all, and preflight's `lighthouse_sample_size_per_site < pageKindCount` guard would compare against the truncated kind count and pass, masking it.

## Measurement

One site (14 HTML pages, 13 content pages + `404.html`):

```
check-link-payload: planned 13, present 5, missing 8  ->  CLIENT_LINK_PAYLOAD_MISSING
```

The 5 "present" are exactly the pages where route == leaf slug: `index`, `our-story`, and three topic hubs. The 8 "missing" are exactly the depth-2 articles.

Independently verified on disk: all 13 content pages exist, and every one carries an anchor to the configured client URL — grep over the built HTML returns 1 match per page (2 on one hub, body plus footer). Nothing is actually missing; the gate cannot see the pages.

`03-ia/sitemap.json` already carries the field that resolves correctly:

```json
{ "slug": "anti-aging-products-that-do-nothing",
  "url_path": "/straight-talk-on-botox/anti-aging-products-that-do-nothing",
  "page_kind": "article", "depth": 2, "parent_url_path": "/straight-talk-on-botox" }
```

## Location

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkLinkPayload`, `evaluateClientLink`, `pageKindEntries`, `slugForHtml`
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md`
- Blueprint `satellite-network`, phase `per-site-audit`

## Reproduction

Every run, every site with any page below depth 1 — which is every site in a normal hub-and-article IA.

1. Build a satellite site whose `03-ia/sitemap.json` nests articles under topic hubs.
2. Dispatch `per-site-audit` in `per-site` mode.
3. `check-link-payload` reports `planned N, present <depth-0/1 count>` and halts with `CLIENT_LINK_PAYLOAD_MISSING`.
4. `planned_page_missing` is reported for pages that exist on disk with correct links.

A flat IA hides the bug entirely, which is likely why it has not surfaced before.

## Expected behavior

- Both functions resolve a planned page to its built file through `sitemap.json`'s `url_path`, falling back to the slug, rather than assuming leaf slug == route.
- `pageKindEntries` halts or reports on an unresolvable page instead of silently dropping it; a truncated page set reaching Lighthouse sampling should not be possible without an error.
- `planned_page_missing` distinguishes "no such file" from "could not resolve slug to a route", since they need different fixes.

## Urgency

Blocking, and it is gate one of eleven, so an operator learns nothing else about their network until it clears. The silent variant is the more serious of the two: it produces confident, incomplete audit evidence rather than an error.

Worked around locally with a `distPathIndex(siteRoot)` helper that keys built files by route and additionally by bare slug where `sitemap.json`'s `url_path` resolves one, used by both `checkLinkPayload` and `pageKindEntries`. Kept as a marked local patch pending the upstream fix.

## Source: Tamdoma/tamdoma-framework#53
# dev-anonymize-dom strips data-astro-cid-* attributes from elements but leaves the CSS selectors that target them, silently killing every scoped style rule

Source: Tamdoma/tamdoma-framework#53
URL: https://github.com/Tamdoma/tamdoma-framework/issues/53

Unverified intake.

Seventh finding from the `satellite-network` blueprint. Found because `per-site-audit` halted on `GENERATOR_METADATA_FOUND`, but the fingerprint leak is the lesser half of it.

## Observation

`dev-anonymize-dom`'s `strip-generator-fingerprints.ts` removes attributes whose names start with any prefix in `data/generator-fingerprint-patterns.json`:

```json
"attribute_prefixes": ["data-astro-cid-", "data-astro-source-", "data-svelte-", "data-vite-"]
```

It removes them **from elements only**. It does not touch the CSS that selects on them. Astro's default `scopedStyleStrategy: 'attribute'` compiles every scoped style to `.class[data-astro-cid-xxxxxxxx]`, so after anonymization the selectors remain and the attributes they need are gone. **Every scoped rule matches nothing.**

Measured on one built homepage, before and after a `status: ok` anonymizer run:

```
before: data-astro-cid-* as element attribute = 87   inside <style> = 39
after:  data-astro-cid-* as element attribute =  0   inside <style> = 39
```

Dead rules on that one page:

| stylesheet | rules | rules whose selector needs a now-absent attribute |
|---|---|---|
| inline `<style>` | 21 | **21** |
| `_a-<hash>/index.<hash>.css` | 50 | 13 |

All ten sites in the network were affected, 13–43 files each.

## Why nothing caught it

- The anonymizer's own `verify-post-anonymization.ts` reports `astro_references_absent`, but that check is `source.includes("_astro/")` — the asset **directory path**, not the scoped-style attribute. It passed on every site.
- The anonymizer's summary recorded `fingerprint_attributes_removed: 1229` and `status: "ok"`, which reads as success. It is counting exactly the removals that broke the pages.
- `test-audit-satellite-network`'s `checkGeneratorMetadata` halts on `html.includes('data-astro')`, which catches the leftover **selector text** in inline `<style>` blocks. So the audit does stop the site — for the stated reason "generator metadata", not "your stylesheets are dead". An operator reading that halt would strip the remaining strings and ship a visually broken site that now passes the gate.

That last point is the reason to treat this as more than a cosmetic leak: the obvious fix for the reported symptom makes the real defect permanent and invisible.

## Location

- `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts`
- `.claude/skills/dev-anonymize-dom/data/generator-fingerprint-patterns.json` (`attribute_prefixes`)
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` (`residualAstroReferences`, `astro_references_absent`)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`checkGeneratorMetadata`)
- `.claude/skills/dev-build-astro` — the config template it emits does not set `scopedStyleStrategy`, so Astro's `attribute` default applies

## Reproduction

Every run, every site, any Astro build using scoped styles — which is the default for a `.astro` component with a `<style>` block.

1. Build a satellite site with `dev-build-astro`'s config template as shipped.
2. Confirm `dist/**/*.html` contains `data-astro-cid-*` both as element attributes and inside `<style>` selectors.
3. Run `dev-anonymize-dom`. It reports `status: ok` and all 10 verification checks true.
4. Element attributes are gone; selectors remain; scoped styling no longer applies.
5. `per-site-audit` then halts with `GENERATOR_METADATA_FOUND`.

## Expected behavior

Any of:

- `strip-generator-fingerprints` rewrites the matching CSS selectors when it removes an attribute, or refuses to remove attributes it cannot also unbind from CSS.
- `dev-build-astro`'s config template sets `scopedStyleStrategy: 'class'`, so scoped styles are keyed by a class that `hash-css-classes` already rewrites consistently in both CSS and HTML. This is the local workaround and it verifies clean.
- `verify-post-anonymization`'s `astro_references_absent` checks for `data-astro` too, not only `_astro/`, so the anonymizer stops reporting `ok` on output carrying the marker.
- A post-anonymization check that no surviving selector references an attribute or class absent from the document — which would have caught this as a broken-stylesheet error rather than as a fingerprint string two phases later.

## Urgency

High, and worse than blocking: the anonymizer reports success, its own verifier passes, and the damage is invisible until something renders the page. The audit's halt is accidental cover — it catches the leftover string, not the breakage, and the naive remedy for the reported symptom removes the last visible trace.

Worked around locally by setting `scopedStyleStrategy: 'class'` in all ten `astro.config.mjs` files and rebuilding. Verified after: zero `data-astro` occurrences network-wide, 190 pages intact, and every scope token appearing in a selector also present on elements in the same document. Phase 12 is being re-run across the network from the corrected builds.

## Source: Tamdoma/tamdoma-framework#59
# check-rendered-contrast halts on semantic.colors.light.surface.tint, a key shipped in 7 of 10 medical_aesthetics design systems

Source: Tamdoma/tamdoma-framework#59
URL: https://github.com/Tamdoma/tamdoma-framework/issues/59

Unverified intake.

## Observation

A `per-site` run of `test-audit-satellite-network` halted at `check-rendered-contrast`:

```
CONTRAST_BACKGROUND_UNRESOLVED
Expected semantic.colors.light.surface keys base,card,elevated; received base,card,elevated,tint
```

The halt is raised during token parsing, before any contrast value is measured. Call path reported: `readContrastTokenModel` (`scripts/audit-core.ts:894`) -> `throwContrastInfrastructureHalt` (`:880`) -> `throwContrastHalt` (`:876`), reached from `checkRenderedContrast` (`:976`) inside `runPerSiteStrict` (`:369`).

The key set is compared for exact equality. `scripts/contrast-core.ts:57`:

```ts
const surfaceRoles: SurfaceRole[] = ['base', 'card', 'elevated'];
```

`scripts/contrast-core.ts:60`:

```ts
function assertExactKeys(map: YamlMap, expected: string[], field: string): void {
  const actual = Object.keys(map).sort();
  const wanted = [...expected].sort();
  if (actual.join(',') !== wanted.join(',')) {
    throw new Error(`Expected ${field} keys ${wanted.join(',')}; received ${actual.join(',')}`);
  }
}
```

It is applied at `contrast-core.ts:92` to `semantic.colors.<scheme>.surface`, at `:93` to `semantic.colors.<scheme>.surface_foreground`, and at `:102` to each `surface_foreground.<surface>`.

The rejected `tint` key is present in design systems shipped with the framework. 7 of the 10 under `.claude/shared/design-systems/medical_aesthetics/` define it. From `local-expert-bergenline-terracotta-red/tokens.yaml`, lines 134-138:

```yaml
      surface:
        base: "#FBF7F2"      # warm cream, one step warmer than stone.50
        card: "#FFFFFF"
        elevated: "#FFFFFF"
        tint: "#F8EEE1"      # brand.accent.200 — sand band / highlight fill
```

The affected site's `05-design-system/tokens.yaml` is a verbatim copy of that shipped file, identical values and comments; it was not edited by the operator.

Two further facts observed on disk, reported because they bear on what a fix has to satisfy:

- All 10 shipped systems define `surface_foreground` with exactly `base`, `card`, `elevated`. None defines `surface_foreground.tint`. `surface` and `surface_foreground` therefore disagree in the shipped files themselves, while `contrast-core.ts` requires both to equal the same three-key set.
- `tint` is consumed by the build. On the site inspected, 16 files under `07-build/src/` reference it and it is emitted as the CSS custom property `--surface-tint`, used at `src/components/PageHero.astro:35` (`.hero--home { background: var(--surface-tint); }`) and `src/components/ProseSection.astro:19` (`.section--tint { background: var(--surface-tint); }`).

Scope on the reporting network: 9 of 10 sites carry `surface.tint`. The one that does not uses a design system from among the 3 shipped systems without it.

## Location

Tamdoma framework, `satellite-network` blueprint, `per-site-audit` phase.

Skill: `test-audit-satellite-network`, check `check-rendered-contrast`.
Sources: `scripts/contrast-core.ts` (lines 57, 60, 92, 93, 102) and `scripts/audit-core.ts` (lines 369, 876, 880, 894, 976).
Data: `.claude/shared/design-systems/medical_aesthetics/*/tokens.yaml`.

## Reproduction

Run `test-audit-satellite-network` in `per-site` mode against a site whose `05-design-system/tokens.yaml` came from one of the 7 shipped `medical_aesthetics` design systems that define `surface.tint`.

Observed every time on the sites carrying that key — 9 of 10 on the reporting network.

## Expected behavior

A design system shipped with the framework should pass the framework's own audit gates unmodified.

Reporter's statement of the intended contract: surfaces that carry no text should not halt the check. Contrast should be measured for surfaces that have a `surface_foreground` entry, with additional fill-only surface keys tolerated — `keys(surface_foreground)` being a subset of `keys(surface)`, rather than exact equality asserted in both directions.

## Urgency

Blocking. `check-rendered-contrast` is a critical-severity gate in the per-site deploy-readiness audit, and the halt occurs during token parsing, so no partial contrast result is produced and the audit cannot continue. It blocks 9 of 10 sites on the reporting network.

No workaround available downstream. The framework tree is upstream-preferred on merge, so a local edit to `contrast-core.ts` is overwritten by the next framework update. Deleting `tint` from the token files is not viable either, since the build consumes it as `--surface-tint` for hero and section backgrounds.

## Source: Tamdoma/tamdoma-framework#60
# check-rendered-contrast is unsatisfiable in the satellite-network blueprint: per-site-dom-anonymize hashes the contrast carrier classes it requires

Source: Tamdoma/tamdoma-framework#60
URL: https://github.com/Tamdoma/tamdoma-framework/issues/60

Unverified intake.

Related to #59 by file, but a separate defect: #59 is about token key vocabularies, this is about the blueprint's phase ordering destroying the DOM evidence the check reads.

## Observation

After working past the two token-parsing halts in #59, `check-rendered-contrast` fails on every text element of every page of a satellite-network site:

```
expected exactly one semantic surface class, found 0
expected exactly one semantic foreground role class, found 0
```

The check resolves each text element's background and foreground by class name. `scripts/contrast-core.ts:372-381`:

```ts
const surfaceIndex = ancestry.findIndex((candidate) => classTokens(candidate).some((token) => token.startsWith('bg-surface-')));
...
const surfaceClasses = classTokens(surfaceElement).filter((token) => token.startsWith('bg-surface-'));
const roleClasses = classTokens(surfaceAncestry.find((candidate) => classTokens(candidate).some((token) => token.startsWith('text-role-'))) ?? element)
  .filter((token) => token.startsWith('text-role-'));
...
if (surfaceClasses.length !== 1 || !/^bg-surface-(base|card|elevated)$/.test(surfaceClasses[0])) {
```

So the check requires the literal class tokens `bg-surface-base|card|elevated` and `text-role-*` to be present in the audited HTML.

Two independent reasons they are not, either of which alone blocks the check.

## Blocker A — the build is not required to emit the carrier for this blueprint

The satellite-network blueprint declares a coupling contract for exactly this (`.claude/workspaces/seo/blueprints/satellite-network.md`):

```
| `satellite-design-contrast-carrier` | per-site-design-system | per-site-audit | .../design-create-design-system/kit/pattern-tokens-template.yaml | .../dev-build-astro/subroutines/phases/whole-skill-default.md | skill-gate-script | skill-gate-script | check-rendered-contrast | DCC-SAT-001 | .../test-audit-satellite-network/scripts/check-rendered-contrast.ts |
```

The carrier document it names is `dev-build-astro/subroutines/phases/whole-skill-default.md`. That document produces the carrier classes only through the composition path, described at line 267:

> Each section entry specifies: `component` (the `comp-*` ID to render), `background` (exactly one semantic `bg-surface-base|card|elevated` contrast carrier, or inherited from the body) ... Text descendants consume only the paired `text-role-*` values from `tokens.yaml`.

and line 270 scopes when that path is mandatory:

> **For website blueprint flows (local-business, national-brand, ecommerce), `composition_maps_path` is mandatory -- the orchestrator must provide it and the state machine enforces it at the `page_assembly` gate.**

`satellite-network` is not in that list, so the build has no obligation to take the composition path, and without it no `bg-surface-*` or `text-role-*` class is ever emitted. On the reporting network, all 10 sites built without it: `grep -rl "bg-surface-" <site>/07-build/src/` returns 0 files on every site, and the pages render bespoke components using scoped CSS custom properties (`background: var(--surface-tint)`) instead.

Related: the `layout-plan.json` produced for these sites has `section_sequence` entries of the shape `{section_id, variant, source}` and carries no `background` field at all, while `dev-build-astro/kit/contracts.md:125-137` shows composition entries carrying `"background": "bg-surface-base"` and emitting `className="bg-surface-base text-role-body"` at `contracts.md:191-192`. The two shapes do not line up.

So one framework document declares the carrier must arrive at `per-site-audit`, and another framework document excuses this blueprint from producing it.

## Blocker B — per-site-dom-anonymize destroys the carrier before per-site-audit reads it

This is the decisive one, because it makes the check unsatisfiable even if Blocker A is fixed.

The blueprint orders `per-site-dom-anonymize` (phase 12) before `per-site-audit` (phase 13). `dev-anonymize-dom`'s `hash-css-classes` pass rewrites every class token in the dist to a per-site hashed token. It has no preserve list, exclusion list or allowlist — searching `scripts/hash-css-classes.ts` for `preserve`, `exclude`, `skip`, `allowlist` or `reserved` returns nothing.

Therefore any `bg-surface-base` emitted by the build becomes something of the form `_<site-hash>_<token>` in the audited dist, and `/^bg-surface-(base|card|elevated)$/` cannot match it. Observed prefix on the reporting site: `_8134f96e_`.

The net effect is that `check-rendered-contrast` can never produce a pass in the satellite-network blueprint, for any site, under any build strategy, as long as anonymization precedes the audit.

## Location

Tamdoma framework, `satellite-network` blueprint.

- Blueprint contract `DCC-SAT-001` in `.claude/workspaces/seo/blueprints/satellite-network.md`
- `test-audit-satellite-network`: `scripts/contrast-core.ts:372-394`, `scripts/check-rendered-contrast.ts`, check id `check-rendered-contrast` (position 9 of 11 in `perSiteCheckIds()`, `scripts/audit-core.ts:1408`)
- `dev-build-astro`: `subroutines/phases/whole-skill-default.md:267,270`, `kit/contracts.md:125-137,191-192`
- `dev-anonymize-dom`: `scripts/hash-css-classes.ts`

## Reproduction

Run the satellite-network blueprint through `per-site-build`, `per-site-dom-anonymize`, then `per-site-audit` in `per-site` mode. `check-rendered-contrast` reports `expected exactly one semantic surface class, found 0` for every text-bearing element on every route.

Observed on all pages of the site audited; the mechanism applies to all 10 sites of the network and is not data-dependent.

## Expected behavior

`check-rendered-contrast` should be satisfiable by a site the blueprint itself produced.

Reporter's observations on what a resolution has to reconcile, offered as context rather than a prescribed fix:

- Either the satellite-network build path must be obliged to emit the contrast carrier (which requires `whole-skill-default.md:270` to include this blueprint, and `layout-plan.json` to carry the `background` field `contracts.md` expects), or contract `DCC-SAT-001` should not name a gate the blueprint cannot feed.
- Independently, the carrier class tokens must survive `hash-css-classes`, or the contrast check must read a pre-anonymization artifact, or the audit must precede anonymization. As it stands the phase order alone defeats the check.
- Token-level contrast validation is unaffected and does pass: `validateSchemeContrast` (`contrast-core.ts:209`) verified `body`, `heading`, `muted` and `link` against all three surfaces at 4.5:1 on the reporting site. Only the per-element DOM confirmation is blocked.

## Urgency

Blocking, and not workaroundable downstream. `check-rendered-contrast` is a critical-severity gate at position 9 of the 11 per-site checks, so the per-site audit cannot complete and `per-site-deploy` stays gated behind it.

Retrofitting the carrier classes into the build does not help while Blocker B stands. Editing the framework tree locally is not durable, since it is upstream-preferred on merge.

## Source: Tamdoma/tamdoma-framework#61
# checkDilutorProvenance compares two different site_id vocabularies, so DILUTOR_LEDGER_MISSING always fires in network-comparison mode

Source: Tamdoma/tamdoma-framework#61
URL: https://github.com/Tamdoma/tamdoma-framework/issues/61

Unverified intake.

## Observation

`test-audit-satellite-network` in `network-comparison` mode halts during `networkQAChecks`:

```
DILUTOR_LEDGER_MISSING
site-6:home:https://patch.com/new-jersey/weehawken-nj
```

The underlying data is complete and internally consistent. On the site that halted, `04-content/weave-manifest.json` contains 113 dilutor links across `pages[].links` and 113 corresponding entries in `placed_dilutor_urls`, with matching `url` and `page_slug` values.

The mismatch is the `site_id` component of the lookup key. `scripts/audit-core.ts:1366-1376`:

```ts
function checkDilutorProvenance(siteRoot: string, siteId: string, config: AuditConfig): void {
  const manifestPath = join(siteRoot, '04-content', 'weave-manifest.json');
  if (!existsSync(manifestPath)) throw new AuditHalt('DILUTOR_LEDGER_MISSING', manifestPath);
  const manifest = readJson<WeaveManifest>(manifestPath);
  const placed = new Set((manifest.placed_dilutor_urls || []).map((entry) => `${entry.site_id}|${entry.page_slug}|${entry.url}`));
  ...
      if (targetUrl === undefined || !placed.has(`${siteId}|${page.slug}|${targetUrl}`)) {
        throw new AuditHalt('DILUTOR_LEDGER_MISSING', `${siteId}:${page.slug}:${targetUrl || 'missing-target-url'}`);
      }
```

The `placed` set is keyed with `entry.site_id`, read from the manifest. The lookup is keyed with `siteId`, the parameter. They come from different producers and use different vocabularies.

The caller supplies the payload's id (`scripts/audit-core.ts:1307-1308`):

```ts
    checkQaLinkPlan(entry.siteRoot, entry.payload.site_id, config);
    checkDilutorProvenance(entry.siteRoot, entry.payload.site_id, config);
```

`entry.payload.site_id` is the directory-style id, matching `satellite-network-config.json`, which lists `"site_id": "site-1"`, `"site-2"`, and so on.

`weave-manifest.json`, produced by `write-satellite-content`, uses a slugged identifier instead. Observed across four sites of the reporting network:

```
site-1   manifest site_id: medical-aesthetics-hoboken-nj-546cca8ccfc70ce0          placed records: 42
site-5   manifest site_id: medical-aesthetics-weehawken-nj-3f7205c5e3ed4b71        placed records: 41
site-6   manifest site_id: medical-aesthetics-weehawken-nj-596d083b59e11008        placed records: 113
site-10  manifest site_id: medical-aesthetics-west-new-york-nj-045e6b18cd473721    placed records: 83
```

In each case every entry in `placed_dilutor_urls` carries that same manifest-local id, and no entry carries a `site-N` id. So `placed.has(...)` cannot match on the first dilutor link of the first `local_qa` site examined, regardless of the link data.

The check is verifying intra-file consistency — that each dilutor link in a manifest has a placement record in the same manifest — so the `site_id` component contributes nothing to the comparison other than the namespace collision.

## Location

Tamdoma framework, `satellite-network` blueprint, `per-site-audit` phase, `network-comparison` mode.

- `test-audit-satellite-network`: `scripts/audit-core.ts:1362-1378` (`checkDilutorProvenance`), called from `networkQAChecks` at `:1307-1308`, reached via `runNetworkComparison` at `:542`.
- Producer of the manifest ids: `write-satellite-content`, `04-content/weave-manifest.json` (`site_id` at top level and on every `placed_dilutor_urls` entry).
- Producer of the payload ids: `satellite-network-config.json` and the per-site comparison payloads.

## Reproduction

Run `test-audit-satellite-network` in `network-comparison` mode over a satellite network containing at least one `local_qa` site whose content was produced by `write-satellite-content`.

Halts on the first dilutor link of the first `local_qa` site. Observed on the reporting network, which has two `local_qa` sites (113 and 83 dilutor links respectively); neither can pass.

Note that `checkQaLinkPlan` is called with the same `entry.payload.site_id` on the preceding line, so any id-keyed comparison there is worth checking for the same defect.

## Expected behavior

The check should compare the two halves of one manifest against each other without crossing id namespaces — for example keying both sides on the manifest's own `site_id`, or on `page_slug|url` alone, which is already unique within a single manifest.

More generally, one site identifier vocabulary should hold across skills, or the conversion between them should be explicit where artifacts from different producers are compared.

## Urgency

Blocking for `network-comparison` mode, which is where the two deferred per-site checks (`check-cross-site-content-overlap-deferred`, `check-dom-uniqueness-deferred`) are resolved. The halt occurs in `networkQAChecks`, before the comparison metrics run, so no network-level artifact is produced.

No workaround available downstream: the manifest ids come from the content-weave phase and rewriting them to `site-N` would break the manifest's own internal references, while the framework tree is upstream-preferred on merge so a local edit to `audit-core.ts` does not survive an update.

## Source: Tamdoma/tamdoma-framework#62
# admin-bootstrap-operator-ds cannot be invoked: its only deliverable root is rejected by the handoff output-path validator

Source: Tamdoma/tamdoma-framework#62
URL: https://github.com/Tamdoma/tamdoma-framework/issues/62

Unverified intake.

## Observation

`admin-bootstrap-operator-ds` cannot be dispatched at all. The handoff schema requires a deliverable path, and every path the skill could legitimately declare is rejected by the same validator.

Sequence observed, dispatching through the canonical `Agent` spawn lane with a handoff drafted by `.claude/hooks/infrastructure/handoff-resolver.ts draft admin-bootstrap-operator-ds --mode direct`:

1. With `outputs` containing only `log_path`:

```
[tamdoma][BLOCK][handoff-invalid] Invalid handoff JSON:
- Missing outputs.deliverable_path (file) or outputs.deliverable_dir (dir) skill=admin-bootstrap-operator-ds
```

2. With `outputs.deliverable_path` set to the skill's documented output, `.claude/shared/design-systems/_operator/`:

```
[tamdoma][BLOCK][handoff-invalid] Invalid handoff JSON:
- Invalid output path for outputs.deliverable_path: all outputs must target /.spec/ or /.temp/ directories; only outputs.deliverable_path and outputs.deliverable_dir may instead target the active named w…
```

3. With `outputs.deliverable_dir` set to `.claude/shared/design-systems/_operator`:

```
[tamdoma][BLOCK][handoff-invalid] Invalid handoff JSON:
- Invalid output path for outputs.deliverable_dir: all outputs must target /.spec/ or /.temp/ directories; only outputs.deliverable_path and outputs.deliverable_dir may instead target the active named wo…
```

So a deliverable path is mandatory, and the only path this skill writes to is not permitted. `.claude/shared/design-systems/` is neither `/.spec/`, nor `/.temp/`, nor the active named workspace (`seo` here).

The skill's own `SKILL.md` Output block names that location and no other:

```json
{
  "bootstrapped": true,
  "output_path": ".claude/shared/design-systems/_operator/",
  ...
}
```

Its documented inputs are only `force` and `subroutines` — there is no output-root override to redirect the deliverable into an allowed directory.

There is also no fallback lane. `.claude/skills/admin-bootstrap-operator-ds/scripts/` contains only a `.gitkeep`; the skill is entirely prose and subroutine driven (`subroutines/{phases,prep,connectors,finalize,validation}`), so it has no runnable entrypoint outside the agent dispatch path that the validator is closing.

## Downstream effect

`cast-satellite-status-report` hard-requires this skill's output. Its preflight (`scripts/preflight.ts:17`) halts:

```
OPERATOR_DS_MISSING
.claude/shared/design-systems/_operator/design-system.md,.claude/shared/design-systems/_operator/tokens.yaml
```

The root is resolved at `scripts/lib/state-types.ts:138`:

```ts
const dsRoot = resolveRepoPathField(handoff.inputs.ds_root_override || handoff.inputs.operator_ds_root || join('.claude', 'shared', 'design-systems', '_operator'));
```

and that skill's own troubleshooting entry for the halt code reads "Run the operator-tooling DS bootstrap first."

Nothing ships a prebuilt `_operator` design system: `find .claude -path "*_operator*"` returns no results in a fresh consumer repository. `.claude/shared/design-systems/` contains only the industry pool (`medical_aesthetics/`).

So in the `satellite-network` blueprint the `network-preapproval-status` phase cannot run, and it is the phase immediately before `network-human-gate`, the blueprint's only operator checkpoint.

## Location

Tamdoma framework.

- Skill: `.claude/skills/admin-bootstrap-operator-ds/` (`SKILL.md` Input and Output sections; empty `scripts/`)
- Validator: handoff output-path rule reported by `[handoff-invalid]` via `.claude/hooks/pretool/pretool-agent.ts`
- Consumer: `.claude/skills/cast-satellite-status-report/scripts/preflight.ts:17`, `scripts/lib/state-types.ts:138`, `kit/quickref.md` troubleshooting
- Blueprint: `satellite-network`, phase `network-preapproval-status`

## Reproduction

In a consumer repository with no `.claude/shared/design-systems/_operator/`, dispatch `admin-bootstrap-operator-ds` through the canonical `Agent` lane with any handoff. Every combination of the required `outputs.deliverable_path` / `outputs.deliverable_dir` is rejected: omitting it fails as missing, and supplying the skill's real output root fails as an invalid output path.

Every time; it is a schema rule, not data dependent.

## Expected behavior

A shipped skill should be dispatchable through the canonical lane. Either the output-path rule should permit this skill's shared-design-system root, or the skill should accept an output-root override so its deliverable can be declared somewhere the validator allows, or `_operator` should ship prebuilt so the bootstrap is not required before the first status report.

Reporter's note, offered as observation: `invoke-contract.md:169` states that a rejection is not permission to inline a skill and that the handoff must instead be drafted and delegated through the spawn lane. Here that instruction has no reachable outcome — the spawn lane is precisely what refuses the handoff — so the documented recovery path terminates without a way forward.

## Urgency

Blocking, with no downstream workaround. It gates `network-preapproval-status`, the phase feeding the `network-human-gate` checkpoint.

The framework tree is upstream-preferred on merge, so editing the validator or the skill locally does not survive an update. Hand-authoring `_operator/design-system.md` and `_operator/tokens.yaml` would bypass the skill's own `validation/post-bootstrap` subroutine and its provenance log (`_operator-bootstrap-log.json`), producing output that consumers would read as skill-generated when it is not.

## Source: Tamdoma/tamdoma-framework#63
# satellite-network builds every site from one generic template: layout-plan.json never reaches per-site-build, and dom_structural_similarity cannot detect the result

Source: Tamdoma/tamdoma-framework#63
URL: https://github.com/Tamdoma/tamdoma-framework/issues/63

Unverified intake.

Two coupled findings: a wiring gap that produces the homogeneity, and a metric that cannot see it. The second is reported alongside the first because it is why the first passed the deploy gate.

## Observation

After building and auditing a 10-site network, the operator reports that all ten sites look like the same site in different colours — same header, same layout, same page structure. The per-site audits and the network comparison had both reported a clean pass, with `dom_structural_similarity` at a network maximum of 0.041667 against a 0.7 threshold.

### Finding 1 — `layout-plan.json` is produced, then dropped

`design-pick-from-pool` (phase `per-site-layout-plan`) produces a differentiated `05-design-system/layout-plan.json` per site. The ten home-page `section_sequence` values genuinely differ:

```
site-1:  Header > BlogHero > FeaturedArticles > RecentArticles > TopicGrid > Footer
site-2:  Header > BlogHero > RecentArticles > FeaturedArticles > PopularArticles > TopicGrid > NewsletterCTA > Footer
site-3:  Header > BlogHero > FeaturedArticles > RecentArticles > PopularArticles > TopicGrid > Footer
site-4:  Header > BlogHero > RecentArticles > FeaturedArticles > TopicGrid > AuthorSpotlight > PopularArticles > NewsletterCTA > Footer
site-5:  Header > BlogHero > FeaturedArticles > RecentArticles > TopicGrid > Footer
site-6:  Header > Hero > ExpertCard > RelatedQuestions > GeoQuestionList > FAQBlock > CTA > Footer
site-7:  Header > BlogHero > RecentArticles > FeaturedArticles > PopularArticles > Footer
site-8:  Header > BlogHero > RecentArticles > FeaturedArticles > TopicGrid > PopularArticles > Footer
site-9:  Header > BlogHero > FeaturedArticles > RecentArticles > AuthorSpotlight > Footer
site-10: Header > Hero > ExpertCard > RelatedQuestions > TopicQuestionList > CTA > Footer
```

A section catalog defining those sections ships with the framework at `.claude/shared/section-catalogs/medical_aesthetics/sections.json`, confirmed to contain `BlogHero`, `FeaturedArticles`, `RecentArticles`, `TopicGrid`, `AuthorSpotlight` and `NewsletterCTA`.

`dev-build-astro` declares inputs `component_library_path` (`SKILL.md:44`) and `composition_maps_path` (`SKILL.md:50`).

The blueprint's `.claude/workspaces/seo/satellite-network/phase-input-map.json` wires `per-site-build` to three inputs only:

```json
  "per-site-build": [
    "04-content/pages",
    "05-design-system/tokens.yaml",
    "06-images"
  ]
```

`05-design-system/layout-plan.json` appears in that file exactly twice — as an output of `per-site-layout-plan` and as an input of the content-weave phase. It is never wired to `per-site-build`. Neither `component_library_path`, nor `composition_maps_path`, nor the section catalog is wired to any phase.

The build records the consequence itself. Every site's `07-build/src/components/_component-map.json` carries:

```json
  "source": "authored-in-build",
  "note": "No mockup or component library exists for satellite-network sites; this map declares the component/markdown-field contract for the components built here."
```

Measured across the 10-site network:

- `layouts/BaseLayout.astro` — header, footer and page chrome — is byte-identical across all 10 sites (1 distinct md5).
- `components/ProseSection.astro`: 1 distinct md5 across 10 sites. `components/ArticleList.astro`: 1 distinct. `components/PageHero.astro`: 2 distinct. `pages/index.astro`: 3 distinct.
- The 8 `info_or_blog` sites each carry the same 8 components: `ArticleList`, `Breadcrumbs`, `NotFoundPanel`, `PageHero`, `ProseSection`, `SiteFooter`, `SiteHeader`, plus `_component-map.json`.
- None of the planned sections exists as a component on those 8 sites — no `FeaturedArticles`, `RecentArticles`, `TopicGrid`, `AuthorSpotlight` or `NewsletterCTA`.
- The 2 `local_qa` sites have richer component sets (19 and 13) but share the same identical `BaseLayout.astro`.

Pages render `PageHero` + `ProseSection`×N + `ArticleList` regardless of the layout plan. Representative generated page, site-7 `src/pages/index.astro`:

```astro
<BaseLayout title={data.meta.title} description={data.meta.description} route={data.route} og={data.og}>
  <PageHero title={data.hero.title} lede={data.hero.lede} image={data.hero.image} kind={data.kind} />
  {data.sections.map((section, i) => (
    <ProseSection id={section.id} heading={section.heading} blocks={section.blocks} tint={i % 2 === 1} />
  ))}
  <ArticleList heading="Start where your question is" items={data.children} />
</BaseLayout>
```

### Finding 2 — `dom_structural_similarity` measures identity, not similarity

`scripts/audit-core.ts:693`:

```ts
function structuralHash(html: string): string {
  const tagShape = [...html.matchAll(/<\/?([a-z0-9-]+)(?:\s|>)/gi)].map((match) => match[1].toLowerCase()).join('/');
  return sha256(tagShape);
}
```

`scripts/audit-core.ts:1421`:

```ts
function structuralSimilarity(left: Payload, right: Payload): number {
  const leftHashes = new Set(left.structural_digests.map((entry) => entry.hash));
  const rightHashes = new Set(right.structural_digests.map((entry) => entry.hash));
  return jaccard([...leftHashes], [...rightHashes]);
}
```

Each page reduces to one sha256 over its whole tag sequence, and sites are compared by Jaccard over the set of those per-page digests. A page pair contributes to the intersection only when the two complete tag sequences are byte-identical, so one extra paragraph or list item anywhere prevents a match. Pages built from the same template but carrying different prose never match.

Evidence, using the same tag extraction (identical regex) but comparing 8-gram shingles of the tag sequence rather than whole-page digests, across the ten home pages:

```
pairs at or above 0.5 similarity: 33 of 45
highest:  site-2 vs site-3 = 0.8674
median:   0.6959
lowest:   site-3 vs site-6 = 0.3692
distinct whole-page hashes across the 10 home pages: 10 of 10
```

The configured threshold is 0.7. The median pair is 0.6959 and several pairs exceed 0.7. The shipped measure reported a network maximum of 0.041667 across 45 pairs with 0 failing, because all ten whole-page digests are distinct.

`cross_site_content_overlap` in the same file already uses 5-word shingles with containment for prose; the structural metric is the outlier in using whole-document identity.

### Attribution

The operator authored neither `phase-input-map.json` nor the metric. The layout plans were produced correctly and differ per site, the section catalog ships with the framework, and the build skill declares inputs that would consume them. The missing wiring is in a framework-owned blueprint file, and the gate that would have surfaced the consequence is a framework-owned script.

## Location

Tamdoma framework, `satellite-network` blueprint.

- Wiring: `.claude/workspaces/seo/satellite-network/phase-input-map.json`, key `per-site-build`
- Producer: `design-pick-from-pool`, phase `per-site-layout-plan`, output `05-design-system/layout-plan.json`
- Intended consumer: `dev-build-astro`, `SKILL.md:44` (`component_library_path`), `SKILL.md:50` (`composition_maps_path`)
- Shipped data: `.claude/shared/section-catalogs/medical_aesthetics/sections.json`
- Metric: `test-audit-satellite-network`, `scripts/audit-core.ts:693` (`structuralHash`), `:1421` (`structuralSimilarity`), `:1427` (`jaccard`); network mode `network-dom-structural-pairwise`
- Generated evidence per site: `07-build/src/components/_component-map.json`, `07-build/src/layouts/BaseLayout.astro`, `07-build/src/pages/index.astro`

## Reproduction

Run the `satellite-network` blueprint through `per-site-layout-plan`, `per-site-build`, `per-site-dom-anonymize` and `per-site-audit`, then the `network-comparison` mode, for a multi-site network.

Then compare across sites:

```
md5sum site-*/07-build/src/layouts/BaseLayout.astro | awk '{print $1}' | sort -u | wc -l
```

Observed: 1 distinct hash across 10 sites. The build phase is deterministic in this respect; every site of the network reproduces it.

## Expected behavior

- `per-site-build` should receive `05-design-system/layout-plan.json` and a component library or section catalog path, so the per-site section sequences computed by the layout-plan phase shape the built pages.
- When the build genuinely has no component library, that should be a loud halt in a blueprint whose stated purpose is per-site differentiation, rather than a silent fallback recorded only in a note inside a generated file.
- `dom_structural_similarity` should compare structural shingles or subtree shapes, so that sites sharing a template register as similar. As written, a network built entirely from one template scores 0.04.

## Urgency

High. The blueprint's stated purpose is that the sites should not appear co-owned, and its own deploy gate returns a clean pass on a network whose page chrome is byte-identical across every site. An operator following the blueprint ships this and is told it is fine.

No workaround within the blueprint: both the wiring and the metric live in framework-owned files that are upstream-preferred on merge. Correcting it downstream requires re-running build, anonymize and audit for every site, and any local edit is overwritten by the next framework update.

## Source: Tamdoma/tamdoma-framework#64
# write-satellite-content: page-frontmatter kind enum omits all three local_qa page kinds

Source: Tamdoma/tamdoma-framework#64
URL: https://github.com/Tamdoma/tamdoma-framework/issues/64

Unverified intake.

## Observation

`write-satellite-content/data/page-frontmatter.schema.json` constrains `kind` to an 11-value enum:

```
home, service, service_city, about, contact, blog_post,
topn_list, provider_review, comparison, article, topic_hub
```

It omits `question_detail`, `topic_cluster` and `geo_cluster` — every page kind a `local_qa` site is built from. `arch-differentiate-satellite-anatomy` emits those kinds, `design-pick-from-pool/data/page-kind-layout-rules.json` carries layout rules for all three under `local_qa/*`, and `arch-discover-page-schema` maps them, so the front-matter schema is the only artifact in the chain that does not know they exist.

Consequence: front-matter validation rejects every page of every `local_qa` site. In the network that surfaced this (`my-aesthetic-doctor-2026-q3`, 10 sites, 201 pages) the two `local_qa` sites account for 86 pages, so roughly 43% of the network cannot pass `validation/post-weave` as written.

Both content weavers hit it independently and neither halted: they validated against the canonical 14-kind list instead and recorded the stale enum, which kept the phase moving but means the emitted front matter is not schema-checked against the shipped contract.

## Location

- `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` — `properties.kind.enum`
- Phase `per-site-content-weave` of the `satellite-network` blueprint
- Reached via `validation/post-weave`, which validates each emitted `pages/<slug>.md` front matter

## Reproduction

1. Run the `satellite-network` blueprint with `strategy.site_type_distribution.local_qa >= 1`.
2. Let phases 1-9 complete so a `local_qa` site has a sitemap, link plan and dilutors.
3. Dispatch `write-satellite-content` for that site.
4. Any emitted `question_detail`, `topic_cluster` or `geo_cluster` page fails front-matter validation on `kind`.

Deterministic, not intermittent — it depends only on the site type.

## Expected behavior

The enum should admit the full canonical page-kind set the anatomy and schema phases can produce, including `question_detail`, `topic_cluster` and `geo_cluster`. A single shared source for the canonical kind list, referenced by the anatomy, schema, layout-rule and front-matter contracts, would stop the four from drifting apart again.

## Urgency

Blocks clean completion of any network containing a `local_qa` site, which is one of the four site types the blueprint's own `site_type_distribution` offers. Workaround in use: validate against the canonical 14-kind list and record the stale enum as a drift axis, which lets the phase finish but leaves those pages unchecked against the shipped schema.

Related drift observed in the same phase, likely the same root cause of contracts diverging rather than a separate bug: `persona.voice_seed` is emitted by `arch-define-entity` in a shape (`sentence_length_band`, `formality`, `signature_transitions`, `banned_transitions`, `sensory_preference`, `clause_depth_target`) that does not match the weaver's `voice-seed.schema.json` (`vocabulary_register`, `sentence_length_target_cv`, ...). Every site in this run mapped between the two rather than halting.

## Source: Tamdoma/tamdoma-framework#65
# write-satellite-content output cannot be consumed by dev-build-astro: no section markers and no manifest.yaml, halting per-site-build for every satellite site

Source: Tamdoma/tamdoma-framework#65
URL: https://github.com/Tamdoma/tamdoma-framework/issues/65

Unverified intake.

## Observation

Preparing phase `per-site-build` for a 10-site satellite network, the build cannot start for any site. Two producer/consumer contracts between `write-satellite-content` and `dev-build-astro` are unmet.

### Finding 1 — no section-marker contract in the satellite writer

`.claude/skills/_shared/constants/section-markers.json` specifies `<!-- section: {id} -->` as "the canonical section identifier used by all downstream skills (design, composition, dev-build)".

`dev-build-astro/scripts/extract-template-family.ts` `parseSections()` (line 143) splits writer markdown on `SECTION_START`, built from that constant's `pattern_regex`. With no markers the returned Map is empty, so for every composition section `sectionMarkdown` is `undefined` and, unless the section is `conditional`, `extractPage` halts `UNRESOLVED_CONTENT_SOURCE`.

The standard writer honours the contract. `write-content/kit/contracts.md:284` requires "Section markers — `<!-- section: {id} -->` before each section", and `write-content/kit/templates.md:399` restates it with the constant's path.

`write-satellite-content` never mentions section markers. Greps for `section-markers` and `<!-- section:` across `.claude/skills/write-satellite-content/` and `.claude/workspaces/seo/satellite-network/` return nothing.

Marker coverage on the woven output, 159 pages across the 7 sites woven so far:

```
site-1:  14 / 14 pages carry markers
site-2:   0 / 17
site-3:   0 / 17
site-4:   0 / 12
site-5:   0 / 13
site-9:   0 / 50
site-10:  0 / 36
```

145 of 159 pages cannot be extracted. Because the skill has no marker contract, site-1 is the anomaly rather than the baseline: one fork improvised markers (`blog-hero`, `recent-articles`, `featured-articles`, `newsletter-cta`, `footer`) and six sibling forks of the same skill version did not. Site-1's improvised ids do not match its own `layout-plan.json` `section_sequence` either, in set or order, and omit `Header`. That fork-to-fork divergence resembles #50.

### Finding 2 — no writer manifest in the shape the build expects

`dev-build-astro/SKILL.md` declares `writer_content_path` as "Path to per-page writer deliverables folder (contains manifest.yaml)". No `manifest.yaml` exists anywhere under the network (`find -name manifest.yaml` returns nothing). `write-satellite-content` emits `weave-manifest.json` instead, and it keys each page on `kind`, not the `page_type` that `contracts.md` section G uses to select required hero fields. So the hero gate has no `page_type` to key on.

Related context, not part of this report's claim: the satellite-network blueprint also omits `design-create-components` and `design-create-compositions`, so `composition_maps_path` and `component_library_path` are wired to nothing. That part is filed as #63.

## Location

Framework skills `write-satellite-content` and `dev-build-astro`; blueprint `satellite-network`, boundary between phases `per-site-content-weave` and `per-site-build`. Observed in consumer network `my-aesthetic-doctor-2026-q3`.

Paths cited:

- `.claude/skills/_shared/constants/section-markers.json`
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (`parseSections`, line 143)
- `.claude/skills/dev-build-astro/SKILL.md` (`writer_content_path`)
- `.claude/skills/dev-build-astro/kit/contracts.md` (section G, per-page-type required hero fields)
- `.claude/skills/write-content/kit/contracts.md:284`, `write-content/kit/templates.md:399`
- `.claude/skills/write-satellite-content/`

## Reproduction

Run the `satellite-network` blueprint through `per-site-content-weave`, then attempt `per-site-build`. Reported on every site in a 7-site sample, 145 of 159 pages. Marker absence checked with `grep -rl "<!-- section:"` over each site's `04-content/pages/`; manifest absence with `find -name manifest.yaml` over the network root.

## Expected behavior

`write-satellite-content` either emits section markers whose ids come from an upstream wireframe or composition artifact, plus a manifest in the shape `dev-build-astro` declares, or the satellite blueprint carries a documented adapter between the two. At present `per-site-content-weave` reports success and `per-site-build` cannot consume its output.

## Urgency

Blocks `per-site-build` for every site in every satellite network, so no satellite network can reach a build. No workaround that preserves the woven content, because marker ids must come from an artifact the blueprint does not produce. Affects the framework generally, not one client.

## Agent findings
Three independent reviews (A, B, Fable) and B's rebuttal are in slots/. Reproduction status at HEAD 58f525efb is in slots/verify-upstream.md, verify-downstream.md, verify-hooks.md. Summary and bug disposition are in CHART.md.
